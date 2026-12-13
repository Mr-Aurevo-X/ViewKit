// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later
// Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X

use std::collections::HashMap;
use std::net::{IpAddr, SocketAddr};
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use reqwest::dns::{Addrs, Name, Resolve, Resolving};
use serde::{Deserialize, Serialize};
use tauri::Manager;
use tokio::sync::Semaphore;
use url::Url;

const MAX_FEEDS: usize = 80;
const MAX_BODY: usize = 1_500_000;
const MAX_CACHE: usize = 8_000_000;
const TRANSLATE_HOST: &str = "api.mymemory.translated.net";
const MAX_TRANSLATE_BATCH: usize = 16;
const MAX_TRANSLATE_CHARS: usize = 420;
const MAX_TRANSLATION_CACHE: usize = 1500;
const PRICE_HOST: &str = "raw.githubusercontent.com";
const PRICE_PATH: &str = "/pricify-ai/pc-hardware-prices/main/indices/pricify-indices.csv";
const PRICE_HEADER: &str = "index,name,unit,day,value,level,measured";
const MAX_PRICE_BODY: usize = 250_000;
const PRICE_FRESH_SECS: u64 = 12 * 60 * 60;
const MAX_MODEL_BODY: usize = 400_000;
const MAX_MODEL_CACHE: usize = 500_000;
const MODEL_FILES: [&str; 3] = ["rtx.live.json", "vga.live.json", "cpu.live.json"];
/// Semaines publiées lues en plus de la dernière : la semaine en cours et les huit précédentes.
const MODEL_WEEKS: u64 = 9;
const HISTORY_HOST: &str = "pricedrift.com.au";
const HISTORY_PATHS: [&str; 4] = [
    "/data/prices/gpu_nvidia.csv",
    "/data/prices/gpu_amd.csv",
    "/data/prices/cpu_amd.csv",
    "/data/prices/cpu_intel.csv",
];
const MAX_HISTORY_BODY: usize = 2_000_000;
const MAX_HISTORY_CACHE: usize = 8_000_000;
/// Manifeste de la dernière publication : installateurs Windows sur `GamingView-Releases`,
/// Flatpak sur `GamingView-Linux` (vérification opt-in sous Linux).
#[cfg(not(target_os = "linux"))]
const UPDATE_URL: &str =
    "https://github.com/Mr-Aurevo-X/GamingView-Releases/releases/latest/download/latest.json";
#[cfg(target_os = "linux")]
const UPDATE_URL: &str =
    "https://github.com/Mr-Aurevo-X/GamingView-Linux/releases/latest/download/latest.json";
const UPDATE_HOSTS: [&str; 3] = [
    "github.com",
    "release-assets.githubusercontent.com",
    "objects.githubusercontent.com",
];
const MAX_UPDATE_BODY: usize = 64_000;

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
    // Only a domain name passes: literal IPs (v4, and v6 in brackets) never go through the resolver.
    let Some(url::Host::Domain(raw)) = url.host() else {
        return false;
    };
    // "localhost." and "box.local." name the same machines as without the trailing dot.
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

/// Garde les adresses seulement si toutes sont publiques : un nom qui mêle IP publique et privée est refusé.
fn public_addrs(found: Vec<SocketAddr>) -> Option<Vec<SocketAddr>> {
    if !found.is_empty() && found.iter().all(|address| ip_ok(address.ip())) {
        Some(found)
    } else {
        None
    }
}

/// Résolveur DNS du client : chaque connexion, redirections comprises, passe par lui.
/// Le contrôle porte sur l'adresse réellement utilisée, ce qui ferme aussi le DNS rebinding.
struct PublicResolver;

impl Resolve for PublicResolver {
    fn resolve(&self, name: Name) -> Resolving {
        let host = name.as_str().to_string();
        Box::pin(async move {
            let found: Vec<SocketAddr> =
                tokio::net::lookup_host((host.as_str(), 0)).await?.collect();
            match public_addrs(found) {
                Some(addresses) => Ok(Box::new(addresses.into_iter()) as Addrs),
                None => Err("adresse non publique".into()),
            }
        })
    }
}

enum ReadError {
    TooBig,
    Failed,
}

