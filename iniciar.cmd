@echo off
rem Abre o ESCOPO em http://localhost:5180
rem A porta precisa ser sempre a mesma: o navegador guarda os dados por endereco.
cd /d "%~dp0"
start "" "http://localhost:5180/#/inicio"
python -m http.server 5180 --bind 127.0.0.1
