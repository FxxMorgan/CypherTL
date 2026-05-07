#!/bin/bash
# Script para gestionar el despliegue de CypherTL con Docker

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$SCRIPT_DIR"

# Colors para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones
print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Verificar que docker-compose existe
check_docker() {
    if ! command -v docker-compose &> /dev/null; then
        print_error "docker-compose no está instalado"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker no está instalado"
        exit 1
    fi
    
    print_success "Docker y Docker Compose detectados"
}

# Mostrar opciones
show_menu() {
    echo ""
    echo -e "${BLUE}Elige una opción:${NC}"
    echo "1) Iniciar servicios (despliegue completo)"
    echo "2) Reconstruir e iniciar servicios"
    echo "3) Ver estado de servicios"
    echo "4) Ver logs en tiempo real"
    echo "5) Detener servicios"
    echo "6) Reiniciar un servicio específico"
    echo "7) Limpiar todo (eliminar contenedores y volúmenes)"
    echo "8) Hacer backup de base de datos"
    echo "9) Verificar conectividad"
    echo "0) Salir"
    echo ""
}

start_services() {
    print_header "Iniciando servicios..."
    
    cd "$PROJECT_ROOT"
    
    docker-compose up -d
    
    echo ""
    print_success "Servicios iniciados"
    
    echo ""
    echo -e "${GREEN}Esperando a que los servicios estén listos...${NC}"
    sleep 5
    
    echo ""
    print_header "Estado de Servicios"
    docker-compose ps
    
    echo ""
    echo -e "${GREEN}La aplicación estará disponible en:${NC}"
    echo -e "  Frontend:  ${BLUE}http://localhost${NC}"
    echo -e "  API:       ${BLUE}http://localhost:3001/v1${NC}"
    echo -e "  Database:  ${BLUE}localhost:3306${NC}"
}

rebuild_and_start() {
    print_header "Reconstruyendo e iniciando servicios..."
    
    cd "$PROJECT_ROOT"
    
    docker-compose up -d --build
    
    echo ""
    print_success "Servicios reconstruidos e iniciados"
    
    sleep 5
    
    echo ""
    print_header "Estado de Servicios"
    docker-compose ps
}

show_status() {
    print_header "Estado de Servicios"
    docker-compose ps
    echo ""
}

show_logs() {
    print_header "Logs en Tiempo Real (Ctrl+C para salir)"
    echo ""
    
    docker-compose logs -f
}

stop_services() {
    print_header "Deteniendo servicios..."
    
    docker-compose stop
    
    echo ""
    print_success "Servicios detenidos"
    echo ""
    print_header "Estado de Servicios"
    docker-compose ps
}

restart_service() {
    echo ""
    echo "Servicios disponibles:"
    echo "1) mariadb"
    echo "2) redis"
    echo "3) backend"
    echo "4) frontend"
    echo ""
    read -p "Selecciona un servicio (1-4): " service_choice
    
    case $service_choice in
        1) SERVICE="mariadb" ;;
        2) SERVICE="redis" ;;
        3) SERVICE="backend" ;;
        4) SERVICE="frontend" ;;
        *) print_error "Opción inválida"; return ;;
    esac
    
    print_header "Reiniciando $SERVICE..."
    docker-compose restart $SERVICE
    print_success "Servicio $SERVICE reiniciado"
    sleep 3
    docker-compose logs --tail=20 $SERVICE
}

cleanup_all() {
    print_warning "Esto eliminará todos los contenedores y volúmenes de datos"
    read -p "¿Estás seguro? (yes/no): " confirm
    
    if [ "$confirm" != "yes" ]; then
        print_warning "Cancelado"
        return
    fi
    
    print_header "Limpiando todo..."
    
    docker-compose down -v
    docker rmi cypher_backend cypher_frontend 2>/dev/null || true
    
    print_success "Limpieza completada"
}

backup_database() {
    print_header "Haciendo backup de la base de datos..."
    
    BACKUP_FILE="backup_cypher_$(date +%Y%m%d_%H%M%S).sql"
    
    docker-compose exec -T mariadb mysqldump -u cypher_user -pchange_me cypher_db > "$PROJECT_ROOT/$BACKUP_FILE"
    
    if [ $? -eq 0 ]; then
        print_success "Backup completado: $BACKUP_FILE"
        ls -lh "$PROJECT_ROOT/$BACKUP_FILE"
    else
        print_error "Error en el backup"
    fi
}

check_connectivity() {
    print_header "Verificando Conectividad"
    
    echo ""
    echo "Verificando Frontend..."
    if curl -s http://localhost/health > /dev/null; then
        print_success "Frontend accesible"
    else
        print_error "No se puede acceder al frontend"
    fi
    
    echo ""
    echo "Verificando API..."
    if curl -s http://localhost:3001/v1/mangas > /dev/null; then
        print_success "API accesible"
    else
        print_error "No se puede acceder a la API"
    fi
    
    echo ""
    echo "Verificando Base de Datos..."
    if docker-compose exec -T mariadb mysqldump -u cypher_user -pchange_me cypher_db > /dev/null 2>&1; then
        print_success "Base de datos accesible"
    else
        print_error "No se puede acceder a la base de datos"
    fi
    
    echo ""
}

# Main loop
main() {
    check_docker
    
    while true; do
        show_menu
        read -p "Opción: " choice
        
        case $choice in
            1) start_services ;;
            2) rebuild_and_start ;;
            3) show_status ;;
            4) show_logs ;;
            5) stop_services ;;
            6) restart_service ;;
            7) cleanup_all ;;
            8) backup_database ;;
            9) check_connectivity ;;
            0) print_success "Saliendo..."; exit 0 ;;
            *) print_error "Opción inválida" ;;
        esac
        
        read -p "Presiona Enter para continuar..." dummy
    done
}

# Ejecutar main
main