/// Lit le corps par morceaux et s'arrête dès que le plafond est dépassé, sans tout télécharger.
async fn read_capped(mut response: reqwest::Response, max: usize) -> Result<Vec<u8>, ReadError> {
    if response
        .content_length()
        .is_some_and(|length| length > max as u64)
    {
        return Err(ReadError::TooBig);
    }
    let mut bytes = Vec::new();
    loop {
        match response.chunk().await {
            Ok(Some(chunk)) => {
                if bytes.len() + chunk.len() > max {
                    return Err(ReadError::TooBig);
                }
                bytes.extend_from_slice(&chunk);
            }
            Ok(None) => return Ok(bytes),
            Err(_) => return Err(ReadError::Failed),
        }
    }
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
            "GamingView/",
            env!("CARGO_PKG_VERSION"),
            " (+https://github.com/Mr-Aurevo-X/ViewKit)"
        ))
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
    let response = match http.get(url).send().await {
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
        Err(error) => {
            let message = match error {
                ReadError::TooBig => "Réponse trop lourde",
                ReadError::Failed => "Flux injoignable",
            };
            return FeedBody {
                url: raw.to_string(),
                status: Some(status.as_u16()),
                body: None,
                error: Some(message.to_string()),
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
    let mut url = Url::parse("https://api.mymemory.translated.net/get").ok()?;
    url.query_pairs_mut()
        .append_pair("q", text)
        .append_pair("langpair", &format!("{from}|{to}"));
    let response = http.get(url).send().await.ok()?;
    if response.url().host_str() != Some(TRANSLATE_HOST) || !response.status().is_success() {
        return None;
    }
    let bytes = read_capped(response, 100_000).await.ok()?;
    let body = String::from_utf8(bytes).ok()?;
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

fn price_cache_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?;
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory.join("prices-cache.json"))
}

fn price_url_ok(url: &Url) -> bool {
    url.scheme() == "https"
        && url.host_str() == Some(PRICE_HOST)
        && url.path() == PRICE_PATH
        && url.query().is_none()
}

fn price_body_ok(body: &str) -> bool {
    body.len() <= MAX_PRICE_BODY
        && !body.contains('\0')
        && body
            .lines()
            .next()
            .is_some_and(|line| line.trim_start_matches('\u{feff}').trim() == PRICE_HEADER)
}

fn read_price_cache(app: &tauri::AppHandle) -> Option<(u64, String)> {
    let path = price_cache_path(app).ok()?;
    let raw = std::fs::read_to_string(path).ok()?;
    if raw.len() > MAX_PRICE_BODY + 256 {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let fetched_at = parsed.get("fetchedAt")?.as_u64()?;
    let csv = parsed.get("csv")?.as_str()?.to_string();
    if !price_body_ok(&csv) {
        return None;
    }
    Some((fetched_at, csv))
}

fn write_price_cache(app: &tauri::AppHandle, fetched_at: u64, csv: &str) {
    let Ok(path) = price_cache_path(app) else {
        return;
    };
    let payload = serde_json::json!({ "fetchedAt": fetched_at, "csv": csv });
    if let Ok(raw) = serde_json::to_string(&payload) {
        let _ = std::fs::write(path, raw);
    }
}

#[derive(Serialize)]
struct PriceFile {
    #[serde(rename = "fetchedAt")]
    fetched_at: u64,
    stale: bool,
    csv: String,
}

#[tauri::command]
async fn read_prices(app: tauri::AppHandle, force: bool) -> Result<PriceFile, String> {
    let cached = read_price_cache(&app);
    let fresh = cached
        .as_ref()
        .is_some_and(|(fetched_at, _)| unix_now().saturating_sub(*fetched_at) < PRICE_FRESH_SECS);
    if !force && fresh {
        let (fetched_at, csv) = cached.expect("cache fraîche");
        return Ok(PriceFile {
            fetched_at,
            stale: false,
            csv,
        });
    }
    let url = Url::parse(&format!("https://{PRICE_HOST}{PRICE_PATH}"))
        .map_err(|_| "Indice indisponible".to_string())?;
    if !price_url_ok(&url) {
        return cached_or_err(cached);
    }
    let http = client()?;
    let response = match http.get(url).send().await {
        Ok(response) => response,
        Err(_) => return cached_or_err(cached),
    };
    if !price_url_ok(response.url()) || !response.status().is_success() {
        return cached_or_err(cached);
    }
    let body = match read_capped(response, MAX_PRICE_BODY)
        .await
        .ok()
        .and_then(|bytes| String::from_utf8(bytes).ok())
    {
        Some(body) => body,
        None => return cached_or_err(cached),
    };
    if !price_body_ok(&body) {
        return cached_or_err(cached);
    }
    let fetched_at = unix_now();
    write_price_cache(&app, fetched_at, &body);
    Ok(PriceFile {
        fetched_at,
        stale: false,
        csv: body,
    })
}

/// Date civile (année, mois, jour) d'un nombre de jours depuis le 1er janvier 1970.
fn civil_from_days(days: i64) -> (i64, u32, u32) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    let year = yoe + era * 400 + i64::from(month <= 2);
    (year, month, day)
}

fn days_from_civil(year: i64, month: u32, day: u32) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = year.div_euclid(400);
    let yoe = year.rem_euclid(400);
    let month = i64::from(month);
    let doy = (153 * (if month > 2 { month - 3 } else { month + 9 }) + 2) / 5 + i64::from(day) - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

/// Semaine ISO (année, numéro) du jour donné, compté depuis le 1er janvier 1970.
fn iso_week(days: i64) -> (i64, u32) {
    let weekday = (days + 3).rem_euclid(7) + 1;
    let thursday = days - weekday + 4;
    let (year, _, _) = civil_from_days(thursday);
    let week = (thursday - days_from_civil(year, 1, 1)) / 7 + 1;
    (year, week as u32)
}

/// Fichiers Pricify à lire : la dernière publication et les semaines récentes, calculées à partir de la date du jour.
fn model_paths(now_secs: u64) -> Vec<String> {
    let today = (now_secs / 86_400) as i64;
    let weeks: Vec<(i64, u32)> = (0..MODEL_WEEKS)
        .map(|back| iso_week(today - 7 * back as i64))
        .collect();
    let mut paths = Vec::new();
    for file in MODEL_FILES {
        paths.push(format!(
            "/pricify-ai/pc-hardware-prices/main/latest/json/{file}"
        ));
        for (year, week) in &weeks {
            paths.push(format!(
                "/pricify-ai/pc-hardware-prices/main/data/{year}/W{week:02}/json/{file}"
            ));
        }
    }
    paths
}

fn model_url_ok(url: &Url, paths: &[String]) -> bool {
    url.scheme() == "https"
        && url.host_str() == Some(PRICE_HOST)
        && paths.iter().any(|path| path == url.path())
}

fn model_source(path: &str) -> Option<&'static str> {
    if path.ends_with("/rtx.live.json") {
        Some("rtx")
    } else if path.ends_with("/vga.live.json") {
        Some("vga")
    } else if path.ends_with("/cpu.live.json") {
        Some("cpu")
    } else {
        None
    }
}

