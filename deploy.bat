@echo off
REM Script para gestionar el despliegue de CypherTL con Docker en Windows

setlocal enabledelayedexpansion

echo.
echo ========================================
echo    CypherTL Docker Deployment Manager
echo ========================================
echo.

REM Verificar que docker-compose existe
where docker-compose >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: docker-compose no esta instalado
    pause
    exit /b 1
)

where docker >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Docker no esta instalado
    pause
    exit /b 1
)

echo [OK] Docker y Docker Compose detectados
echo.

:menu
cls
echo ========================================
echo    Menu Principal
echo ========================================
echo.
echo 1 - Iniciar servicios (despliegue completo)
echo 2 - Reconstruir e iniciar servicios
echo 3 - Ver estado de servicios
echo 4 - Ver logs en tiempo real
echo 5 - Detener servicios
echo 6 - Reiniciar un servicio especifico
echo 7 - Limpiar todo (eliminar contenedores y volumenes)
echo 8 - Hacer backup de base de datos
echo 9 - Verificar conectividad
echo 0 - Salir
echo.

set /p choice="Elige una opcion (0-9): "

if "%choice%"=="1" goto start_services
if "%choice%"=="2" goto rebuild_services
if "%choice%"=="3" goto show_status
if "%choice%"=="4" goto show_logs
if "%choice%"=="5" goto stop_services
if "%choice%"=="6" goto restart_service
if "%choice%"=="7" goto cleanup
if "%choice%"=="8" goto backup
if "%choice%"=="9" goto check_connectivity
if "%choice%"=="0" goto end

echo Opcion invalida
timeout /t 2 >nul
goto menu

:start_services
cls
echo ========================================
echo    Iniciando servicios...
echo ========================================
echo.

docker-compose up -d

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Error al iniciar servicios
    pause
    goto menu
)

echo.
echo [OK] Servicios iniciados
echo.
echo Esperando a que los servicios esten listos...
timeout /t 5 >nul

echo.
echo ========================================
echo    Estado de Servicios
echo ========================================
docker-compose ps

echo.
echo La aplicacion estara disponible en:
echo.
echo   Frontend:  http://localhost
echo   API:       http://localhost:3001/v1
echo   Database:  localhost:3306
echo.

pause
goto menu

:rebuild_services
cls
echo ========================================
echo    Reconstruyendo e iniciando servicios...
echo ========================================
echo.

docker-compose up -d --build

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Error al reconstruir servicios
    pause
    goto menu
)

echo.
echo [OK] Servicios reconstruidos e iniciados
timeout /t 5 >nul

echo.
echo ========================================
echo    Estado de Servicios
echo ========================================
docker-compose ps

pause
goto menu

:show_status
cls
echo ========================================
echo    Estado de Servicios
echo ========================================
echo.
docker-compose ps
echo.
pause
goto menu

:show_logs
cls
echo ========================================
echo    Logs en Tiempo Real (Presiona Ctrl+C para salir)
echo ========================================
echo.
docker-compose logs -f
goto menu

:stop_services
cls
echo ========================================
echo    Deteniendo servicios...
echo ========================================
echo.

docker-compose stop

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Error al detener servicios
    pause
    goto menu
)

echo.
echo [OK] Servicios detenidos
echo.
echo ========================================
echo    Estado de Servicios
echo ========================================
docker-compose ps

pause
goto menu

:restart_service
cls
echo ========================================
echo    Reiniciar Servicio
echo ========================================
echo.
echo Servicios disponibles:
echo.
echo 1 - mariadb
echo 2 - redis
echo 3 - backend
echo 4 - frontend
echo.

set /p service_choice="Selecciona un servicio (1-4): "

if "%service_choice%"=="1" set SERVICE=mariadb
if "%service_choice%"=="2" set SERVICE=redis
if "%service_choice%"=="3" set SERVICE=backend
if "%service_choice%"=="4" set SERVICE=frontend

if not defined SERVICE (
    echo Opcion invalida
    pause
    goto menu
)

echo.
echo Reiniciando !SERVICE!...
docker-compose restart !SERVICE!

echo.
echo [OK] Servicio !SERVICE! reiniciado
echo.
echo Ultimos logs:
docker-compose logs --tail=20 !SERVICE!

pause
goto menu

:cleanup
cls
echo ========================================
echo    ADVERTENCIA: Limpieza Total
echo ========================================
echo.
echo Esto eliminara TODOS los contenedores y volumenes de datos
echo NO se podra recuperar los datos de la base de datos
echo.

set /p confirm="Estoy seguro, continuar? (escribir 'si' para confirmar): "

if /i not "%confirm%"=="si" (
    echo Cancelado
    pause
    goto menu
)

echo.
echo Limpiando todo...

docker-compose down -v

echo Eliminando imagenes...
docker rmi cypher_backend cypher_frontend >nul 2>&1

echo.
echo [OK] Limpieza completada
echo.

pause
goto menu

:backup
cls
echo ========================================
echo    Backup de Base de Datos
echo ========================================
echo.

for /f "tokens=2-4 delims=/ " %%a in ('date /t') do (set mydate=%%c%%a%%b)
for /f "tokens=1-2 delims=/:" %%a in ('time /t') do (set mytime=%%a%%b)

set BACKUP_FILE=backup_cypher_%mydate%_%mytime%.sql

echo Creando backup en: %BACKUP_FILE%
echo.

docker-compose exec -T mariadb mysqldump -u cypher_user -pchange_me cypher_db > "%BACKUP_FILE%"

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Error al crear backup
    pause
    goto menu
)

echo.
echo [OK] Backup completado exitosamente
echo.
dir %BACKUP_FILE%
echo.

pause
goto menu

:check_connectivity
cls
echo ========================================
echo    Verificando Conectividad
echo ========================================
echo.

echo Verificando Frontend...
curl -s http://localhost/health >nul
if %errorlevel% equ 0 (
    echo [OK] Frontend accesible
) else (
    echo [ERROR] No se puede acceder al frontend
)

echo.
echo Verificando API...
curl -s http://localhost:3001/v1/mangas >nul
if %errorlevel% equ 0 (
    echo [OK] API accesible
) else (
    echo [ERROR] No se puede acceder a la API
)

echo.
echo Verificando Base de Datos...
docker-compose exec -T mariadb mysqldump -u cypher_user -pchange_me cypher_db >nul 2>&1
if %errorlevel% equ 0 (
    echo [OK] Base de datos accesible
) else (
    echo [ERROR] No se puede acceder a la base de datos
)

echo.
pause
goto menu

:end
echo.
echo [OK] Saliendo...
exit /b 0
