#!/bin/bash
# Run this from your LOCAL machine after building, to push a new build to
# an already-set-up EC2 instance (see setup-ec2.sh for first-time setup).
#
# Usage:
#   ./deploy/push-to-ec2.sh <ec2-public-ip-or-dns> <path-to-your-ssh-key.pem>
#
# Example:
#   ./deploy/push-to-ec2.sh 54.123.45.67 ~/.ssh/my-ec2-key.pem

set -euo pipefail

if [ $# -lt 2 ]; then
    echo "Usage: $0 <ec2-host> <ssh-key-path>"
    exit 1
fi

EC2_HOST="$1"
SSH_KEY="$2"
EC2_USER="${3:-ubuntu}"

echo "==> Building production bundle"
npm run build

echo "==> Uploading to $EC2_HOST"
ssh -i "$SSH_KEY" "$EC2_USER@$EC2_HOST" "mkdir -p /tmp/frontend-deploy"
scp -i "$SSH_KEY" -r dist/* "$EC2_USER@$EC2_HOST:/tmp/frontend-deploy/"

echo "==> Installing on server"
ssh -i "$SSH_KEY" "$EC2_USER@$EC2_HOST" "
    sudo rm -rf /var/www/healthcare-frontend/*
    sudo cp -r /tmp/frontend-deploy/* /var/www/healthcare-frontend/
    sudo chown -R www-data:www-data /var/www/healthcare-frontend
    rm -rf /tmp/frontend-deploy
"

echo "==> Done. Visit http://$EC2_HOST to see the new build."