fn model_price(model: &serde_json::Value) -> Option<f64> {
    for key in ["week_close", "week_low"] {
        let Some(value) = model.get(key).and_then(|item| item.as_f64()) else {
            continue;
        };
        if value.is_finite() && value > 0.0 && value < 100_000.0 {
            return Some(value);
        }
    }
    None
}

fn model_name_ok(name: &str) -> bool {
    let chars = name.chars().count();
    chars > 0 && chars <= 80 && !name.chars().any(|char| char.is_control())
}

fn absorb_models(body: &str, source: &str, rows: &mut HashMap<String, HashMap<String, f64>>) {
    let Ok(parsed) = serde_json::from_str::<serde_json::Value>(body) else {
        return;
    };
    let Some(day) = parsed.get("to").and_then(|value| value.as_str()) else {
        return;
    };
    if day.len() != 10
        || !day.chars().enumerate().all(|(index, char)| match index {
            4 | 7 => char == '-',
            _ => char.is_ascii_digit(),
        })
    {
        return;
    }
    let Some(models) = parsed.get("models").and_then(|value| value.as_array()) else {
        return;
    };
    for model in models {
        let Some(name) = model.get("name").and_then(|value| value.as_str()) else {
            continue;
        };
        let name = name.trim();
        let Some(value) = model_price(model) else {
            continue;
        };
        if !model_name_ok(name) {
            continue;
        }
        let key = format!("{source}\n{name}");
        rows.entry(key).or_default().insert(day.to_string(), value);
    }
}

