@echo off
echo ============================================
echo    ChessLens - Chess Analysis App
echo ============================================
echo.
echo Starting local server...
echo.
echo Open your browser to: http://localhost:8080
echo.
echo Press Ctrl+C to stop the server
echo ============================================
echo.

REM Try Python 3 first
python -m http.server 8080 2>nul
if %errorlevel% neq 0 (
    REM Try Python 2
    python -m SimpleHTTPServer 8080 2>nul
    if %errorlevel% neq 0 (
        echo.
        echo Python not found. Trying npx serve...
        echo.
        npx -y serve -l 8080
    )
)
