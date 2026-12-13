// Copyright (C) 2026 Mr-Aurevo-X
// SPDX-License-Identifier: GPL-3.0-or-later
// Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X

//! Ce qui change d'une plateforme à l'autre dans les apps ViewKit, au même endroit
//! pour CryptoView, GamingView et PluriView :
//!
//! - la plateforme de compilation ([`Os`], [`CURRENT_OS`]) ;
//! - le canal de mise à jour ([`UpdateChannel`]) : release GitHub sous Windows,
//!   Flatpak sous Linux (vérification opt-in sur `*-Linux-Releases`), APK
//!   installé à la main sous Android ;
//! - le dossier du réglage partagé par les apps Mr-Aurevo-X
//!   (`Mr-Aurevo-X/user-settings.json`) : `%LOCALAPPDATA%` sous Windows,
//!   `$XDG_CONFIG_HOME` sous Linux (le vrai dossier de l'utilisateur, aussi depuis
//!   le bac à sable Flatpak) ;
//! - le dossier des caches : `$XDG_CACHE_HOME/<identifiant>` sous Linux, le dossier
//!   de données de l'app ailleurs (comportement Windows et Android inchangé).
//!
//! Le module ne fait aucun appel réseau.

use std::ffi::OsString;
use std::path::{Path, PathBuf};

/// Dossier commun aux apps Mr-Aurevo-X.
pub const SUITE_DIR: &str = "Mr-Aurevo-X";
/// Fichier du réglage partagé.
pub const SUITE_FILE: &str = "user-settings.json";
/// Clé du réglage partagé « vérifier les nouvelles versions sur GitHub ».
pub const CHECK_UPDATES_KEY: &str = "checkGithubUpdates";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Os {
    Windows,
    Linux,
    Android,
    MacOs,
    Other,
}

/// Plateforme pour laquelle le binaire est compilé.
pub const CURRENT_OS: Os = if cfg!(target_os = "android") {
    Os::Android
} else if cfg!(target_os = "windows") {
    Os::Windows
} else if cfg!(target_os = "linux") {
    Os::Linux
} else if cfg!(target_os = "macos") {
    Os::MacOs
} else {
    Os::Other
};

/// Par où arrive une nouvelle version.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum UpdateChannel {
    /// Installateur publié sur le dépôt `*-Releases` : l'app peut lire le numéro
    /// de la dernière version (jamais télécharger ni installer).
    GithubRelease,
    /// Flatpak : `flatpak update` ou la logithèque installent la nouvelle version.
    /// L'app peut, si l'utilisateur l'active (désactivé par défaut), lire le numéro
    /// de la dernière version sur le dépôt `*-Linux-Releases`.
    Flatpak,
    /// APK Android installé à la main, ou plateforme non publiée : rien à vérifier.
    Manual,
}

impl UpdateChannel {
    pub const fn as_str(self) -> &'static str {
        match self {
            UpdateChannel::GithubRelease => "github",
            UpdateChannel::Flatpak => "flatpak",
            UpdateChannel::Manual => "manual",
        }
    }
}

pub const fn update_channel(os: Os) -> UpdateChannel {
    match os {
        Os::Windows => UpdateChannel::GithubRelease,
        Os::Linux => UpdateChannel::Flatpak,
        Os::Android | Os::MacOs | Os::Other => UpdateChannel::Manual,
    }
}

/// Valeur par défaut du réglage « vérifier les nouvelles versions » : activé sous
/// Windows (comportement d'avant le portage), désactivé sous Linux (opt-in : le
/// Flatpak se met à jour par `flatpak update`, la vérification est un plus).
pub const fn update_check_default(os: Os) -> bool {
    !matches!(update_channel(os), UpdateChannel::Flatpak)
}

/// Un chemin XDG ne compte que s'il est absolu (spécification XDG Base Directory).
fn absolute(value: Option<OsString>) -> Option<PathBuf> {
    let path = PathBuf::from(value?);
    path.is_absolute().then_some(path)
}

