#!/usr/bin/env bash
# Deploy games.br8t.com — the hub page plus whichever games have been brought
# across. Pure static, served by Caddy from $SITE on the br8t box.
#
# Everything keeps its repo path on the server (/gms/2d/racketeer/, /lib/auth/,
# /assets/screenshots/) EXCEPT the hub itself, which moves from /games/ to the
# document root. That means absolute URLs work identically on
# games.br8t.com and on the GitHub Pages mirror — no per-origin path juggling.
set -euo pipefail

HOST="${HOST:-br8t}"
HUB_DIR="$(cd "$(dirname "$0")" && pwd)"     # <repo>/games
REPO="$(cd "$HUB_DIR/.." && pwd)"
SITE="/srv/apps/br8tgames/site"

# Games that ship. Add a path here when you flip `soon` off in js/games.js.
GAMES=(
  "gms/2d/ragdojo"
  "gms/2d/silt"
  "gms/2d/racketeer"
  "gms/3d/opus5_ironhail"
  "gms/3d/hexpire"
  "gms/3d/grudgebugs"
  "gms/2d/sundayleague"
  "gms/2d/paperant"
  "gms/pwa/sudoku"
  "gms/pwa/snake"
  "gms/2d/crazyspace"
  "gms/3d/fable5_crow_tank_battle"
  "gms/3d/outpace"
  "gms/3d/heirframe"
  "gms/3d/voidcast"
  "gms/3d/spiritdomain"
)
# SYNTHWILD is NOT listed: it ships (client + Go API) via gms/3d/synthwild/server/deploy.sh
# GAMBIT is NOT listed either: it ships (client + Go API) via CONFIRM=yes STATIC=1 gms/3d/gambit/server/deploy.sh
# SKYPUTT likewise: CONFIRM=yes STATIC=1 gms/3d/skyputt/server/deploy.sh
# THRONG likewise is NOT listed: static by `git archive HEAD gms/3d/throng` + rsync minus docs/ tools/ server/ (see its docs/MANAGER_STATE.md); API via gms/3d/throng/server/deploy.sh

# Ragdojo releases are minified and omit developer tools. Build before any remote action.
RAGDOJO_BUILD="$REPO/gms/2d/ragdojo/dist/home"
if [[ ! -f "$RAGDOJO_BUILD/index.html" || ! -f "$RAGDOJO_BUILD/js/main.js" ]]; then
  echo "Build Ragdojo first: cd gms/2d/ragdojo && npm ci && npm run build" >&2
  exit 1
fi

echo ">> ensuring dirs"
ssh "$HOST" "sudo install -d -o deploy -g deploy /srv/apps/br8tgames '$SITE'"

echo ">> hub → document root"
rsync -az --delete \
  --include='index.html' --include='css/***' --include='js/***' \
  --exclude='deploy.sh' --exclude='*' \
  "$HUB_DIR/" "$HOST:$SITE/"

echo ">> shared auth layer → /lib/auth/"
ssh "$HOST" "install -d '$SITE/lib'"
rsync -az --delete "$REPO/lib/auth/" "$HOST:$SITE/lib/auth/"

# Bug/idea panel used from the games' Settings, plus its admin page (API: br8t-payments).
echo ">> shared feedback panel → /lib/feedback/"
rsync -az --delete "$REPO/lib/feedback/" "$HOST:$SITE/lib/feedback/"

# The 3D games import three from ../../lib/three/<ver>/ (= /gms/lib/three/). Missing it hangs them on boot.
echo ">> shared three.js → /gms/lib/three/"
ssh "$HOST" "install -d '$SITE/gms/lib/three'"
rsync -az --exclude='*.mjs' "$REPO/gms/lib/three/" "$HOST:$SITE/gms/lib/three/"

for g in "${GAMES[@]}"; do
  echo ">> $g"
  ssh "$HOST" "install -d '$SITE/$g'"
  GAME_SOURCE="$REPO/$g"
  if [[ "$g" == "gms/2d/ragdojo" ]]; then GAME_SOURCE="$RAGDOJO_BUILD"; fi
  EXTRA=()
  # heirframe keeps ~90 MB of VO sources and refs under tools/ and refs/ that the game never loads
  if [[ "$g" == "gms/3d/heirframe" ]]; then EXTRA=(--exclude=/tools/ --exclude=/refs/ --exclude=/docs/); fi
  # silt keeps ~110 MB of review screenshots plus dev/tools/docs the game never loads
  if [[ "$g" == "gms/2d/silt" ]]; then EXTRA=(--exclude=/shots/ --exclude=/dev/ --exclude=/tools/ --exclude=/docs/); fi
  # voidcast: controls test and review screenshots stay in the repo
  if [[ "$g" == "gms/3d/voidcast" ]]; then EXTRA=(--exclude=/tools/ --exclude=/docs/); fi
  # spiritdomain: ~200 MB of review shots under docs/, plus test tools and art refs
  if [[ "$g" == "gms/3d/spiritdomain" ]]; then EXTRA=(--exclude=/tools/ --exclude=/docs/ --exclude=/refs/); fi
  rsync -az --delete --exclude='PLAN.md' --exclude='*.md' ${EXTRA[@]+"${EXTRA[@]}"} \
    "$GAME_SOURCE/" "$HOST:$SITE/$g/"
done

# Only the shots the hub actually references — the repo holds ~60 of them and
# there's no reason to push the rest to the box.
echo ">> screenshots"
SHOTS=$(sed -n 's/.*shot: "\([^"]*\)".*/--include=\1.jpg/p' "$HUB_DIR/js/games.js")
ssh "$HOST" "install -d '$SITE/assets/screenshots'"
# shellcheck disable=SC2086
rsync -az --delete $SHOTS --exclude='*' \
  "$REPO/assets/screenshots/" "$HOST:$SITE/assets/screenshots/"

echo ">> done — https://games.br8t.com"