fn model_cache_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?;
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory.join("model-prices-v2.json"))
}

fn read_model_cache(app: &tauri::AppHandle) -> Option<(u64, Vec<ModelRow>)> {
    let path = model_cache_path(app).ok()?;
    let raw = std::fs::read_to_string(path).ok()?;
    if raw.len() > MAX_MODEL_CACHE {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let fetched_at = parsed.get("fetchedAt")?.as_u64()?;
    let rows: Vec<ModelRow> = serde_json::from_value(parsed.get("rows")?.clone()).ok()?;
    if rows.is_empty() {
        return None;
    }
    Some((fetched_at, rows))
}

fn write_model_cache(app: &tauri::AppHandle, fetched_at: u64, rows: &[ModelRow]) {
    let Ok(path) = model_cache_path(app) else {
        return;
    };
    let payload = serde_json::json!({ "fetchedAt": fetched_at, "rows": rows });
    if let Ok(raw) = serde_json::to_string(&payload) {
        if raw.len() <= MAX_MODEL_CACHE {
            let _ = std::fs::write(path, raw);
        }
    }
}

#[derive(Serialize, Deserialize)]
struct ModelPoint {
    day: String,
    value: f64,
}

#[derive(Serialize, Deserialize)]
struct ModelRow {
    source: String,
    name: String,
    points: Vec<ModelPoint>,
}

#[derive(Serialize)]
struct ModelFile {
    #[serde(rename = "fetchedAt")]
    fetched_at: u64,
    stale: bool,
    rows: Vec<ModelRow>,
}

fn rows_from(map: HashMap<String, HashMap<String, f64>>) -> Vec<ModelRow> {
    let mut rows = Vec::new();
    for (key, days) in map {
        let Some((source, name)) = key.split_once('\n') else {
            continue;
        };
        if !matches!(source, "rtx" | "vga" | "cpu") || !model_name_ok(name) {
            continue;
        }
        let mut points: Vec<ModelPoint> = days
            .into_iter()
            .filter(|(_, value)| value.is_finite() && *value > 0.0)
            .map(|(day, value)| ModelPoint { day, value })
            .collect();
        points.sort_by(|left, right| left.day.cmp(&right.day));
        if points.is_empty() {
            continue;
        }
        rows.push(ModelRow {
            source: source.to_string(),
            name: name.to_string(),
            points,
        });
    }
    rows.sort_by(|left, right| {
        left.source
            .cmp(&right.source)
            .then(left.name.cmp(&right.name))
    });
    rows.truncate(500);
    rows
}

async fn pull_models(http: &reqwest::Client, path: &str, paths: &[String]) -> Option<String> {
    let url = Url::parse(&format!("https://{PRICE_HOST}{path}")).ok()?;
    if !model_url_ok(&url, paths) {
        return None;
    }
    let response = http.get(url).send().await.ok()?;
    if !model_url_ok(response.url(), paths) || !response.status().is_success() {
        return None;
    }
    let bytes = read_capped(response, MAX_MODEL_BODY).await.ok()?;
    if bytes.contains(&0) {
        return None;
    }
    String::from_utf8(bytes).ok()
}

#[tauri::command]
async fn read_model_prices(app: tauri::AppHandle, force: bool) -> Result<ModelFile, String> {
    let cached = read_model_cache(&app);
    let fresh = cached
        .as_ref()
        .is_some_and(|(fetched_at, _)| unix_now().saturating_sub(*fetched_at) < PRICE_FRESH_SECS);
    if !force && fresh {
        let (fetched_at, rows) = cached.expect("cache modèles fraîche");
        return Ok(ModelFile {
            fetched_at,
            stale: false,
            rows,
        });
    }
    let http = client()?;
    let limit = Arc::new(Semaphore::new(4));
    let paths = Arc::new(model_paths(unix_now()));
    let mut tasks = Vec::new();
    for path in paths.iter() {
        let path = path.clone();
        let http = http.clone();
        let limit = limit.clone();
        let paths = paths.clone();
        tasks.push(tokio::spawn(async move {
            let Ok(_permit) = limit.acquire_owned().await else {
                return None;
            };
            let source = model_source(&path)?;
            let body = pull_models(&http, &path, &paths).await?;
            Some((source, body))
        }));
    }
    let mut map: HashMap<String, HashMap<String, f64>> = HashMap::new();
    for task in tasks {
        if let Ok(Some((source, body))) = task.await {
            absorb_models(&body, source, &mut map);
        }
    }
    let rows = rows_from(map);
    if rows.is_empty() {
        return match cached {
            Some((fetched_at, kept)) => Ok(ModelFile {
                fetched_at,
                stale: true,
                rows: kept,
            }),
            None => Err("Modèles indisponibles".to_string()),
        };
    }
    let fetched_at = unix_now();
    write_model_cache(&app, fetched_at, &rows);
    Ok(ModelFile {
        fetched_at,
        stale: false,
        rows,
    })
}

fn history_url_ok(url: &Url) -> bool {
    url.scheme() == "https"
        && url.host_str() == Some(HISTORY_HOST)
        && HISTORY_PATHS.iter().any(|path| path == &url.path())
}

fn history_cache_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let directory = cache_dir(app)?;
    std::fs::create_dir_all(&directory).map_err(|_| "Dossier local inaccessible".to_string())?;
    Ok(directory.join("price-history.json"))
}

