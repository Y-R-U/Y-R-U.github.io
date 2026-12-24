#!/bin/bash
# sheet.sh out WxH "query1" "query2" ...  -> side-by-side contact sheet
curl -s -m 2 http://127.0.0.1:9242/json/version >/dev/null || ~/.claude/bin/cdp start --port 9242 --max 36000 --idle 14400 -- --use-angle=metal >/dev/null 2>&1
cd "$(dirname "$0")"; S=${OUT:-/tmp}; o=$1; z=$2; shift 2; i=0; f=(); for q in "$@"; do ./view.sh _$o$i "$q" $z 2>&1 | grep -v wrote & f+=("$S/_$o$i.png"); i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; wait
python3 - "$S/$o.png" "${f[@]}" <<'P'
import sys
from PIL import Image
im=[Image.open(f).convert('RGB') for f in sys.argv[2:]]; w=sum(i.width for i in im); h=max(i.height for i in im); o=Image.new('RGB',(w,h)); x=0
for i in im: o.paste(i,(x,0)); x+=i.width
if w>2400: o=o.resize((2400,int(h*2400/w)))
o.save(sys.argv[1])
P
