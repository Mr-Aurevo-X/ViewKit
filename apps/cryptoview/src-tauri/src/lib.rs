// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later

use std::collections::HashMap;
use std::net::IpAddr;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::Manager;
use tokio::sync::Semaphore;
use url::Url;

const MAX_FEEDS: usize = 80;
const MAX_BODY: usize = 1_500_000;
const MAX_TRANSLATE_BODY: usize = 100_000;
const MAX_RELEASE_BODY: usize = 1_000_000;
const MAX_CACHE: usize = 8_000_000;
const TRANSLATE_HOST: &str = "api.mymemory.translated.net";
const MAX_TRANSLATE_BATCH: usize = 16;
const MAX_TRANSLATE_CHARS: usize = 420;
const MAX_TRANSLATION_CACHE: usize = 1500;

#[derive(Serialize)]
struct FeedBody {
    url: String,
    status: Option<u16>,
    body: Option<String>,
    error: Option<String>,
    ms: u64,
}

fn ipv4_ok(ip: std::net::Ipv4Addr) -> bool {
    let [first, second, _, _] = ip.octets();
    if ip.is_private()
        || ip.is_loopback()
        || ip.is_link_local()
        || ip.is_broadcast()
        || ip.is_unspecified()
        || ip.is_multicast()
    {
        return false;
    }
    if first == 0 || first >= 224 {
        return false;
    }
    if first == 100 && (second & 0b1100_0000) == 64 {
        return false;
    }
    if first == 192 && second == 0 {
        return false;
    }
    if first == 198 && (second == 18 || second == 19) {
        return false;
    }
    true
}

fn ipv6_ok(ip: std::net::Ipv6Addr) -> bool {
    if let Some(mapped) = ip.to_ipv4_mapped() {
        return ipv4_ok(mapped);
    }
    let s = ip.segments();
    // NAT64 (64:ff9b::/96) and 6to4 (2002::/16) carry an IPv4 address: it must be public too.
    if s[..6] == [0x64, 0xff9b, 0, 0, 0, 0] {
        return ipv4_ok(std::net::Ipv4Addr::from(
            (u32::from(s[6]) << 16) | u32::from(s[7]),
        ));
    }
    if s[0] == 0x2002 {
        return ipv4_ok(std::net::Ipv4Addr::from(
            (u32::from(s[1]) << 16) | u32::from(s[2]),
        ));
    }
    // IPv4-compatible (::/96), local NAT64 (64:ff9b:1::/48), Teredo (2001::/32),
    // documentation (2001:db8::/32) and site-local (fec0::/10) never reach a plain public host.
    if s[..6] == [0; 6]
        || (s[0] == 0x64 && s[1] == 0xff9b && s[2] == 1)
        || (s[0] == 0x2001 && (s[1] == 0 || s[1] == 0x0db8))
        || (s[0] & 0xffc0) == 0xfec0
    {
        return false;
    }
    !ip.is_loopback()
        && !ip.is_unspecified()
        && !ip.is_multicast()
        && !ip.is_unicast_link_local()
        && !ip.is_unique_local()
}

fn ip_ok(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(value) => ipv4_ok(value),
        IpAddr::V6(value) => ipv6_ok(value),
    }
}

fn url_shape_ok(url: &Url) -> bool {
    // Seul un nom de domaine passe : les IP littérales (v4 et v6 entre crochets) sont refusées.
    let Some(url::Host::Domain(raw)) = url.host() else {
        return false;
    };
    // « localhost. » et « box.local. » désignent les mêmes machines que sans le point final.
    let host = raw.trim_end_matches('.').to_ascii_lowercase();
    url.scheme() == "https"
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && !host.is_empty()
        && host != "localhost"
        && !host.ends_with(".localhost")
        && !host.ends_with(".local")
        && !host.ends_with(".internal")
}

async fn host_is_public(host: &str) -> bool {
    let Ok(addresses) = tokio::net::lookup_host((host, 443)).await else {
        return false;
    };
    let found: Vec<_> = addresses.collect();
    !found.is_empty() && found.iter().all(|address| ip_ok(address.ip()))
}

/// Résolveur DNS du client : refuse tout nom dont une adresse n'est pas publique.
/// Il s'applique à chaque connexion, redirections comprises, et ferme la fenêtre de « rebinding »
/// entre la vérification et la connexion, puisque la connexion utilise les adresses vérifiées ici.
struct PublicResolver;

impl reqwest::dns::Resolve for PublicResolver {
    fn resolve(&self, name: reqwest::dns::Name) -> reqwest::dns::Resolving {
        let host = name.as_str().to_string();
        Box::pin(async move {
            let found: Vec<std::net::SocketAddr> =
                tokio::net::lookup_host((host.as_str(), 0)).await?.collect();
            if found.is_empty() || !found.iter().all(|address| ip_ok(address.ip())) {
                return Err(Box::new(std::io::Error::new(
                    std::io::ErrorKind::PermissionDenied,
                    "adresse non publique",
                ))
                    as Box<dyn std::error::Error + Send + Sync>);
            }
            let addresses: reqwest::dns::Addrs = Box::new(found.into_iter());
            Ok(addresses)
        })
    }
}