fn read_history_cache(app: &tauri::AppHandle) -> Option<(u64, Vec<String>)> {
    let path = history_cache_path(app).ok()?;
    let raw = std::fs::read_to_string(path).ok()?;
    if raw.len() > MAX_HISTORY_CACHE {
        return None;
    }
    let parsed: serde_json::Value = serde_json::from_str(&raw).ok()?;
    let fetched_at = parsed.get("fetchedAt")?.as_u64()?;
    let files = parsed.get("files")?.as_array()?;
    let csv: Vec<String> = files
        .iter()
        .filter_map(|value| value.as_str().map(str::to_string))
        .collect();
    if csv.is_empty() {
        return None;
    }
    Some((fetched_at, csv))
}

fn write_history_cache(app: &tauri::AppHandle, fetched_at: u64, files: &[String]) {
    let Ok(path) = history_cache_path(app) else {
        return;
    };
    let payload = serde_json::json!({ "fetchedAt": fetched_at, "files": files });
    if let Ok(raw) = serde_json::to_string(&payload) {
        if raw.len() <= MAX_HISTORY_CACHE {
            let _ = std::fs::write(path, raw);
        }
    }
}

#[derive(Serialize)]
struct HistoryFile {
    #[serde(rename = "fetchedAt")]
    fetched_at: u64,
    stale: bool,
    files: Vec<String>,
}

async fn pull_history(http: &reqwest::Client, path: &str) -> Option<String> {
    let url = Url::parse(&format!("https://{HISTORY_HOST}{path}")).ok()?;
    if !history_url_ok(&url) {
        return None;
    }
    let response = http.get(url).send().await.ok()?;
    if !history_url_ok(response.url()) || !response.status().is_success() {
        return None;
    }
    let bytes = read_capped(response, MAX_HISTORY_BODY).await.ok()?;
    if bytes.contains(&0) || !bytes.starts_with(b"product_id,") {
        return None;
    }
    String::from_utf8(bytes).ok()
}

#[tauri::command]
async fn read_price_history(app: tauri::AppHandle, force: bool) -> Result<HistoryFile, String> {
    let cached = read_history_cache(&app);
    let fresh = cached
        .as_ref()
        .is_some_and(|(fetched_at, _)| unix_now().saturating_sub(*fetched_at) < PRICE_FRESH_SECS);
    if !force && fresh {
        let (fetched_at, files) = cached.expect("cache historique fraîche");
        return Ok(HistoryFile {
            fetched_at,
            stale: false,
            files,
        });
    }
    let http = client()?;
    let mut tasks = Vec::new();
    for path in HISTORY_PATHS {
        let http = http.clone();
        tasks.push(tokio::spawn(async move { pull_history(&http, path).await }));
    }
    let mut files = Vec::new();
    for task in tasks {
        if let Ok(Some(body)) = task.await {
            files.push(body);
        }
    }
    if files.is_empty() {
        return match cached {
            Some((fetched_at, kept)) => Ok(HistoryFile {
                fetched_at,
                stale: true,
                files: kept,
            }),
            None => Err("Historique indisponible".to_string()),
        };
    }
    let fetched_at = unix_now();
    write_history_cache(&app, fetched_at, &files);
    Ok(HistoryFile {
        fetched_at,
        stale: false,
        files,
    })
}

