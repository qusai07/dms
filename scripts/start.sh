#!/bin/bash

# DMS Quick Start Script
# Usage: ./scripts/start.sh [dev|prod|down|logs|status]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_header() {
    echo -e "${BLUE}=====================================${NC}"
    echo -e "${BLUE}  DMS - Document Management System${NC}"
    echo -e "${BLUE}=====================================${NC}"
}

print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

check_dependencies() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
}

start_dev() {
    print_header
    echo ""
    print_status "Starting development environment..."

    # Check if .env exists
    if [ ! -f .env ]; then
        print_warning ".env file not found. Creating from .env.example..."
        cp .env.example .env
    fi

    # Start services
    docker compose up -d

    echo ""
    print_status "Services started successfully!"
    echo ""
    echo "Access the application at:"
    echo "  - Frontend:  http://localhost"
    echo "  - API:       http://localhost:5000"
    echo "  - API Docs:  http://localhost:5000/swagger"
    echo "  - Hangfire:  http://localhost:5000/hangfire"
    echo "  - MinIO:     http://localhost:9001"
    echo ""
    echo "Default login credentials:"
    echo "  - Email:     admin@dms.local"
    echo "  - Password:  Admin123!"
}

start_prod() {
    print_header
    echo ""
    print_status "Starting production environment..."

    if [ ! -f .env ]; then
        print_error ".env file not found. Please create it from .env.example"
        exit 1
    fi

    # Build and start with production config
    docker compose -f docker-compose.yml build
    docker compose -f docker-compose.yml up -d

    print_status "Production services started!"
}

stop_services() {
    print_header
    echo ""
    print_status "Stopping all services..."
    docker compose down
    print_status "All services stopped."
}

show_logs() {
    SERVICE=${2:-}
    if [ -n "$SERVICE" ]; then
        docker compose logs -f "$SERVICE"
    else
        docker compose logs -f
    fi
}

show_status() {
    print_header
    echo ""
    docker compose ps
    echo ""

    # Health checks
    echo "Health Status:"
    echo "--------------"

    # API health
    if curl -s http://localhost:5000/health > /dev/null 2>&1; then
        print_status "API is healthy"
    else
        print_error "API is not responding"
    fi

    # Frontend health
    if curl -s http://localhost > /dev/null 2>&1; then
        print_status "Frontend is healthy"
    else
        print_error "Frontend is not responding"
    fi

    # PostgreSQL health
    if docker exec dms-postgres pg_isready -U dms_user > /dev/null 2>&1; then
        print_status "PostgreSQL is healthy"
    else
        print_error "PostgreSQL is not responding"
    fi

    # MinIO health
    if curl -s http://localhost:9000/minio/health/live > /dev/null 2>&1; then
        print_status "MinIO is healthy"
    else
        print_error "MinIO is not responding"
    fi
}

rebuild_service() {
    SERVICE=${2:-}
    if [ -z "$SERVICE" ]; then
        print_error "Please specify a service to rebuild: api, frontend, postgres, minio"
        exit 1
    fi

    print_status "Rebuilding $SERVICE..."
    docker compose build "$SERVICE" --no-cache
    docker compose up -d "$SERVICE"
    print_status "$SERVICE rebuilt and restarted!"
}

# Main command handler
check_dependencies

case "${1:-dev}" in
    dev)
        start_dev
        ;;
    prod)
        start_prod
        ;;
    down|stop)
        stop_services
        ;;
    logs)
        show_logs "$@"
        ;;
    status)
        show_status
        ;;
    rebuild)
        rebuild_service "$@"
        ;;
    *)
        echo "Usage: $0 {dev|prod|down|logs|status|rebuild}"
        echo ""
        echo "Commands:"
        echo "  dev      - Start development environment"
        echo "  prod     - Start production environment"
        echo "  down     - Stop all services"
        echo "  logs     - Show logs (optionally specify service: logs api)"
        echo "  status   - Show service status and health"
        echo "  rebuild  - Rebuild a specific service (rebuild api)"
        exit 1
        ;;
esac