enum BodyError {
    TooLarge,
    Broken,
}

/// Lit le corps (déjà décompressé) morceau par morceau et s'arrête dès que `max` est dépassé :
/// une réponse compressée piégée ne peut pas remplir la mémoire avant le contrôle de taille.
async fn read_capped(mut response: reqwest::Response, max: usize) -> Result<Vec<u8>, BodyError> {
    if response
        .content_length()
        .is_some_and(|length| length > max as u64)
    {
        return Err(BodyError::TooLarge);
    }
    let mut body = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|_| BodyError::Broken)? {
        if body.len() + chunk.len() > max {
            return Err(BodyError::TooLarge);
        }
        body.extend_from_slice(&chunk);
    }
    Ok(body)
}

fn client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .dns_resolver(Arc::new(PublicResolver))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() >= 3 {
                return attempt.error("trop de redirections");
            }
            if url_shape_ok(attempt.url()) {
                attempt.follow()
            } else {
                attempt.stop()
            }
        }))
        .timeout(Duration::from_secs(8))
        .connect_timeout(Duration::from_secs(5))
        .user_agent(concat!(
            "CryptoView/",
            env!("CARGO_PKG_VERSION"),
            " (+https://github.com/Mr-Aurevo-X/ViewKit)"
        ))
        .default_headers({
            let mut headers = reqwest::header::HeaderMap::new();
            headers.insert(
                reqwest::header::ACCEPT,
                reqwest::header::HeaderValue::from_static("application/rss+xml, application/atom+xml, application/xml;q=0.9, application/json;q=0.9, */*;q=0.8"),
            );
            headers
        })
        .build()
        .map_err(|_| "Client indisponible".to_string())
}

fn refused(url: &str, started: Instant) -> FeedBody {
    FeedBody {
        url: url.to_string(),
        status: None,
        body: None,
        error: Some("Adresse refusée".to_string()),
        ms: started.elapsed().as_millis() as u64,
    }
}

async fn pull(http: &reqwest::Client, raw: &str) -> FeedBody {
    let started = Instant::now();
    let Ok(url) = Url::parse(raw) else {
        return refused(raw, started);
    };
    if !url_shape_ok(&url) {
        return refused(raw, started);
    }
    let Some(host) = url.host_str() else {
        return refused(raw, started);
    };
    if !host_is_public(host).await {
        return refused(raw, started);
    }
    let response = match http.get(url.clone()).send().await {
        Ok(response) => response,
        Err(error) if error.is_timeout() => {
            return FeedBody {
                url: raw.to_string(),
                status: None,
                body: None,
                error: Some("Délai dépassé".to_string()),
                ms: started.elapsed().as_millis() as u64,
            };
        }
        Err(_) => {
            return FeedBody {
                url: raw.to_string(),
                status: None,
                body: None,
                error: Some("Flux injoignable".to_string()),
                ms: started.elapsed().as_millis() as u64,
            };
        }
    };
    if !url_shape_ok(response.url()) {
        return refused(raw, started);
    }
    let status = response.status();
    if !status.is_success() {
        return FeedBody {
            url: raw.to_string(),
            status: Some(status.as_u16()),
            body: None,
            error: Some(format!("HTTP {}", status.as_u16())),
            ms: started.elapsed().as_millis() as u64,
        };
    }
    let bytes = match read_capped(response, MAX_BODY).await {
        Ok(bytes) => bytes,
        Err(problem) => {
            let error = match problem {
                BodyError::TooLarge => "Réponse trop lourde",
                BodyError::Broken => "Flux injoignable",
            };
            return FeedBody {
                url: raw.to_string(),
                status: Some(status.as_u16()),
                body: None,
                error: Some(error.to_string()),
                ms: started.elapsed().as_millis() as u64,
            };
        }
    };
    FeedBody {
        url: raw.to_string(),
        status: Some(status.as_u16()),
        body: Some(String::from_utf8_lossy(&bytes).into_owned()),
        error: None,
        ms: started.elapsed().as_millis() as u64,
    }
}

/// Dossier des caches : `$XDG_CACHE_HOME/<identifiant>` sous Linux, le dossier de
/// données de l'app sous Windows et Android (inchangé). Voir `viewkit-platform`.
fn cache_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let data = app
        .path()
        .app_data_dir()
        .map_err(|_| "Dossier local introuvable".to_string())?;
    Ok(viewkit_platform::cache_root(data, app.path().app_cache_dir().ok()))
}

fn cache_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?;
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory.join("wire-cache.json"))
}