fn cached_or_err(cached: Option<(u64, String)>) -> Result<PriceFile, String> {
    match cached {
        Some((fetched_at, csv)) => Ok(PriceFile {
            fetched_at,
            stale: true,
            csv,
        }),
        None => Err("Indice indisponible".to_string()),
    }
}

#[tauri::command]
fn write_cache(app: tauri::AppHandle, json: String) -> Result<(), String> {
    if json.len() > MAX_CACHE {
        return Err("Cache trop lourd".to_string());
    }
    let path = cache_path(&app)?;
    std::fs::write(path, json).map_err(|_| "Cache inaccessible".to_string())
}

fn update_url_ok(url: &Url) -> bool {
    url.scheme() == "https"
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && url
            .host_str()
            .is_some_and(|host| UPDATE_HOSTS.contains(&host))
}

const CHANNEL: &str = viewkit_platform::update_channel(viewkit_platform::CURRENT_OS).as_str();

#[derive(Serialize)]
struct UpdateCheck {
    /// « github » (Windows), « flatpak » (Linux) ou « manual » (Android).
    channel: &'static str,
    status: Option<u16>,
    body: Option<String>,
}

/// Lit le manifeste latest.json de la dernière publication. Rien n'est téléchargé ni installé.
#[tauri::command]
async fn check_update() -> UpdateCheck {
    let failed = UpdateCheck {
        channel: CHANNEL,
        status: None,
        body: None,
    };
    let Ok(http) = reqwest::Client::builder()
        .dns_resolver(Arc::new(PublicResolver))
        .redirect(reqwest::redirect::Policy::custom(|attempt| {
            if attempt.previous().len() >= 5 {
                attempt.error("trop de redirections")
            } else if update_url_ok(attempt.url()) {
                attempt.follow()
            } else {
                attempt.stop()
            }
        }))
        .timeout(Duration::from_secs(8))
        .connect_timeout(Duration::from_secs(5))
        .user_agent(concat!(
            "GamingView/",
            env!("CARGO_PKG_VERSION"),
            " (+https://github.com/Mr-Aurevo-X/ViewKit)"
        ))
        .build()
    else {
        return failed;
    };
    let Ok(response) = http.get(UPDATE_URL).send().await else {
        return failed;
    };
    let status = response.status().as_u16();
    if !update_url_ok(response.url()) {
        return failed;
    }
    if !response.status().is_success() {
        return UpdateCheck {
            channel: CHANNEL,
            status: Some(status),
            body: None,
        };
    }
    let Ok(bytes) = read_capped(response, MAX_UPDATE_BODY).await else {
        return failed;
    };
    UpdateCheck {
        channel: CHANNEL,
        status: Some(status),
        body: String::from_utf8(bytes).ok(),
    }
}

