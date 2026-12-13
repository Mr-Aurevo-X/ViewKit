// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later
// Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X

use std::collections::HashMap;
use std::net::IpAddr;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::Manager;
use tokio::sync::Semaphore;
use url::Url;

const USER_AGENT: &str = concat!(
    "PluriView/",
    env!("CARGO_PKG_VERSION"),
    " (+https://github.com/Mr-Aurevo-X/ViewKit)"
);
const MAX_FEEDS: usize = 80;
const MAX_BODY: usize = 1_500_000;
const MAX_CACHE: usize = 8_000_000;
const TRANSLATE_HOST: &str = "api.mymemory.translated.net";
const MAX_TRANSLATE_BATCH: usize = 16;
const MAX_TRANSLATE_CHARS: usize = 420;
const MAX_TRANSLATION_CACHE: usize = 1500;
/// Manifeste de la dernière publication : installateurs Windows sur `PluriView-Releases`,
/// Flatpak sur `PluriView-Linux` (vérification opt-in sous Linux).
#[cfg(not(target_os = "linux"))]
const UPDATE_URL: &str =
    "https://github.com/Mr-Aurevo-X/PluriView-Releases/releases/latest/download/latest.json";
#[cfg(target_os = "linux")]
const UPDATE_URL: &str =
    "https://github.com/Mr-Aurevo-X/PluriView-Linux/releases/latest/download/latest.json";
