#!/usr/bin/env bash
# Checks a running container: deploy/smoke-test.sh http://localhost:3000
set -euo pipefail
site="$1"

expect() {
  local name="$1" wanted="$2" got="$3"
  if [[ "$got" != *"$wanted"* ]]; then
    echo "FAIL $name: expected '$wanted', got '$got'"
    exit 1
  fi
  echo "ok   $name"
}

status() { curl -s -o /dev/null -w '%{http_code}' "$site$1"; }
header() { curl -s -o /dev/null -D - "${@:2}" "$site$1" | tr -d '\r'; }

expect "Spanish home" 200 "$(status /es)"
expect "English home" 200 "$(status /en)"
expect "a table" 200 "$(status /es/matear/argentino/baldo)"
expect "an invitation" 200 "$(status '/en/invitacion/argentino/baldo?ml=35&agua=70&forma=montanita')"
expect "a missing file" 404 "$(status /nothing.txt)"
expect "a visitor without a language" "location: /en" "$(header / -H 'Accept-Language: en-US')"
expect "a 3D model" "model/gltf-binary" "$(header /models/termo.glb)"
expect "scene files are cached" "max-age=3600" "$(header /models/termo.glb)"
expect "security policy" "Content-Security-Policy: default-src 'self'" "$(header /es)"
expect "no framework name" 0 "$(header /es | grep -ci '^x-powered-by' || true)"

in_container() { docker compose --project-directory . exec -T mate "$@"; }
expect "not root" "node" "$(in_container whoami)"
expect "the volume can be written" "yes" "$(in_container sh -c 'touch /data/test && rm /data/test && echo yes')"
expect "the rest cannot" "no" "$(in_container sh -c 'touch /app/test 2>/dev/null && echo yes || echo no')"
expect "no development data in the image" "no" "$(in_container sh -c 'test -e /app/datos && echo yes || echo no')"
