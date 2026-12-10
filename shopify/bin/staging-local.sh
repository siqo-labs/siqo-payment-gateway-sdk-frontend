#!/usr/bin/env bash
set -euo pipefail

if [[ -z ${SIQO_STAGING_API_KEY:-} ]]; then
  [[ -t 0 ]] || { echo 'Set SIQO_STAGING_API_KEY in the environment.' >&2; exit 1; }
  read -r -s -p 'SIQO staging API key: ' SIQO_STAGING_API_KEY
  printf '\n' >&2
fi
if [[ -z ${SIQO_STAGING_API_SECRET:-} ]]; then
  [[ -t 0 ]] || { echo 'Set SIQO_STAGING_API_SECRET in the environment.' >&2; exit 1; }
  read -r -s -p 'SIQO staging API secret: ' SIQO_STAGING_API_SECRET
  printf '\n' >&2
fi
export SIQO_STAGING_API_KEY SIQO_STAGING_API_SECRET
exec node bin/staging-local.mjs "$@"