/// Dossier de configuration de l'utilisateur sous Linux.
///
/// Dans le bac à sable Flatpak, `XDG_CONFIG_HOME` pointe vers
/// `~/.var/app/<id>/config`, propre à l'app : pour partager le réglage avec les
/// autres apps, on vise le dossier de l'hôte (`HOST_XDG_CONFIG_HOME`, sinon
/// `~/.config`), rendu accessible par `--filesystem=xdg-config/Mr-Aurevo-X:create`.
pub fn linux_config_home(env: impl Fn(&str) -> Option<OsString>) -> Option<PathBuf> {
    let home = || absolute(env("HOME")).map(|home| home.join(".config"));
    if env("FLATPAK_ID").is_some_and(|id| !id.is_empty()) {
        return absolute(env("HOST_XDG_CONFIG_HOME")).or_else(home);
    }
    absolute(env("XDG_CONFIG_HOME")).or_else(home)
}

/// Dossier `Mr-Aurevo-X` du réglage partagé, ou `None` s'il n'y en a pas
/// (Android : l'app garde alors le réglage dans son dossier privé).
pub fn suite_dir_for(os: Os, env: impl Fn(&str) -> Option<OsString>) -> Option<PathBuf> {
    let base = match os {
        Os::Windows => absolute(env("LOCALAPPDATA")),
        Os::Linux => linux_config_home(env),
        Os::Android | Os::MacOs | Os::Other => None,
    }?;
    Some(base.join(SUITE_DIR))
}

/// Chemin du réglage partagé sur cette machine ; `fallback` sert quand la
/// plateforme n'a pas de dossier commun (Android).
pub fn suite_settings_path(fallback: Option<&Path>) -> Option<PathBuf> {
    suite_dir_for(CURRENT_OS, |key| std::env::var_os(key))
        .map(|dir| dir.join(SUITE_FILE))
        .or_else(|| fallback.map(Path::to_path_buf))
}

/// Contenu du réglage partagé. `Some(vide)` si le fichier n'existe pas encore,
/// `None` s'il existe mais ne se lit pas : il ne faut alors rien y écrire.
pub fn read_suite_settings(path: &Path) -> Option<serde_json::Map<String, serde_json::Value>> {
    if !path.is_file() {
        return Some(serde_json::Map::new());
    }
    let raw = std::fs::read_to_string(path).ok()?;
    match serde_json::from_str::<serde_json::Value>(raw.trim_start_matches('\u{feff}')).ok()? {
        serde_json::Value::Object(map) => Some(map),
        _ => None,
    }
}

/// Écrit une clé du réglage partagé sans toucher aux autres (fichier temporaire
/// puis renommage, pour ne jamais laisser un fichier à moitié écrit).
pub fn write_suite_setting(path: &Path, key: &str, value: serde_json::Value) -> Result<(), String> {
    let mut map = read_suite_settings(path)
        .ok_or_else(|| "user-settings.json illisible, non modifié".to_string())?;
    map.insert(key.to_string(), value);
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|_| "Dossier local inaccessible".to_string())?;
    }
    let raw = serde_json::to_string_pretty(&serde_json::Value::Object(map))
        .map_err(|_| "Écriture impossible".to_string())?;
    let tmp = path.with_extension(format!("json.{}.tmp", std::process::id()));
    std::fs::write(&tmp, format!("{raw}\n")).map_err(|_| "Écriture impossible".to_string())?;
    std::fs::rename(&tmp, path).map_err(|_| {
        let _ = std::fs::remove_file(&tmp);
        "Écriture impossible".to_string()
    })
}

/// Le réglage « vérifier les nouvelles versions » ; absent ou illisible, il vaut
/// [`update_check_default`] de la plateforme.
pub fn check_updates_enabled_for(os: Os, path: Option<&Path>) -> bool {
    let default = update_check_default(os);
    path.and_then(read_suite_settings)
        .and_then(|map| map.get(CHECK_UPDATES_KEY).cloned())
        .map(|value| value.as_bool().unwrap_or(default))
        .unwrap_or(default)
}

