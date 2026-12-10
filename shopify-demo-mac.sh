#!/usr/bin/env bash
set -euo pipefail

archive_url="https://github.com/siqo-labs/siqo-payment-gateway-sdk-frontend/archive/refs/heads/main.tar.gz"
install_dir="$HOME/siqo-shopify-demo"

if ! command -v node >/dev/null || ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)'; then
  echo "Install Node.js 22.12 or later from https://nodejs.org, then run this command again." >&2
  exit 1
fi

mkdir -p "$install_dir"
curl -fsSL "$archive_url" | tar -xz -C "$install_dir" --strip-components 1
exec bash "$install_dir/.devcontainer/shopify-demo.sh"
