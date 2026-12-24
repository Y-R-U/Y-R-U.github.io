#!/bin/bash
# view.sh out.png "query" [size] [expr]
curl -s -m 2 http://127.0.0.1:9242/json/version >/dev/null || ~/.claude/bin/cdp start --port 9242 --max 36000 --idle 14400 -- --use-angle=metal >/dev/null 2>&1
cd "$(dirname "$0")/../.."; node tools/shot.mjs "dev_people_code.html?$2" ${OUT:-/tmp}/$1.png ${3:-384x692} 9242 "$4"
