#!/usr/bin/env bash
# Copyright (C) 2026 Mr-Aurevo-X
# SPDX-License-Identifier: GPL-3.0-or-later
# Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
# Équivalent Linux de LANCER.bat : lance l'app en mode développement (tauri dev).
# Pour un usage quotidien, préférer le Flatpak (packaging/build-flatpak.sh).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
if ! command -v npm >/dev/null 2>&1; then
  echo "Installe Node.js 22 (Arch/CachyOS : sudo pacman -S nodejs npm), puis relance ce fichier."
  exit 1
fi
if [[ ! -d node_modules && ! -d ../../node_modules ]]; then
  (cd ../.. && npm install)
fi
exec npm run desktop
