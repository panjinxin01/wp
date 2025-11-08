#!/bin/bash

# Database Helper Script
# Common database operations

set -e

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-3306}
DB_USERNAME=${DB_USERNAME:-root}
DB_DATABASE=${DB_DATABASE:-file_storage}

show_menu() {
    echo ""
    echo "================================"
    echo "   Database Helper Menu"
    echo "================================"
    echo "1) Show database status"
    echo "2) List all tables"
    echo "3) Show table counts"
    echo "4) Backup database"
    echo "5) Restore database"
    echo "6) Run migrations"
    echo "7) Revert last migration"
    echo "8) Seed database"
    echo "9) Reset database (⚠ DANGER)"
    echo "0) Exit"
    echo "================================"
}

get_password() {
    if [ -z "$DB_PASSWORD" ]; then
        echo "Enter MySQL password for user '$DB_USERNAME':"
        read -s DB_PASSWORD
    fi
}

show_status() {
    echo -e "${GREEN}Database Status${NC}"
    mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "
        SELECT 
            TABLE_SCHEMA as 'Database',
            COUNT(*) as 'Tables',
            ROUND(SUM(DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024, 2) as 'Size (MB)'
        FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = '$DB_DATABASE'
        GROUP BY TABLE_SCHEMA;
    "
}

list_tables() {
    echo -e "${GREEN}Tables in $DB_DATABASE${NC}"
    mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" "$DB_DATABASE" -e "SHOW TABLES;"
}

show_counts() {
    echo -e "${GREEN}Record Counts${NC}"
    mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" "$DB_DATABASE" -e "
        SELECT 'users' as 'Table', COUNT(*) as 'Count' FROM users
        UNION ALL
        SELECT 'folders', COUNT(*) FROM folders
        UNION ALL
        SELECT 'files', COUNT(*) FROM files
        UNION ALL
        SELECT 'upload_sessions', COUNT(*) FROM upload_sessions
        UNION ALL
        SELECT 'file_chunks', COUNT(*) FROM file_chunks;
    "
}

backup_database() {
    BACKUP_FILE="backup_${DB_DATABASE}_$(date +%Y%m%d_%H%M%S).sql"
    echo -e "${YELLOW}Creating backup: $BACKUP_FILE${NC}"
    
    mysqldump -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" \
        --single-transaction \
        --routines \
        --triggers \
        "$DB_DATABASE" > "$BACKUP_FILE"
    
    echo -e "${GREEN}✓ Backup created successfully${NC}"
    echo "File: $BACKUP_FILE"
}

restore_database() {
    echo "Available backup files:"
    ls -lh backup_*.sql 2>/dev/null || echo "No backup files found"
    echo ""
    read -p "Enter backup file name: " BACKUP_FILE
    
    if [ ! -f "$BACKUP_FILE" ]; then
        echo -e "${RED}✗ File not found${NC}"
        return
    fi
    
    echo -e "${YELLOW}⚠ This will overwrite the current database${NC}"
    read -p "Are you sure? [y/N]: " confirm
    
    if [ "$confirm" = "y" ] || [ "$confirm" = "Y" ]; then
        echo "Restoring from $BACKUP_FILE..."
        mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" "$DB_DATABASE" < "$BACKUP_FILE"
        echo -e "${GREEN}✓ Database restored successfully${NC}"
    else
        echo "Cancelled"
    fi
}

run_migrations() {
    echo -e "${GREEN}Running migrations...${NC}"
    npm run migration:run
}

revert_migration() {
    echo -e "${YELLOW}Reverting last migration...${NC}"
    npm run migration:revert
}

seed_database() {
    echo -e "${GREEN}Seeding database...${NC}"
    npm run seed
}

reset_database() {
    echo -e "${RED}⚠ WARNING: This will delete ALL data!${NC}"
    read -p "Type 'YES' to confirm: " confirm
    
    if [ "$confirm" = "YES" ]; then
        echo "Dropping database..."
        mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "DROP DATABASE IF EXISTS \`$DB_DATABASE\`"
        
        echo "Creating database..."
        mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "CREATE DATABASE \`$DB_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        
        echo "Running migrations..."
        npm run migration:run
        
        read -p "Seed database? [y/N]: " seed
        if [ "$seed" = "y" ] || [ "$seed" = "Y" ]; then
            npm run seed
        fi
        
        echo -e "${GREEN}✓ Database reset complete${NC}"
    else
        echo "Cancelled"
    fi
}

# Main loop
get_password

while true; do
    show_menu
    read -p "Choose option: " choice
    
    case $choice in
        1) show_status ;;
        2) list_tables ;;
        3) show_counts ;;
        4) backup_database ;;
        5) restore_database ;;
        6) run_migrations ;;
        7) revert_migration ;;
        8) seed_database ;;
        9) reset_database ;;
        0) echo "Goodbye!"; exit 0 ;;
        *) echo -e "${RED}Invalid option${NC}" ;;
    esac
    
    echo ""
    read -p "Press Enter to continue..."
done
