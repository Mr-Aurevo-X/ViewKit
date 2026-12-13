#!/usr/bin/env bash
# Copyright (C) 2026 Mr-Aurevo-X
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Construit le Flatpak LOCAL d'une app ViewKit (aucune publication) :
#   packaging/build-flatpak.sh cryptoview|gamingview|pluriview [--install]
# Sortie : dist/flatpak/<app-id>-<version>.flatpak (+ dépôt local dist/flatpak/repo).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="${1:-}"
INSTALL="${2:-}"
case "${APP}" in
  cryptoview) APP_ID="org.mraurevox.CryptoView" ;;
  gamingview) APP_ID="org.mraurevox.GamingView" ;;
  pluriview) APP_ID="org.mraurevox.PluriView" ;;
  *) echo "usage : $0 cryptoview|gamingview|pluriview [--install]" >&2; exit 2 ;;
esac

MANIFEST="${ROOT}/apps/${APP}/packaging/flatpak/${APP_ID}.yml"
VERSION="$(sed -n 's/^version = "\(.*\)"/\1/p' "${ROOT}/apps/${APP}/src-tauri/Cargo.toml" | head -1)"
OUT="${ROOT}/dist/flatpak"
BUILD_DIR="${OUT}/build-${APP}"
REPO="${OUT}/repo"
BUNDLE="${OUT}/${APP_ID}-${VERSION}.flatpak"
STATE="${OUT}/.flatpak-builder"

for tool in flatpak flatpak-builder; do
  command -v "${tool}" >/dev/null 2>&1 || { echo "ERREUR : ${tool} introuvable (Arch/CachyOS : sudo pacman -S --needed flatpak flatpak-builder)." >&2; exit 1; }
done

command -v desktop-file-validate >/dev/null 2>&1 && desktop-file-validate "${ROOT}/apps/${APP}/packaging/flatpak/${APP_ID}.desktop"
command -v appstreamcli >/dev/null 2>&1 && appstreamcli validate --no-net "${ROOT}/apps/${APP}/packaging/flatpak/${APP_ID}.metainfo.xml"

# Runtime, SDK et extensions (dépendances de build, depuis Flathub, en mode utilisateur).
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user --noninteractive flathub \
  org.gnome.Platform//51 org.gnome.Sdk//51 \
  org.freedesktop.Sdk.Extension.rust-stable//26.08 \
  org.freedesktop.Sdk.Extension.node22//26.08

mkdir -p "${OUT}"
flatpak-builder --user --force-clean --disable-rofiles-fuse --state-dir="${STATE}" \
  --repo="${REPO}" "${BUILD_DIR}" "${MANIFEST}"
flatpak build-bundle "${REPO}" "${BUNDLE}" "${APP_ID}" \
  --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo
echo "OK → ${BUNDLE}"

if [[ "${INSTALL}" == "--install" ]]; then
  if ! flatpak install --user --noninteractive --reinstall "${BUNDLE}"; then
    # --reinstall échoue si le dépôt d'origine du bundle précédent a disparu :
    # on désinstalle (les données de l'utilisateur sont conservées) puis on installe.
    flatpak uninstall --user --noninteractive "${APP_ID}" || true
    flatpak install --user --noninteractive "${BUNDLE}"
  fi
  echo "Installé : flatpak run ${APP_ID}"
fi