#[tauri::command]
async fn fetch_feeds(urls: Vec<String>) -> Result<Vec<FeedBody>, String> {
    if urls.len() > MAX_FEEDS {
        return Err("Trop de flux".to_string());
    }
    let http = client()?;
    let limit = Arc::new(Semaphore::new(12));
    let mut tasks = Vec::with_capacity(urls.len());
    for url in urls {
        let http = http.clone();
        let limit = limit.clone();
        tasks.push(tokio::spawn(async move {
            let Ok(_permit) = limit.acquire_owned().await else {
                return FeedBody {
                    url,
                    status: None,
                    body: None,
                    error: Some("Flux injoignable".to_string()),
                    ms: 0,
                };
            };
            pull(&http, &url).await
        }));
    }
    let mut bodies = Vec::with_capacity(tasks.len());
    for task in tasks {
        match task.await {
            Ok(body) => bodies.push(body),
            Err(_) => bodies.push(FeedBody {
                url: String::new(),
                status: None,
                body: None,
                error: Some("Flux injoignable".to_string()),
                ms: 0,
            }),
        }
    }
    Ok(bodies)
}

#[tauri::command]
fn read_cache(app: tauri::AppHandle) -> Option<String> {
    let path = cache_path(&app).ok()?;
    let raw = std::fs::read_to_string(path).ok()?;
    if raw.len() > MAX_CACHE {
        return None;
    }
    Some(raw)
}

#[derive(Deserialize)]
struct TranslateIn {
    text: String,
    from: String,
    to: String,
}

#[derive(Serialize)]
struct TranslateOut {
    text: String,
    translated: Option<String>,
}

#[derive(Deserialize)]
struct MemoryResponse {
    #[serde(rename = "responseData")]
    response_data: Option<MemoryData>,
    #[serde(rename = "responseStatus")]
    response_status: Option<serde_json::Value>,
}

#[derive(Deserialize)]
struct MemoryData {
    #[serde(rename = "translatedText")]
    translated_text: Option<String>,
}

fn lang_ok(value: &str) -> bool {
    matches!(value, "fr" | "en" | "de")
}

fn translation_usable(value: &str) -> bool {
    let upper = value.to_ascii_uppercase();
    !value.trim().is_empty()
        && !upper.contains("MYMEMORY WARNING")
        && !upper.contains("QUERY LENGTH LIMIT")
        && !upper.contains("INVALID LANGUAGE PAIR")
}

fn decode_entities(value: &str) -> String {
    value
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&amp;", "&")
        .replace('\u{00a0}', " ")
}

fn status_ok(value: &Option<serde_json::Value>) -> bool {
    match value {
        Some(serde_json::Value::Number(number)) => number.as_u64() == Some(200),
        Some(serde_json::Value::String(text)) => text == "200",
        _ => false,
    }
}

fn translation_cache_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?;
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory.join("translations.json"))
}

fn read_translation_cache(app: &tauri::AppHandle) -> HashMap<String, String> {
    let Ok(path) = translation_cache_path(app) else {
        return HashMap::new();
    };
    let Ok(raw) = std::fs::read_to_string(path) else {
        return HashMap::new();
    };
    if raw.len() > MAX_CACHE {
        return HashMap::new();
    }
    serde_json::from_str(&raw).unwrap_or_default()
}

fn write_translation_cache(app: &tauri::AppHandle, cache: &HashMap<String, String>) {
    let Ok(path) = translation_cache_path(app) else {
        return;
    };
    let Ok(raw) = serde_json::to_string(cache) else {
        return;
    };
    let _ = std::fs::write(path, raw);
}

async fn translate_one(http: &reqwest::Client, from: &str, to: &str, text: &str) -> Option<String> {
    if !host_is_public(TRANSLATE_HOST).await {
        return None;
    }
    let mut url = Url::parse("https://api.mymemory.translated.net/get").ok()?;
    url.query_pairs_mut()
        .append_pair("q", text)
        .append_pair("langpair", &format!("{from}|{to}"));
    let response = http.get(url).send().await.ok()?;
    if response.url().host_str() != Some(TRANSLATE_HOST) || !response.status().is_success() {
        return None;
    }
    let body = String::from_utf8(read_capped(response, MAX_TRANSLATE_BODY).await.ok()?).ok()?;
    let parsed: MemoryResponse = serde_json::from_str(&body).ok()?;
    if !status_ok(&parsed.response_status) {
        return None;
    }
    let translated = decode_entities(&parsed.response_data.and_then(|data| data.translated_text)?);
    if translation_usable(&translated) {
        Some(translated)
    } else {
        None
    }
}