const UPDATE_HOSTS: [&str; 3] = [
    "github.com",
    "release-assets.githubusercontent.com",
    "objects.githubusercontent.com",
];
const MAX_UPDATE_BODY: usize = 64_000;
/// Cours de la Bourse : seules ces adresses sont lues, rien d'autre.
const MARKET_URLS: [&str; 13] = [
    "https://query1.finance.yahoo.com/v8/finance/chart/%5EBFX?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/%5EAEX?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/%5EFCHI?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/%5EGDAXI?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/%5ESTOXX50E?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/GC%3DF?range=1d&interval=1d",
    "https://query1.finance.yahoo.com/v8/finance/chart/BZ%3DF?range=1d&interval=1d",
    "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=2&format=csvdata",
    "https://data-api.ecb.europa.eu/service/data/EXR/D.GBP.EUR.SP00.A?lastNObservations=2&format=csvdata",
    "https://data-api.ecb.europa.eu/service/data/EXR/D.CHF.EUR.SP00.A?lastNObservations=2&format=csvdata",
    "https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata",
    "https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.MRR_FR.LEV?lastNObservations=1&format=csvdata",
];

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
    // 192.0.0.0/24 (IETF) et 192.0.2.0/24 (TEST-NET-1) seulement : le reste de 192.0.x.x est public.
    let third = ip.octets()[2];
    if first == 192 && second == 0 && (third == 0 || third == 2) {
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

#[derive(Debug, PartialEq, Eq)]
enum Lookup {
    Public,
    NotPublic,
    Failed,
}

/// Verdict sur les adresses d'un hôte : toutes publiques, au moins une interne, ou résolution impossible (hors ligne).
fn lookup_verdict(found: Option<&[IpAddr]>) -> Lookup {
    match found {
        None | Some([]) => Lookup::Failed,
        Some(addresses) if addresses.iter().all(|address| ip_ok(*address)) => Lookup::Public,
        Some(_) => Lookup::NotPublic,
    }
}

async fn host_lookup(host: &str) -> Lookup {
    match tokio::net::lookup_host((host, 443)).await {
        Ok(addresses) => {
            let found: Vec<IpAddr> = addresses.map(|address| address.ip()).collect();
            lookup_verdict(Some(&found))
        }
        Err(_) => lookup_verdict(None),
    }
}

async fn host_is_public(host: &str) -> bool {
    host_lookup(host).await == Lookup::Public
}

/// Résolveur DNS du client : refuse tout hôte dont une adresse n'est pas publique, y compris après une redirection
/// et au moment même de la connexion (pas de changement d'adresse entre le contrôle et la requête).
struct PublicResolver;

impl reqwest::dns::Resolve for PublicResolver {
    fn resolve(&self, name: reqwest::dns::Name) -> reqwest::dns::Resolving {
        let host = name.as_str().to_string();
        Box::pin(async move {
            let found: Vec<std::net::SocketAddr> =
                tokio::net::lookup_host((host.as_str(), 0)).await?.collect();
            let ips: Vec<IpAddr> = found.iter().map(|address| address.ip()).collect();
            if lookup_verdict(Some(&ips)) != Lookup::Public {
                return Err("adresse non publique".into());
            }
            let addrs: reqwest::dns::Addrs = Box::new(found.into_iter());
            Ok(addrs)
        })
    }
}

enum BodyError {
    TooLarge,
    Broken,
}

/// Reads the (already decompressed) body chunk by chunk and stops as soon as `max` is exceeded:
/// a compressed response cannot fill memory before the size check.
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
        .user_agent(USER_AGENT)
        .dns_resolver(Arc::new(PublicResolver))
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
    match host_lookup(host).await {
        Lookup::Public => {}
        Lookup::NotPublic => return refused(raw, started),
        Lookup::Failed => {
            return FeedBody {
                url: raw.to_string(),
                status: None,
                body: None,
                error: Some("Flux injoignable".to_string()),
                ms: started.elapsed().as_millis() as u64,
            };
        }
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

fn market_url_ok(url: &Url) -> bool {
    if !url_shape_ok(url) {
        return false;
    }
    match url.host_str() {
        Some("query1.finance.yahoo.com") => url.path().starts_with("/v8/finance/chart/"),
        Some("data-api.ecb.europa.eu") => url.path().starts_with("/service/data/"),
        _ => false,
    }
}

/// Lit les cours de la Bourse, uniquement aux adresses de MARKET_URLS.
#[tauri::command]
async fn fetch_markets() -> Result<Vec<FeedBody>, String> {
    let http = client()?;
    let mut bodies = Vec::with_capacity(MARKET_URLS.len());
    for raw in MARKET_URLS {
        let started = Instant::now();
        match Url::parse(raw) {
            Ok(url) if market_url_ok(&url) => bodies.push(pull(&http, raw).await),
            _ => bodies.push(refused(raw, started)),
        }
    }
    Ok(bodies)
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

#[tauri::command]
async fn check_update() -> UpdateCheck {
    let failed = UpdateCheck {
        channel: CHANNEL,
        status: None,
        body: None,
    };
    let Ok(http) = reqwest::Client::builder()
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
        .user_agent(USER_AGENT)
        .dns_resolver(Arc::new(PublicResolver))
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
    matches!(value, "fr" | "en" | "de" | "nl" | "lb")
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
    let body = String::from_utf8(read_capped(response, 100_000).await.ok()?).ok()?;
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
pub const LINUX_WINDOW_CLASS: &str = "org.mraurevox.PluriView";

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
            fetch_markets,
            check_update
        ])
        .run(tauri::generate_context!())
        .expect("erreur au lancement");
}

#[cfg(test)]
mod tests {
    use super::{ip_ok, market_url_ok, update_url_ok, url_shape_ok};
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
            "Le gouvernement fédéral adopte le budget"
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
            &Url::parse("https://www.lalibre.be/arc/outboundfeeds/rss/section/belgique/").unwrap()
        ));
        assert!(!url_shape_ok(
            &Url::parse("http://www.lalibre.be/rss").unwrap()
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
    fn only_reserved_192_0_blocks_are_refused() {
        assert!(ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(192, 0, 66, 211))));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(192, 0, 0, 8))));
        assert!(!ip_ok(std::net::IpAddr::V4(Ipv4Addr::new(192, 0, 2, 1))));
    }

    #[test]
    fn lookup_verdicts() {
        use super::{lookup_verdict, Lookup};
        let public = [std::net::IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1))];
        let mixed = [
            std::net::IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1)),
            std::net::IpAddr::V4(Ipv4Addr::new(10, 0, 0, 1)),
        ];
        assert_eq!(lookup_verdict(Some(&public)), Lookup::Public);
        assert_eq!(lookup_verdict(Some(&mixed)), Lookup::NotPublic);
        assert_eq!(lookup_verdict(Some(&[])), Lookup::Failed);
        assert_eq!(lookup_verdict(None), Lookup::Failed);
    }

    #[test]
    fn user_agent_follows_the_crate_version() {
        assert_eq!(
            super::USER_AGENT,
            concat!(
                "PluriView/",
                env!("CARGO_PKG_VERSION"),
                " (+https://github.com/Mr-Aurevo-X/ViewKit)"
            )
        );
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
        assert!(!update_url_ok(&Url::parse("http://github.com/Mr-Aurevo-X/PluriView-Releases/releases/latest/download/latest.json").unwrap()));
        assert!(!update_url_ok(
            &Url::parse("https://example.com/latest.json").unwrap()
        ));
        assert!(!update_url_ok(
            &Url::parse("https://user:pass@github.com/latest.json").unwrap()
        ));
    }

    #[test]
    fn market_hosts_only() {
        for raw in super::MARKET_URLS {
            assert!(market_url_ok(&Url::parse(raw).unwrap()), "{raw}");
        }
        assert!(!market_url_ok(
            &Url::parse("https://example.com/v8/finance/chart/%5EBFX").unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("http://query1.finance.yahoo.com/v8/finance/chart/%5EBFX").unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("https://query1.finance.yahoo.com/v7/finance/quote?symbols=%5EBFX")
                .unwrap()
        ));
        assert!(!market_url_ok(
            &Url::parse("https://api.coingecko.com/api/v3/simple/price").unwrap()
        ));
        assert!(super::MARKET_URLS
            .iter()
            .any(|raw| raw.contains("/v8/finance/chart/%5EBFX")));
        assert!(super::MARKET_URLS
            .iter()
            .any(|raw| raw.contains("EXR/D.CHF.EUR")));
    }

    #[test]
    fn update_manifest_matches_the_platform() {
        #[cfg(target_os = "linux")]
        assert!(super::UPDATE_URL.starts_with("https://github.com/Mr-Aurevo-X/PluriView-Linux/"));
        #[cfg(not(target_os = "linux"))]
        assert!(super::UPDATE_URL.starts_with("https://github.com/Mr-Aurevo-X/PluriView-Releases/"));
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
        let desktop = include_str!("../../packaging/flatpak/org.mraurevox.PluriView.desktop");
        let declared: Vec<&str> = desktop.lines().filter_map(|line| line.strip_prefix("StartupWMClass=")).collect();
        assert_eq!(declared, [LINUX_WINDOW_CLASS]);
        let manifest = include_str!("../../packaging/flatpak/org.mraurevox.PluriView.yml");
        assert!(manifest.lines().any(|line| line == format!("app-id: {LINUX_WINDOW_CLASS}")));
    }
}
