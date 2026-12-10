#!/usr/bin/env bash
set -euo pipefail

repo_dir="$(cd "$(dirname "$0")/.." && pwd)"
app_dir="$HOME/siqo-shopify-app"
client_id="${SIQO_SHOPIFY_CLIENT_ID:-b933be626a5556fa35e9626172cedb49}"
store="${SIQO_SHOPIFY_STORE:-siqo-test-shop.myshopify.com}"

setup() {
  local zip
  zip="$(ls "$repo_dir"/packages/siqo-shopify-app-*.zip | sort -V | tail -n 1)"
  unzip -qo "$zip" -d "$HOME"
  (cd "$app_dir" && npm ci)
}

write_demo_config() {
  # Payments extensions need Shopify Payments Partner approval, so the demo loads none.
  sed -e "s/^client_id = \"\"/client_id = \"$client_id\"\nextension_directories = [\"demo-without-payments-extension\/*\"]/" \
      -e 's/^include_config_on_deploy = true/include_config_on_deploy = true\nautomatically_update_urls_on_dev = true/' \
      "$app_dir/shopify.app.toml" > "$app_dir/shopify.app.siqo-demo.toml"
}

start() {
  [[ -d $app_dir/node_modules ]] || setup
  write_demo_config
  cd "$app_dir"
  npm run demo -- --config siqo-demo --store "$store"
}

case "${1:-start}" in
  setup) setup ;;
  start) start ;;
  *) echo "Usage: $0 [setup|start]" >&2; exit 1 ;;
esac
