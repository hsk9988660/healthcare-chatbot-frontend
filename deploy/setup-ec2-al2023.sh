#!/bin/bash
# EC2 setup script for Amazon Linux 2023 (uses dnf, not apt-get)
set -euo pipefail

echo "==> Updating packages"
sudo dnf update -y

echo "==> Installing nginx"
sudo dnf install -y nginx

echo "==> Creating web root"
sudo mkdir -p /var/www/healthcare-frontend
sudo chown -R nginx:nginx /var/www/healthcare-frontend

echo "==> Installing nginx site config"
sudo cp "$(dirname "$0")/nginx.conf" /etc/nginx/conf.d/healthcare-frontend.conf

echo "==> Removing default nginx welcome config if present"
sudo rm -f /etc/nginx/conf.d/default.conf 2>/dev/null || true

echo "==> Testing nginx config"
sudo nginx -t

echo "==> Enabling and starting nginx"
sudo systemctl enable nginx
sudo systemctl restart nginx

echo ""
echo "Setup complete."
echo "Next: copy your built dist/ folder contents to /var/www/healthcare-frontend/"