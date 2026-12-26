@echo off
title LPH EDITION - play
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0play.ps1" %*
if errorlevel 1 pause
