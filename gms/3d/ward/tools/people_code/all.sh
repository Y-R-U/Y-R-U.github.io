#!/bin/bash
# all.sh "man skin" "woman nurse" ...   (no arguments: everything)
cd "$(dirname "$0")"; [ $# = 0 ] && set -- "man skin" "woman skin" "man patient" "man nurse" "man visitor" "woman patient" "woman nurse" "woman visitor" "man hair" "woman hair"
for a in "$@"; do node build.mjs $a 2>&1 | cut -c1-400 & done; wait
