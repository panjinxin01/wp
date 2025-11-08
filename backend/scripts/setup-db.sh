#!/bin/bash

# Database Setup Script
# This script creates the database and runs migrations

set -e

echo "🗄️  Database Setup Script"
echo "========================"
echo ""

# Load environment variables
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "✓ Loaded environment variables from .env"
else
    echo "⚠ No .env file found, using defaults"
fi

# Set defaults
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-3306}
DB_USERNAME=${DB_USERNAME:-root}
DB_DATABASE=${DB_DATABASE:-file_storage}

echo ""
echo "Database Configuration:"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  User: $DB_USERNAME"
echo "  Database: $DB_DATABASE"
echo ""

# Check if MySQL is accessible
echo "📡 Checking MySQL connection..."
if ! command -v mysql &> /dev/null; then
    echo "✗ MySQL client not found. Please install mysql-client."
    exit 1
fi

# Prompt for password
echo "Enter MySQL password for user '$DB_USERNAME':"
read -s DB_PASSWORD

# Test connection
if ! mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "SELECT 1" &> /dev/null; then
    echo "✗ Could not connect to MySQL. Please check your credentials."
    exit 1
fi

echo "✓ MySQL connection successful"
echo ""

# Check if database exists
echo "🔍 Checking if database exists..."
DB_EXISTS=$(mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "SHOW DATABASES LIKE '$DB_DATABASE'" | grep -c "$DB_DATABASE" || true)

if [ "$DB_EXISTS" -eq 1 ]; then
    echo "⚠ Database '$DB_DATABASE' already exists"
    echo ""
    echo "Options:"
    echo "  1) Use existing database (recommended)"
    echo "  2) Drop and recreate database (⚠ ALL DATA WILL BE LOST)"
    echo "  3) Cancel"
    echo ""
    read -p "Choose option [1-3]: " choice
    
    case $choice in
        1)
            echo "✓ Using existing database"
            ;;
        2)
            echo "⚠ Dropping database '$DB_DATABASE'..."
            mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "DROP DATABASE \`$DB_DATABASE\`"
            echo "✓ Database dropped"
            
            echo "📦 Creating database '$DB_DATABASE'..."
            mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "CREATE DATABASE \`$DB_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            echo "✓ Database created"
            ;;
        3|*)
            echo "Cancelled"
            exit 0
            ;;
    esac
else
    echo "📦 Creating database '$DB_DATABASE'..."
    mysql -h"$DB_HOST" -P"$DB_PORT" -u"$DB_USERNAME" -p"$DB_PASSWORD" -e "CREATE DATABASE \`$DB_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
    echo "✓ Database created successfully"
fi

echo ""

# Run migrations
echo "🔄 Running migrations..."
if npm run migration:run; then
    echo "✓ Migrations completed successfully"
else
    echo "✗ Migration failed"
    exit 1
fi

echo ""

# Ask about seeding
read -p "Do you want to seed the database with sample data? [y/N]: " seed_choice
if [ "$seed_choice" = "y" ] || [ "$seed_choice" = "Y" ]; then
    echo "🌱 Seeding database..."
    if npm run seed; then
        echo "✓ Seeding completed successfully"
    else
        echo "✗ Seeding failed"
        exit 1
    fi
fi

echo ""
echo "✅ Database setup complete!"
echo ""
echo "Next steps:"
echo "  npm run dev    # Start development server"
echo "  npm run build  # Build for production"
echo "  npm start      # Start production server"
echo ""
