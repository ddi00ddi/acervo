@echo off
cd /d "%~dp0"
echo Iniciando o Acervo em http://localhost:5178 ...
start "" http://localhost:5178/
node servidor.js
pause