pub fn check_updates_enabled(path: Option<&Path>) -> bool {
    check_updates_enabled_for(CURRENT_OS, path)
}

/// Dossier des caches (flux, traductions, cours…) pour la plateforme donnée.
/// Sous Linux : `$XDG_CACHE_HOME/<identifiant>` (`app_cache_dir` de Tauri) ;
/// ailleurs : le dossier de données, comme avant le portage.
pub fn cache_root_for(os: Os, data_dir: PathBuf, cache_dir: Option<PathBuf>) -> PathBuf {
    match (os, cache_dir) {
        (Os::Linux, Some(cache)) => cache,
        _ => data_dir,
    }
}

pub fn cache_root(data_dir: PathBuf, cache_dir: Option<PathBuf>) -> PathBuf {
    cache_root_for(CURRENT_OS, data_dir, cache_dir)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn env_of(pairs: &[(&str, &str)]) -> impl Fn(&str) -> Option<OsString> {
        let map: HashMap<String, OsString> = pairs
            .iter()
            .map(|(key, value)| (key.to_string(), OsString::from(value)))
            .collect();
        move |key| map.get(key).cloned()
    }

    #[test]
    fn current_os_matches_the_target() {
        #[cfg(target_os = "linux")]
        assert_eq!(CURRENT_OS, Os::Linux);
        #[cfg(target_os = "windows")]
        assert_eq!(CURRENT_OS, Os::Windows);
        #[cfg(target_os = "android")]
        assert_eq!(CURRENT_OS, Os::Android);
    }

    #[test]
    fn update_channel_per_platform() {
        assert_eq!(update_channel(Os::Windows), UpdateChannel::GithubRelease);
        assert_eq!(update_channel(Os::Linux), UpdateChannel::Flatpak);
        assert_eq!(update_channel(Os::Android), UpdateChannel::Manual);
        assert_eq!(update_channel(Os::MacOs), UpdateChannel::Manual);
        assert_eq!(UpdateChannel::Flatpak.as_str(), "flatpak");
        assert!(update_check_default(Os::Windows));
        assert!(!update_check_default(Os::Linux), "opt-in sous Linux");
        assert!(update_check_default(Os::Android));
    }

    #[test]
    fn windows_keeps_localappdata() {
        let env = env_of(&[("LOCALAPPDATA", "C:\\Users\\a\\AppData\\Local"), ("XDG_CONFIG_HOME", "/x")]);
        let dir = suite_dir_for(Os::Windows, env);
        #[cfg(windows)]
        assert_eq!(dir, Some(PathBuf::from("C:\\Users\\a\\AppData\\Local\\Mr-Aurevo-X")));
        // Hors Windows, « C:\… » n'est pas un chemin absolu : refusé.
        #[cfg(not(windows))]
        assert_eq!(dir, None);
        assert_eq!(suite_dir_for(Os::Windows, env_of(&[])), None);
    }

    #[test]
    fn linux_uses_xdg_config_home_then_home() {
        let dir = suite_dir_for(Os::Linux, env_of(&[("XDG_CONFIG_HOME", "/home/a/.cfg"), ("HOME", "/home/a")]));
        assert_eq!(dir, Some(PathBuf::from("/home/a/.cfg/Mr-Aurevo-X")));
        let dir = suite_dir_for(Os::Linux, env_of(&[("HOME", "/home/a")]));
        assert_eq!(dir, Some(PathBuf::from("/home/a/.config/Mr-Aurevo-X")));
        // Une valeur relative est ignorée (spécification XDG).
        let dir = suite_dir_for(Os::Linux, env_of(&[("XDG_CONFIG_HOME", "rel/cfg"), ("HOME", "/home/a")]));
        assert_eq!(dir, Some(PathBuf::from("/home/a/.config/Mr-Aurevo-X")));
        assert_eq!(suite_dir_for(Os::Linux, env_of(&[])), None);
        // LOCALAPPDATA n'a aucun effet sous Linux.
        let dir = suite_dir_for(Os::Linux, env_of(&[("LOCALAPPDATA", "/tmp/x"), ("HOME", "/home/a")]));
        assert_eq!(dir, Some(PathBuf::from("/home/a/.config/Mr-Aurevo-X")));
    }

    #[test]
    fn flatpak_targets_the_host_config_not_the_sandbox() {
        let sandbox = [
            ("FLATPAK_ID", "org.mraurevox.CryptoView"),
            ("XDG_CONFIG_HOME", "/home/a/.var/app/org.mraurevox.CryptoView/config"),
            ("HOME", "/home/a"),
        ];
        assert_eq!(suite_dir_for(Os::Linux, env_of(&sandbox)), Some(PathBuf::from("/home/a/.config/Mr-Aurevo-X")));
        let mut with_host = sandbox.to_vec();
        with_host.push(("HOST_XDG_CONFIG_HOME", "/home/a/.cfg"));
        assert_eq!(suite_dir_for(Os::Linux, env_of(&with_host)), Some(PathBuf::from("/home/a/.cfg/Mr-Aurevo-X")));
    }

    #[test]
    fn android_has_no_shared_dir_and_uses_the_fallback() {
        assert_eq!(suite_dir_for(Os::Android, env_of(&[("HOME", "/data"), ("LOCALAPPDATA", "/x")])), None);
    }

    #[test]
    fn cache_root_moves_to_xdg_cache_on_linux_only() {
        let data = PathBuf::from("/d/be.app");
        let cache = PathBuf::from("/c/be.app");
        assert_eq!(cache_root_for(Os::Linux, data.clone(), Some(cache.clone())), cache);
        assert_eq!(cache_root_for(Os::Linux, data.clone(), None), data);
        assert_eq!(cache_root_for(Os::Windows, data.clone(), Some(cache.clone())), data);
        assert_eq!(cache_root_for(Os::Android, data.clone(), Some(cache)), data);
    }

    fn scratch(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("viewkit-platform-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        dir
    }

    #[test]
    fn shared_setting_round_trip_keeps_other_keys() {
        let dir = scratch("roundtrip");
        let path = dir.join(SUITE_DIR).join(SUITE_FILE);
        assert!(check_updates_enabled_for(Os::Windows, Some(&path)));
        assert!(check_updates_enabled_for(Os::Windows, None));
        assert!(!check_updates_enabled_for(Os::Linux, Some(&path)));
        assert!(!check_updates_enabled_for(Os::Linux, None));
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        std::fs::write(&path, "\u{feff}{\"language\":\"en\"}").unwrap();
        write_suite_setting(&path, CHECK_UPDATES_KEY, serde_json::Value::Bool(false)).unwrap();
        assert!(!check_updates_enabled_for(Os::Windows, Some(&path)));
        write_suite_setting(&path, CHECK_UPDATES_KEY, serde_json::Value::Bool(true)).unwrap();
        assert!(check_updates_enabled_for(Os::Linux, Some(&path)));
        let map = read_suite_settings(&path).unwrap();
        assert_eq!(map.get("language"), Some(&serde_json::Value::String("en".into())));
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn unreadable_shared_setting_is_never_overwritten() {
        let dir = scratch("broken");
        let path = dir.join(SUITE_FILE);
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(&path, "[1,2").unwrap();
        assert!(write_suite_setting(&path, CHECK_UPDATES_KEY, serde_json::Value::Bool(false)).is_err());
        assert_eq!(std::fs::read_to_string(&path).unwrap(), "[1,2");
        assert!(check_updates_enabled_for(Os::Windows, Some(&path)));
        assert!(!check_updates_enabled_for(Os::Linux, Some(&path)));
        let _ = std::fs::remove_dir_all(&dir);
    }
}
