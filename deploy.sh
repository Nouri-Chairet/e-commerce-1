#!/bin/bash
# ============================================
# SancyMode - Deployment Script for OVH VPS
# ============================================
# Usage: bash deploy.sh
# Run this on your VPS after cloning the repo

set -e

echo "=========================================="
echo "  SancyMode - Deployment"
echo "=========================================="

APP_DIR="/var/www/sancymode"
DOMAIN="yourdomain.com"  # ⚠️ CHANGE THIS TO YOUR DOMAIN

# ─── 1. System Dependencies ─────────────────
echo ""
echo "📦 Installing system dependencies..."
sudo apt update
sudo apt install -y curl git nginx certbot python3-certbot-nginx

# Install Node.js 20 LTS
if ! command -v node &> /dev/null; then
    echo "📦 Installing Node.js 20..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt install -y nodejs
fi

# Install PM2
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2..."
    sudo npm install -g pm2
fi

echo "✅ Node: $(node -v) | NPM: $(npm -v) | PM2: $(pm2 -v)"

# ─── 2. Backend Setup ───────────────────────
echo ""
echo "🔧 Setting up backend..."
cd "$APP_DIR/server"

# Install dependencies (production only)
npm ci --production

# Create logs directory
mkdir -p logs

# Check if .env exists
if [ ! -f .env ]; then
    echo ""
    echo "⚠️  IMPORTANT: No .env file found!"
    echo "   Copy the example and fill in your values:"
    echo "   cp .env.example .env"
    echo "   nano .env"
    echo ""
    echo "   Required values:"
    echo "   - MONGO_URI (your MongoDB Atlas connection string)"
    echo "   - JWT_SECRET (run: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\")"
    echo "   - CLIENT_URL=https://$DOMAIN"
    echo "   - ALLOWED_ORIGINS=https://$DOMAIN,https://www.$DOMAIN"
    echo "   - BASE_URL=https://$DOMAIN"
    echo "   - NODE_ENV=production"
    echo ""
    read -p "Press Enter after creating .env to continue..."
fi

# ─── 3. Frontend Build ──────────────────────
echo ""
echo "🔨 Building frontend..."
cd "$APP_DIR/client"

# Set VITE_API_URL for the build
echo "VITE_API_URL=https://$DOMAIN/api" > .env.production

npm ci
npm run build

echo "✅ Frontend built → $APP_DIR/client/dist"

# ─── 4. Nginx Configuration ─────────────────
echo ""
echo "🌐 Configuring Nginx..."

# Replace domain placeholders in nginx config
sudo cp "$APP_DIR/nginx/sancymode.conf" /etc/nginx/sites-available/sancymode
sudo sed -i "s/yourdomain.com/$DOMAIN/g" /etc/nginx/sites-available/sancymode

# Enable site
sudo ln -sf /etc/nginx/sites-available/sancymode /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test config (will fail on SSL first time — that's OK)
echo "   Testing nginx config..."
if sudo nginx -t 2>/dev/null; then
    sudo systemctl reload nginx
    echo "✅ Nginx configured"
else
    echo "⚠️  Nginx config test failed (probably SSL certs not yet created)"
    echo "   We'll fix this after getting SSL certificates"
fi

# ─── 5. SSL Certificate ─────────────────────
echo ""
echo "🔒 Setting up SSL with Let's Encrypt..."
echo "   Make sure your domain ($DOMAIN) points to this server's IP!"
echo ""
read -p "Press Enter when DNS is ready, or Ctrl+C to skip SSL..."

# Temporarily allow HTTP for certbot
sudo sed -i 's/return 301/# return 301/' /etc/nginx/sites-available/sancymode
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --redirect

echo "✅ SSL certificate installed"

# ─── 6. Start Backend with PM2 ──────────────
echo ""
echo "🚀 Starting backend with PM2..."
cd "$APP_DIR"

pm2 stop sancymode-api 2>/dev/null || true
pm2 start ecosystem.config.js --env production
pm2 save

# Auto-start on boot
pm2 startup | tail -1 | bash

echo ""
echo "=========================================="
echo "  ✅ DEPLOYMENT COMPLETE!"
echo "=========================================="
echo ""
echo "  🌐 Site:    https://$DOMAIN"
echo "  🔧 API:     https://$DOMAIN/api/health"
echo ""
echo "  📊 PM2 status:   pm2 status"
echo "  📋 PM2 logs:     pm2 logs sancymode-api"
echo "  🔄 PM2 restart:  pm2 restart sancymode-api"
echo ""
echo "  ⚙️  Nginx logs:  /var/log/nginx/"
echo "  ⚙️  App logs:    $APP_DIR/server/logs/"
echo ""
