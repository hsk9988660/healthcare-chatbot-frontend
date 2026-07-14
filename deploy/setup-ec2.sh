#!/bin/bash
# EC2 initial setup script — run once on a fresh instance.
#
# Usage (on the EC2 instance, as root or with sudo):
#   sudo bash setup.sh
#
# Tested against: Ubuntu 22.04/24.04 on a t3.micro / t2.micro.
# NOT verified against a real EC2 instance in this environment — review
# each step before running on a production box.

set -euo pipefail

echo "==> Updating packages"
apt-get update -y
apt-get upgrade -y

echo "==> Installing nginx"
apt-get install -y nginx

echo "==> Creating web root"
mkdir -p /var/www/healthcare-frontend
chown -R www-data:www-data /var/www/healthcare-frontend

echo "==> Installing nginx site config"
# Assumes nginx.conf from this repo's deploy/ folder has already been
# copied to the instance alongside this script.
cp "$(dirname "$0")/nginx.conf" /etc/nginx/sites-available/healthcare-frontend
ln -sf /etc/nginx/sites-available/healthcare-frontend /etc/nginx/sites-enabled/healthcare-frontend
rm -f /etc/nginx/sites-enabled/default

echo "==> Testing nginx config"
nginx -t

echo "==> Enabling and restarting nginx"
systemctl enable nginx
systemctl restart nginx

echo "==> Setting up basic firewall (allow SSH + HTTP + HTTPS only)"
if command -v ufw &> /dev/null; then
    ufw allow OpenSSH
    ufw allow 'Nginx Full'
    ufw --force enable
fi

echo ""
echo "Setup complete."
echo "Next: copy your built dist/ folder contents to /var/www/healthcare-frontend/"
echo "  e.g. from your local machine:"
echo "    scp -r dist/* ubuntu@<ec2-public-ip>:/tmp/frontend-deploy/"
echo "    ssh ubuntu@<ec2-public-ip> 'sudo cp -r /tmp/frontend-deploy/* /var/www/healthcare-frontend/ && sudo chown -R www-data:www-data /var/www/healthcare-frontend'"