#[tauri::command]
async fn translate_texts(
    app: tauri::AppHandle,
    items: Vec<TranslateIn>,
) -> Result<Vec<TranslateOut>, String> {
    if items.len() > MAX_TRANSLATE_BATCH {
        return Err("Trop de textes".to_string());
    }
    let mut cache = read_translation_cache(&app);
    let mut dirty = false;
    let http = client()?;
    let mut out = Vec::with_capacity(items.len());
    for item in items {
        let trimmed = item.text.trim();
        let chars = trimmed.chars().count();
        if trimmed.is_empty()
            || chars > MAX_TRANSLATE_CHARS
            || !lang_ok(&item.from)
            || !lang_ok(&item.to)
            || item.from == item.to
        {
            out.push(TranslateOut {
                text: item.text,
                translated: None,
            });
            continue;
        }
        let key = format!("{}|{}|{trimmed}", item.from, item.to);
        if let Some(hit) = cache.get(&key) {
            out.push(TranslateOut {
                text: item.text,
                translated: Some(hit.clone()),
            });
            continue;
        }
        let translated = translate_one(&http, &item.from, &item.to, trimmed).await;
        if let Some(value) = &translated {
            if cache.len() < MAX_TRANSLATION_CACHE {
                cache.insert(key, value.clone());
                dirty = true;
            }
        }
        out.push(TranslateOut {
            text: item.text,
            translated,
        });
    }
    if dirty {
        write_translation_cache(&app, &cache);
    }
    Ok(out)
}

fn unix_now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs())
        .unwrap_or(0)
}

const GECKO_HOST: &str = "api.coingecko.com";
const FNG_HOST: &str = "api.alternative.me";
const MAX_MARKET_BODY: usize = 3_000_000;
const MARKET_FRESH_SECS: u64 = 120;
const GLOBAL_FRESH_SECS: u64 = 300;
const COIN_FRESH_SECS: u64 = 6 * 60 * 60;
const CHART_FRESH_SECS: u64 = 30 * 60;
const FNG_FRESH_SECS: u64 = 60 * 60;
/// Même forcée, une relecture du marché ne repart pas sur le réseau avant ce délai.
const FORCE_MIN_SECS: u64 = 30;
/// Pause après un refus 429 de CoinGecko, si la réponse n'en donne pas.
const GECKO_PAUSE_SECS: u64 = 120;
const GECKO_PAUSE_MAX_SECS: u64 = 15 * 60;

/// Heure Unix jusqu'à laquelle CoinGecko n'est plus sollicité (0 : pas de pause).
static GECKO_PAUSED_UNTIL: AtomicU64 = AtomicU64::new(0);

/// Durée de pause tirée de l'en-tête Retry-After (en secondes), bornée de 30 s à 15 min.
fn gecko_pause_secs(retry_after: Option<&str>) -> u64 {
    retry_after
        .and_then(|value| value.trim().parse::<u64>().ok())
        .map(|secs| secs.clamp(30, GECKO_PAUSE_MAX_SECS))
        .unwrap_or(GECKO_PAUSE_SECS)
}

fn gecko_paused(now: u64) -> bool {
    now < GECKO_PAUSED_UNTIL.load(Ordering::Relaxed)
}

/// Identifiant CoinGecko : minuscules, chiffres et tirets, 1 à 64 caractères.
fn coin_id_ok(id: &str) -> bool {
    let len = id.len();
    (1..=64).contains(&len)
        && id
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

/// Seuls les deux hôtes du marché, en HTTPS, sans port ni identifiants.
fn market_url_ok(url: &Url) -> bool {
    url_shape_ok(url) && matches!(url.host_str(), Some(GECKO_HOST) | Some(FNG_HOST))
}

fn market_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?
        .join("market");
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory)
}

