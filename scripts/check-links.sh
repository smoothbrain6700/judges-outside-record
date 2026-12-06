#!/usr/bin/env bash
# Quick link pass: curl with a browser UA, follow redirects, 10 s timeout, 12 in parallel.
# Usage: scripts/check-links.sh urls.txt > statuses.tsv   (one "STATUS<TAB>URL" per line)
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
check() {
  u="$1"
  code=$(curl -s -o /dev/null -L --max-time 10 -A "$UA" -H 'Accept: text/html,application/pdf,*/*' -w '%{http_code}' "$u" 2>/dev/null); rc=$?
  [ "$code" = "000" ] && code="ERR$rc"
  printf '%s\t%s\n' "$code" "$u"
}
export -f check; export UA
xargs -a "$1" -P 12 -I{} bash -c 'check "$@"' _ {}