/// Classe de la fenêtre sous Linux : app_id Wayland et WM_CLASS X11. Égale à l'id Flatpak et au
/// `StartupWMClass` du `.desktop`, pour que la barre des tâches rattache la fenêtre à son icône.
/// Sans elle, GTK prend le nom du binaire. Windows et Android ne sont pas concernés.
pub const LINUX_WINDOW_CLASS: &str = "org.mraurevox.GamingView";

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
        .invoke_handler(tauri::generate_handler![
            fetch_feeds,
            read_cache,
            write_cache,
            translate_texts,
            read_prices,
            read_model_prices,
            read_price_history,
            check_update
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement");
}

#[cfg(test)]
mod tests {
    use super::{
        history_url_ok, ip_ok, model_name_ok, model_url_ok, price_body_ok, price_url_ok,
        update_url_ok, url_shape_ok,
    };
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
        assert!(super::translation_usable("NVIDIA lance la RTX 5090"));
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
            &Url::parse("https://www.jeuxvideo.com/rss/rss.xml").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("http://www.jeuxvideo.com/rss").unwrap()
        ));
        assert!(!url_shape_ok(&Url::parse("https://127.0.0.1/rss").unwrap()));
        assert!(!url_shape_ok(&Url::parse("https://localhost/rss").unwrap()));
        assert!(!url_shape_ok(
            &Url::parse("https://user:pass@example.com/rss").unwrap()
        ));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1))));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1))));
        assert!(!ip_ok(std::net::IpAddr::V6(Ipv6Addr::LOCALHOST)));
        assert!(ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1))));
    }

    #[test]
    fn price_file_stays_on_the_declared_host() {
        let url = Url::parse("https://raw.githubusercontent.com/pricify-ai/pc-hardware-prices/main/indices/pricify-indices.csv").unwrap();
        assert!(price_url_ok(&url));
        assert!(!price_url_ok(
            &Url::parse("https://example.com/pricify-indices.csv").unwrap()
        ));
        assert!(!price_url_ok(&Url::parse("http://raw.githubusercontent.com/pricify-ai/pc-hardware-prices/main/indices/pricify-indices.csv").unwrap()));
        assert!(price_body_ok(
            "index,name,unit,day,value,level,measured\ngpu,Graphics,,2026-10-01,100,,10\n"
        ));
        assert!(!price_body_ok("not,a,price,file\n"));
        let model = Url::parse("https://raw.githubusercontent.com/pricify-ai/pc-hardware-prices/main/latest/json/rtx.live.json").unwrap();
        let paths = super::model_paths(super::unix_now());
        assert!(model_url_ok(&model, &paths));
        assert!(!model_url_ok(
            &Url::parse("https://example.com/rtx.live.json").unwrap(),
            &paths
        ));
        assert!(model_name_ok("GeForce RTX 5060"));
        assert!(!model_name_ok("carte\nsecrète"));
        let priced = serde_json::json!({"week_close": null, "week_low": 400.0});
        assert_eq!(super::model_price(&priced), Some(400.0));
        assert_eq!(
            super::model_price(&serde_json::json!({"week_close": 429.0, "week_low": 399.0})),
            Some(429.0)
        );
        assert_eq!(
            super::model_price(&serde_json::json!({"week_close": null, "week_low": null})),
            None
        );
        let history = Url::parse("https://pricedrift.com.au/data/prices/gpu_nvidia.csv").unwrap();
        assert!(history_url_ok(&history));
        assert!(!history_url_ok(
            &Url::parse("https://pricedrift.com.au/data/prices/other.csv").unwrap()
        ));
    }

    #[test]
    fn resolver_keeps_public_addresses_only() {
        let public: std::net::SocketAddr = "1.1.1.1:443".parse().unwrap();
        let private: std::net::SocketAddr = "192.168.1.10:443".parse().unwrap();
        let loopback: std::net::SocketAddr = "[::1]:443".parse().unwrap();
        assert_eq!(super::public_addrs(vec![public]), Some(vec![public]));
        assert_eq!(super::public_addrs(vec![public, private]), None);
        assert_eq!(super::public_addrs(vec![loopback]), None);
        assert_eq!(super::public_addrs(Vec::new()), None);
    }

    #[tokio::test]
    async fn resolver_refuses_localhost() {
        use reqwest::dns::Resolve;
        let name: reqwest::dns::Name = "localhost".parse().unwrap();
        assert!(super::PublicResolver.resolve(name).await.is_err());
    }

    fn response(body: &'static str) -> reqwest::Response {
        reqwest::Response::from(http::Response::new(body))
    }

    #[tokio::test]
    async fn body_reading_stops_at_the_cap() {
        assert_eq!(
            super::read_capped(response("abcdef"), 6).await.ok(),
            Some(b"abcdef".to_vec())
        );
        assert!(matches!(
            super::read_capped(response("abcdefg"), 6).await,
            Err(super::ReadError::TooBig)
        ));
    }

    #[test]
    fn iso_weeks_follow_the_calendar() {
        let day = |y, m, d| super::days_from_civil(y, m, d);
        assert_eq!(super::civil_from_days(day(2026, 12, 9)), (2026, 12, 9));
        assert_eq!(super::iso_week(day(2026, 12, 9)), (2026, 50));
        assert_eq!(super::iso_week(day(2026, 11, 30)), (2026, 49));
        assert_eq!(super::iso_week(day(2026, 10, 5)), (2026, 41));
        // Bords d'année : le 1er janvier 2027 tombe un vendredi, il appartient à la semaine 53 de 2026.
        assert_eq!(super::iso_week(day(2027, 1, 1)), (2026, 53));
        assert_eq!(super::iso_week(day(2027, 1, 4)), (2027, 1));
        assert_eq!(super::iso_week(day(2024, 12, 30)), (2025, 1));
    }

    #[test]
    fn model_paths_track_recent_weeks() {
        let now = super::days_from_civil(2026, 12, 9) as u64 * 86_400;
        let paths = super::model_paths(now);
        assert!(paths.contains(
            &"/pricify-ai/pc-hardware-prices/main/latest/json/rtx.live.json".to_string()
        ));
        assert!(paths.contains(
            &"/pricify-ai/pc-hardware-prices/main/data/2026/W50/json/cpu.live.json".to_string()
        ));
        assert!(paths.contains(
            &"/pricify-ai/pc-hardware-prices/main/data/2026/W42/json/vga.live.json".to_string()
        ));
        assert!(!paths.iter().any(|path| path.contains("/W41/")));
        let january = super::days_from_civil(2027, 1, 13) as u64 * 86_400;
        let paths = super::model_paths(january);
        assert!(paths.contains(
            &"/pricify-ai/pc-hardware-prices/main/data/2027/W02/json/rtx.live.json".to_string()
        ));
        assert!(paths.contains(
            &"/pricify-ai/pc-hardware-prices/main/data/2026/W53/json/rtx.live.json".to_string()
        ));
    }

    #[test]
    fn update_hosts_only() {
        assert!(update_url_ok(&Url::parse(super::UPDATE_URL).unwrap()));
        assert!(update_url_ok(
            &Url::parse(
                "https://release-assets.githubusercontent.com/github-production-release-asset/1/2"
            )
            .unwrap()
        ));
        assert!(!update_url_ok(&Url::parse("http://github.com/Mr-Aurevo-X/GamingView-Releases/releases/latest/download/latest.json").unwrap()));
        assert!(!update_url_ok(
            &Url::parse("https://example.com/latest.json").unwrap()
        ));
        assert!(!update_url_ok(
            &Url::parse("https://user:pass@github.com/latest.json").unwrap()
        ));
    }

    #[test]
    fn update_manifest_matches_the_platform() {
        #[cfg(target_os = "linux")]
        assert!(super::UPDATE_URL.starts_with("https://github.com/Mr-Aurevo-X/GamingView-Linux/"));
        #[cfg(not(target_os = "linux"))]
        assert!(super::UPDATE_URL.starts_with("https://github.com/Mr-Aurevo-X/GamingView-Releases/"));
        assert!(!super::UPDATE_URL.ends_with(".exe"));
        assert_eq!(super::CHANNEL, if cfg!(target_os = "linux") { "flatpak" } else if cfg!(target_os = "android") { "manual" } else { "github" });
    }
}

#[cfg(test)]
mod linux_window_class_tests {
    use super::LINUX_WINDOW_CLASS;

    // Le .desktop installé par le Flatpak doit déclarer la classe fixée par le code, et l'id
    // Flatpak doit être la même : sinon KDE ne rattache pas la fenêtre à son icône.
    #[test]
    fn desktop_file_declares_the_window_class_set_by_the_code() {
        let desktop = include_str!("../../packaging/flatpak/org.mraurevox.GamingView.desktop");
        let declared: Vec<&str> = desktop.lines().filter_map(|line| line.strip_prefix("StartupWMClass=")).collect();
        assert_eq!(declared, [LINUX_WINDOW_CLASS]);
        let manifest = include_str!("../../packaging/flatpak/org.mraurevox.GamingView.yml");
        assert!(manifest.lines().any(|line| line == format!("app-id: {LINUX_WINDOW_CLASS}")));
    }
}