fn read_market_cache(app: &tauri::AppHandle, name: &str) -> Option<(u64, String)> {
    let path = market_dir(app).ok()?.join(name);
    let raw = std::fs::read_to_string(path).ok()?;
    if raw.len() > MAX_MARKET_BODY + 256 {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let fetched_at = parsed.get("fetchedAt")?.as_u64()?;
    let json = parsed.get("json")?.as_str()?.to_string();
    Some((fetched_at, json))
}

fn write_market_cache(app: &tauri::AppHandle, name: &str, fetched_at: u64, json: &str) {
    let Ok(directory) = market_dir(app) else {
        return;
    };
    let payload = serde_json::json!({ "fetchedAt": fetched_at, "json": json });
    if let Ok(raw) = serde_json::to_string(&payload) {
        let _ = std::fs::write(directory.join(name), raw);
    }
}

#[derive(Serialize)]
struct MarketFile {
    #[serde(rename = "fetchedAt")]
    fetched_at: u64,
    stale: bool,
    json: String,
    error: Option<String>,
}

async fn pull_json(raw: &str) -> Result<String, String> {
    let url = Url::parse(raw).map_err(|_| "Adresse refusée".to_string())?;
    if !market_url_ok(&url) {
        return Err("Adresse refusée".to_string());
    }
    let host = url.host_str().unwrap_or_default().to_string();
    if !host_is_public(&host).await {
        return Err("Adresse refusée".to_string());
    }
    let http = client()?;
    let response = http
        .get(url)
        .header("accept", "application/json")
        .send()
        .await
        .map_err(|error| {
            if error.is_timeout() {
                "Délai dépassé".to_string()
            } else {
                "Source injoignable".to_string()
            }
        })?;
    if !market_url_ok(response.url()) {
        return Err("Adresse refusée".to_string());
    }
    let status = response.status();
    if status.as_u16() == 429 {
        if response.url().host_str() == Some(GECKO_HOST) {
            let retry = response
                .headers()
                .get("retry-after")
                .and_then(|value| value.to_str().ok());
            GECKO_PAUSED_UNTIL.store(unix_now() + gecko_pause_secs(retry), Ordering::Relaxed);
        }
        return Err("Limite de requêtes atteinte".to_string());
    }
    if !status.is_success() {
        return Err(format!("HTTP {}", status.as_u16()));
    }
    let bytes = read_capped(response, MAX_MARKET_BODY)
        .await
        .map_err(|problem| match problem {
            BodyError::TooLarge => "Réponse trop lourde".to_string(),
            BodyError::Broken => "Source injoignable".to_string(),
        })?;
    let text = String::from_utf8(bytes).map_err(|_| "Réponse inattendue".to_string())?;
    if serde_json::from_str::<serde_json::Value>(&text).is_err() {
        return Err("Réponse inattendue".to_string());
    }
    Ok(text)
}

/// Lit une ressource de marché : cache frais, sinon réseau, sinon dernière copie marquée « stale ».
async fn market_read(
    app: &tauri::AppHandle,
    name: &str,
    url: &str,
    fresh_secs: u64,
    force: bool,
) -> Result<MarketFile, String> {
    let cached = read_market_cache(app, name);
    let now = unix_now();
    // Forcer ne fait que raccourcir le délai : un clic répété ne vide pas le quota gratuit.
    let window = if force {
        fresh_secs.min(FORCE_MIN_SECS)
    } else {
        fresh_secs
    };
    let fresh = cached
        .as_ref()
        .is_some_and(|(fetched_at, _)| now.saturating_sub(*fetched_at) < window);
    if fresh {
        let (fetched_at, json) = cached.expect("cache marché fraîche");
        return Ok(MarketFile {
            fetched_at,
            stale: false,
            json,
            error: None,
        });
    }
    if url.contains(GECKO_HOST) && gecko_paused(now) {
        let error = "Limite de requêtes atteinte".to_string();
        return match cached {
            Some((fetched_at, json)) => Ok(MarketFile {
                fetched_at,
                stale: true,
                json,
                error: Some(error),
            }),
            None => Err(error),
        };
    }
    match pull_json(url).await {
        Ok(json) => {
            let fetched_at = unix_now();
            write_market_cache(app, name, fetched_at, &json);
            Ok(MarketFile {
                fetched_at,
                stale: false,
                json,
                error: None,
            })
        }
        Err(error) => match cached {
            Some((fetched_at, json)) => Ok(MarketFile {
                fetched_at,
                stale: true,
                json,
                error: Some(error),
            }),
            None => Err(error),
        },
    }
}

#[tauri::command]
async fn read_market(app: tauri::AppHandle, force: bool) -> Result<MarketFile, String> {
    let url = format!(
        "https://{GECKO_HOST}/api/v3/coins/markets?vs_currency=eur&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=1h%2C24h%2C7d%2C30d%2C1y"
    );
    market_read(&app, "markets.json", &url, MARKET_FRESH_SECS, force).await
}

#[tauri::command]
async fn read_global(app: tauri::AppHandle, force: bool) -> Result<MarketFile, String> {
    let url = format!("https://{GECKO_HOST}/api/v3/global");
    market_read(&app, "global.json", &url, GLOBAL_FRESH_SECS, force).await
}

#[tauri::command]
async fn read_coin(app: tauri::AppHandle, id: String, force: bool) -> Result<MarketFile, String> {
    if !coin_id_ok(&id) {
        return Err("Identifiant refusé".to_string());
    }
    let url = format!(
        "https://{GECKO_HOST}/api/v3/coins/{id}?localization=true&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false"
    );
    market_read(
        &app,
        &format!("coin-{id}.json"),
        &url,
        COIN_FRESH_SECS,
        force,
    )
    .await
}

#[tauri::command]
async fn read_chart(app: tauri::AppHandle, id: String, days: u16) -> Result<MarketFile, String> {
    if !coin_id_ok(&id) || !matches!(days, 1 | 7 | 30 | 365) {
        return Err("Demande refusée".to_string());
    }
    let url =
        format!("https://{GECKO_HOST}/api/v3/coins/{id}/market_chart?vs_currency=eur&days={days}");
    let fresh = if days == 1 { 5 * 60 } else { CHART_FRESH_SECS };
    market_read(&app, &format!("chart-{id}-{days}.json"), &url, fresh, false).await
}

#[tauri::command]
async fn read_fear_greed(app: tauri::AppHandle, force: bool) -> Result<MarketFile, String> {
    let url = format!("https://{FNG_HOST}/fng/?limit=31");
    market_read(&app, "fear-greed.json", &url, FNG_FRESH_SECS, force).await
}

/// Dépôt lu par la vérification de version : installateurs Windows sur
/// `CryptoView-Releases`, Flatpak sur `CryptoView-Linux` (opt-in sous Linux).
#[cfg(not(target_os = "linux"))]
const RELEASES_REPO: &str = "Mr-Aurevo-X/CryptoView-Releases";
#[cfg(target_os = "linux")]
const RELEASES_REPO: &str = "Mr-Aurevo-X/CryptoView-Linux";
const GITHUB_API_HOST: &str = "api.github.com";

/// Réglage partagé par toutes les apps Mr-Aurevo-X : `%LOCALAPPDATA%` sous Windows,
/// `$XDG_CONFIG_HOME` sous Linux (voir `viewkit-platform`). Sans dossier commun
/// (Android), le réglage reste dans le dossier privé de l'app.
static SUITE_FALLBACK: std::sync::OnceLock<PathBuf> = std::sync::OnceLock::new();

fn suite_settings_path() -> Option<PathBuf> {
    viewkit_platform::suite_settings_path(SUITE_FALLBACK.get().map(PathBuf::as_path))
}

fn update_check_enabled() -> bool {
    viewkit_platform::check_updates_enabled(suite_settings_path().as_deref())
}

fn version_parts(raw: &str) -> Vec<u64> {
    let text = raw.trim().trim_start_matches(['v', 'V']);
    let mut parts = Vec::new();
    for piece in text.split(['.', '-']) {
        let digits: String = piece
            .chars()
            .take_while(|char| char.is_ascii_digit())
            .collect();
        if digits.is_empty() {
            break;
        }
        parts.push(digits.parse().unwrap_or(0));
    }
    while parts.len() < 3 {
        parts.push(0);
    }
    parts
}

fn is_remote_newer(remote: &str, local: &str) -> bool {
    version_parts(remote) > version_parts(local)
}

/// La page de release doit rester sur github.com, dans le dépôt de releases.
fn release_url_ok(raw: &str) -> bool {
    let Ok(url) = Url::parse(raw) else {
        return false;
    };
    url.scheme() == "https"
        && url.host_str() == Some("github.com")
        && url.port().is_none()
        && url.path().to_ascii_lowercase().starts_with(&format!(
            "/{}/releases/",
            RELEASES_REPO.to_ascii_lowercase()
        ))
}

#[derive(Serialize)]
struct UpdateInfo {
    /// « github » (Windows), « flatpak » (Linux) ou « manual » (Android).
    channel: &'static str,
    enabled: bool,
    current: String,
    latest: Option<String>,
    newer: bool,
    url: Option<String>,
    error: Option<String>,
}

#[tauri::command]
async fn check_update(force: bool) -> UpdateInfo {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let enabled = update_check_enabled();
    let mut info = UpdateInfo {
        channel: viewkit_platform::update_channel(viewkit_platform::CURRENT_OS).as_str(),
        enabled,
        current: current.clone(),
        latest: None,
        newer: false,
        url: None,
        error: None,
    };
    // Sous Linux la vérification est opt-in (désactivée par défaut, voir viewkit-platform).
    if !enabled && !force {
        return info;
    }
    let url = format!("https://{GITHUB_API_HOST}/repos/{RELEASES_REPO}/releases/latest");
    if !host_is_public(GITHUB_API_HOST).await {
        info.error = Some("GitHub injoignable".to_string());
        return info;
    }
    let Ok(http) = client() else {
        info.error = Some("Client indisponible".to_string());
        return info;
    };
    let response = match http
        .get(&url)
        .header("accept", "application/vnd.github+json")
        .header("x-github-api-version", "2022-11-28")
        .send()
        .await
    {
        Ok(response) => response,
        Err(_) => {
            info.error = Some("GitHub injoignable".to_string());
            return info;
        }
    };
    if response.url().host_str() != Some(GITHUB_API_HOST) || !response.status().is_success() {
        info.error = Some(format!("HTTP {}", response.status().as_u16()));
        return info;
    }
    let Some(body) = read_capped(response, MAX_RELEASE_BODY)
        .await
        .ok()
        .and_then(|bytes| String::from_utf8(bytes).ok())
    else {
        info.error = Some("Réponse illisible".to_string());
        return info;
    };
    let Ok(release) = serde_json::from_str::<serde_json::Value>(&body) else {
        info.error = Some("Réponse illisible".to_string());
        return info;
    };
    let tag = release
        .get("tag_name")
        .and_then(|value| value.as_str())
        .unwrap_or_default()
        .trim()
        .to_string();
    let page = release
        .get("html_url")
        .and_then(|value| value.as_str())
        .unwrap_or_default()
        .to_string();
    if tag.is_empty() || tag.len() > 40 || !release_url_ok(&page) {
        info.error = Some("Release inattendue".to_string());
        return info;
    }
    info.newer = is_remote_newer(&tag, &current);
    info.latest = Some(tag);
    info.url = Some(page);
    info
}

#[tauri::command]
fn set_update_check(enabled: bool) -> Result<bool, String> {
    let path = suite_settings_path().ok_or_else(|| "Dossier local introuvable".to_string())?;
    viewkit_platform::write_suite_setting(
        &path,
        viewkit_platform::CHECK_UPDATES_KEY,
        serde_json::Value::Bool(enabled),
    )?;
    Ok(enabled)
}

#[tauri::command]
fn write_cache(app: tauri::AppHandle, json: String) -> Result<(), String> {
    if json.len() > MAX_CACHE {
        return Err("Cache trop lourd".to_string());
    }
    let path = cache_path(&app)?;
    std::fs::write(path, json).map_err(|_| "Cache inaccessible".to_string())
}

/// Classe de la fenêtre sous Linux : app_id Wayland et WM_CLASS X11. Égale à l'id Flatpak et au
/// `StartupWMClass` du `.desktop`, pour que la barre des tâches rattache la fenêtre à son icône.
/// Sans elle, GTK prend le nom du binaire. Windows et Android ne sont pas concernés.
pub const LINUX_WINDOW_CLASS: &str = "org.mraurevox.CryptoView";

/// À appeler avant que GTK ne s'initialise (donc avant `tauri::Builder`). Le nom du programme
/// donne l'app_id Wayland et le WM_CLASS X11 ; `gdk::set_program_class` panique avant `gdk::init`.
#[cfg(target_os = "linux")]
fn set_linux_window_class() {
    glib::set_prgname(Some(LINUX_WINDOW_CLASS));
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    set_linux_window_class();
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Ok(directory) = app.path().app_data_dir() {
                let _ = SUITE_FALLBACK.set(directory.join("user-settings.json"));
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            fetch_feeds,
            read_cache,
            write_cache,
            translate_texts,
            read_market,
            read_global,
            read_coin,
            read_chart,
            read_fear_greed,
            check_update,
            set_update_check
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement");
}

#[cfg(test)]
mod tests {
    use super::{coin_id_ok, ip_ok, market_url_ok, url_shape_ok};
    use std::net::{Ipv4Addr, Ipv6Addr};
    use url::Url;

    #[test]
    fn embedded_and_special_ipv6_ranges_are_refused() {
        let refused = [
            "64:ff9b::a9fe:a9fe",
            "64:ff9b::7f00:1",
            "64:ff9b:1::1",
            "2002:c0a8:101::1",
            "2001::1",
            "2001:db8::1",
            "fec0::1",
            "::a9fe:a9fe",
            "fd00::1",
            "fe80::1",
        ];
        for raw in refused {
            assert!(!ip_ok(raw.parse::<std::net::IpAddr>().unwrap()), "{raw}");
        }
        assert!(ip_ok(
            "64:ff9b::101:101".parse::<std::net::IpAddr>().unwrap()
        ));
        assert!(ip_ok(
            "2002:101:101::1".parse::<std::net::IpAddr>().unwrap()
        ));
        assert!(ip_ok(
            "2606:4700::1111".parse::<std::net::IpAddr>().unwrap()
        ));
        assert!(!url_shape_ok(&Url::parse("https://[::1]/rss").unwrap()));
        assert!(!url_shape_ok(&Url::parse("https://[fd00::1]/rss").unwrap()));
        assert!(!url_shape_ok(
            &Url::parse("https://localhost./rss").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("https://app.localhost/rss").unwrap()
        ));
    }

    #[test]
    fn translation_rejects_warnings() {
        assert!(super::translation_usable(
            "Bitcoin repasse les 50 000 dollars"
        ));
        assert!(!super::translation_usable(
            "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY"
        ));
        assert!(!super::translation_usable("QUERY LENGTH LIMIT EXCEEDED"));
        assert_eq!(super::decode_entities("AT&amp;T &#39;x&#39;"), "AT&T 'x'");
        assert!(super::lang_ok("fr") && super::lang_ok("en") && super::lang_ok("de"));
        assert!(!super::lang_ok("es"));
    }

    #[test]
    fn public_https_only() {
        assert!(url_shape_ok(
            &Url::parse("https://www.coindesk.com/arc/outboundfeeds/rss/").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("http://www.coindesk.com/rss").unwrap()
        ));
        assert!(!url_shape_ok(&Url::parse("https://127.0.0.1/rss").unwrap()));
        assert!(!url_shape_ok(&Url::parse("https://localhost/rss").unwrap()));
        assert!(!url_shape_ok(
            &Url::parse("https://user:pass@example.com/rss").unwrap()
        ));
        assert!(!url_shape_ok(&Url::parse("https://[::1]/rss").unwrap()));
        assert!(!url_shape_ok(
            &Url::parse("https://[::ffff:192.168.1.1]/rss").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("https://localhost./rss").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("https://printer.local./rss").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("https://app.localhost/rss").unwrap()
        ));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1))));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1))));
        assert!(!ip_ok(std::net::IpAddr::V6(Ipv6Addr::LOCALHOST)));
        assert!(ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1))));
    }

    #[tokio::test]
    async fn resolver_refuses_private_names() {
        use reqwest::dns::Resolve;
        let name: reqwest::dns::Name = "localhost".parse().unwrap();
        assert!(super::PublicResolver.resolve(name).await.is_err());
    }

    #[test]
    fn versions_compare_like_the_suite() {
        assert!(super::is_remote_newer("v0.2.0", "0.1.0"));
        assert!(super::is_remote_newer("0.1.10", "0.1.9"));
        assert!(!super::is_remote_newer("v0.1.0", "0.1.0"));
        assert!(!super::is_remote_newer("v0.0.9", "0.1.0"));
        assert!(super::is_remote_newer("1.0", "0.9.9"));
    }

    #[test]
    fn release_page_stays_in_the_releases_repo() {
        assert!(super::release_url_ok(&format!(
            "https://github.com/{}/releases/tag/v0.2.0",
            super::RELEASES_REPO
        )));
        assert!(!super::release_url_ok(
            "https://github.com/someone/CryptoView-Releases/releases/tag/v0.2.0"
        ));
        assert!(!super::release_url_ok(
            "http://github.com/Mr-Aurevo-X/CryptoView-Releases/releases/tag/v0.2.0"
        ));
        assert!(!super::release_url_ok(
            "https://evil.example/Mr-Aurevo-X/CryptoView-Releases/releases/x"
        ));
    }

    #[test]
    fn coin_ids_are_plain() {
        assert!(coin_id_ok("bitcoin"));
        assert!(coin_id_ok("usd-coin"));
        assert!(coin_id_ok("matic-network"));
        assert!(!coin_id_ok(""));
        assert!(!coin_id_ok("Bitcoin"));
        assert!(!coin_id_ok("../secret"));
        assert!(!coin_id_ok("bitcoin?x=1"));
        assert!(!coin_id_ok(&"a".repeat(65)));
    }

    #[test]
    fn market_stays_on_declared_hosts() {
        assert!(market_url_ok(
            &Url::parse("https://api.coingecko.com/api/v3/global").unwrap()
        ));
        assert_eq!(super::gecko_pause_secs(None), 120);
        assert_eq!(super::gecko_pause_secs(Some("5")), 30);
        assert_eq!(super::gecko_pause_secs(Some(" 90 ")), 90);
        assert_eq!(super::gecko_pause_secs(Some("99999")), 900);
        assert_eq!(
            super::gecko_pause_secs(Some("Wed, 21 Oct 2026 07:28:00 GMT")),
            120
        );
        assert!(market_url_ok(
            &Url::parse("https://api.alternative.me/fng/?limit=31").unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("http://api.coingecko.com/api/v3/global").unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("https://example.com/api/v3/global").unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("https://api.coingecko.com:8443/api/v3/global").unwrap()
        ));
    }

    #[test]
    fn releases_repo_matches_the_platform() {
        #[cfg(target_os = "linux")]
        assert_eq!(super::RELEASES_REPO, "Mr-Aurevo-X/CryptoView-Linux");
        #[cfg(not(target_os = "linux"))]
        assert_eq!(super::RELEASES_REPO, "Mr-Aurevo-X/CryptoView-Releases");
        // Une page de l'autre plateforme n'est jamais proposée.
        #[cfg(target_os = "linux")]
        assert!(!super::release_url_ok(
            "https://github.com/Mr-Aurevo-X/CryptoView-Releases/releases/tag/v0.2.0"
        ));
        // Opt-in sous Linux : sans réglage, pas de vérification.
        assert_eq!(
            viewkit_platform::check_updates_enabled(None),
            !cfg!(target_os = "linux")
        );
    }
}

#[cfg(test)]
mod linux_window_class_tests {
    use super::LINUX_WINDOW_CLASS;

    // Le .desktop installé par le Flatpak doit déclarer la classe fixée par le code, et l'id
    // Flatpak doit être la même : sinon KDE ne rattache pas la fenêtre à son icône.
    #[test]
    fn desktop_file_declares_the_window_class_set_by_the_code() {
        let desktop = include_str!("../../packaging/flatpak/org.mraurevox.CryptoView.desktop");
        let declared: Vec<&str> = desktop.lines().filter_map(|line| line.strip_prefix("StartupWMClass=")).collect();
        assert_eq!(declared, [LINUX_WINDOW_CLASS]);
        let manifest = include_str!("../../packaging/flatpak/org.mraurevox.CryptoView.yml");
        assert!(manifest.lines().any(|line| line == format!("app-id: {LINUX_WINDOW_CLASS}")));
    }
}
