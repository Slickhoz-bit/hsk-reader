#!/usr/bin/env bash
# Runs the simulated-UI tests against the page. Fails on any uncaught page error, FAIL/EXC line, or non-zero exit.
# Usage: tests/run.sh [path/to/index.html]   (needs node and the jsdom package resolvable from this folder)
set -u
cd "$(dirname "$0")"
export HSK_PAGE="${1:-../app/src/main/assets/index.html}"
rc=0
for t in smoke*.js; do
  out=$(timeout 300 node "$t" 2>&1); code=$?
  if [ $code -ne 0 ] || echo "$out" | grep -qE "errors: \[[^]]|^EXC|^FAIL( |:)|PARSE ERR"; then
    echo "FAIL $t (exit $code)"; echo "$out" | grep -v "^\[hsk\]" | tail -15; rc=1
  else echo "ok   $t"; fi
done
# tone verifier harness (synthetic speakers; thresholds inside the script)
out=$(timeout 600 node tone_harness.js 2>&1); code=$?
if [ $code -ne 0 ]; then echo "FAIL tone_harness.js (exit $code)"; echo "$out" | tail -5; rc=1; else echo "ok   tone_harness.js  $(echo "$out" | tail -1)"; fi
exit $rc
