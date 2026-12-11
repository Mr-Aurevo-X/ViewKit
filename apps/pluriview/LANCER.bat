@echo off
REM Copyright (C) 2026 Mr-Aurevo-X
REM SPDX-License-Identifier: GPL-3.0-or-later
REM Author: Mr-Aurevo-X | https://github.com/Mr-Aurevo-X
cd /d "%~dp0"
where npm >nul 2>&1 || (
  echo Installe Node.js 22, puis relance ce fichier.
  pause
  exit /b 1
)
if not exist node_modules call npm install
npm run desktop
