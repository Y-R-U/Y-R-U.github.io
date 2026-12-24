#!/bin/bash
# Before and after side by side with the real voice.  video.sh PORT OUTDIR CAM[,CAM] line line ...   -> OUTDIR/before_after.mp4   (Chrome on PORT, server on $PORT, else 8815, ffmpeg)
set -e; port=$1; out=$2; cams=$3; shift 3; here=$(cd "$(dirname "$0")" && pwd); mkdir -p "$out"; : > "$out/list.txt"
for l in "$@"; do for cam in ${cams//,/ }; do rm -f "$out/f/${l}_"*
  node "$here/film.mjs" "$port" "$out/f" "$l" before,after 30 "$cam" 540x720
  ffmpeg -nostdin -loglevel error -y -framerate 30 -i "$out/f/${l}_before_%04d.jpg" -framerate 30 -i "$out/f/${l}_after_%04d.jpg" -i "$here/../../assets/voice/opening/$l.mp3" -filter_complex "[0][1]hstack=2[v];[2]adelay=500|500,apad[a]" -map "[v]" -map "[a]" -shortest -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -ar 48000 -ac 2 "$out/${l}_$cam.mp4"
  echo "file '${l}_$cam.mp4'" >> "$out/list.txt"
done; done
ffmpeg -nostdin -loglevel error -y -f concat -i "$out/list.txt" -c copy "$out/before_after.mp4"
