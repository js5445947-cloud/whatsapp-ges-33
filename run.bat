@echo off
setlocal enabledelayedexpansion

echo.
echo ============================================================
echo   WhatsApp Gestor - BIMCAT Consultants
echo ============================================================
echo.

REM Verificar que Node esté instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js no está instalado.
    echo Descárgalo de https://nodejs.org
    pause > nul
    exit /b 1
)

REM Verificar que Chrome o Edge existan
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    echo Chrome encontrado OK
) else if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    echo Chrome encontrado OK
) else if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" (
    echo Edge encontrado OK
) else (
    echo ERROR: No se encontró Chrome ni Edge.
    echo Instala Google Chrome y vuelve a intentarlo.
    pause > nul
    exit /b 1
)

echo.
echo Iniciando servicios...
echo.

REM Backend (whatsapp-web.js)
start "WA Gestor - Backend" cmd /k "cd /d %CD% && node backend\whatsapp-web.js"
timeout /t 3 /nobreak

REM Frontend (server.js sirve el HTML)
start "WA Gestor - Frontend" cmd /k "cd /d %CD% && node server.js"
timeout /t 3 /nobreak

REM Abrir navegador
start "" "http://localhost:8080"

echo.
echo WhatsApp Gestor iniciado.
echo Cierra las ventanas CMD para detener el sistema.
echo.
endlocal