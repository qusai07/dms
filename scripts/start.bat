@echo off
REM DMS Quick Start Script for Windows
REM Usage: scripts\start.bat [dev|prod|down|logs|status]

setlocal enabledelayedexpansion

REM Get project root
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%.."

REM Colors not available in cmd, but we can use echo messages

echo =====================================
echo   DMS - Document Management System
echo =====================================
echo.

REM Check if docker is available
where docker >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not installed. Please install Docker Desktop first.
    exit /b 1
)

REM Default to dev if no argument
if "%1"=="" goto :dev
if "%1"=="dev" goto :dev
if "%1"=="prod" goto :prod
if "%1"=="down" goto :down
if "%1"=="stop" goto :down
if "%1"=="logs" goto :logs
if "%1"=="status" goto :status
goto :usage

:dev
echo [*] Starting development environment...
echo.

REM Check if .env exists
if not exist .env (
    echo [!] .env file not found. Creating from .env.example...
    copy .env.example .env
)

REM Start services
docker compose up -d

echo.
echo [OK] Services started successfully!
echo.
echo Access the application at:
echo   - Frontend:  http://localhost
echo   - API:       http://localhost:5000
echo   - API Docs:  http://localhost:5000/swagger
echo   - Hangfire:  http://localhost:5000/hangfire
echo   - MinIO:     http://localhost:9001
echo.
echo Default login credentials:
echo   - Email:     admin@dms.local
echo   - Password:  Admin123!
goto :end

:prod
echo [*] Starting production environment...
echo.

if not exist .env (
    echo [ERROR] .env file not found. Please create it from .env.example
    exit /b 1
)

docker compose -f docker-compose.yml build
docker compose -f docker-compose.yml up -d

echo [OK] Production services started!
goto :end

:down
echo [*] Stopping all services...
docker compose down
echo [OK] All services stopped.
goto :end

:logs
echo [*] Showing logs (Press Ctrl+C to exit)...
if "%2"=="" (
    docker compose logs -f
) else (
    docker compose logs -f %2
)
goto :end

:status
echo.
docker compose ps
echo.
echo Health Status:
echo --------------

REM Check API
curl -s http://localhost:5000/health >nul 2>&1
if %errorlevel%==0 (
    echo [OK] API is healthy
) else (
    echo [ERROR] API is not responding
)

REM Check Frontend
curl -s http://localhost >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Frontend is healthy
) else (
    echo [ERROR] Frontend is not responding
)

goto :end

:usage
echo Usage: %0 {dev^|prod^|down^|logs^|status}
echo.
echo Commands:
echo   dev      - Start development environment
echo   prod     - Start production environment
echo   down     - Stop all services
echo   logs     - Show logs (optionally specify service: logs api)
echo   status   - Show service status and health
exit /b 1

:end
endlocal
