#!/bin/sh
# Surprise Box episode from <episode>/content.json:  sh surprise-box/engine/build.sh surprise-box/<episode>   (~35 min on 4 CPU cores)
set -e
ENG=$(cd "$(dirname "$0")" && pwd); PROJ=$(cd "$1" && pwd); NAME=$(basename "$PROJ")
LIB=${LIB:-/root/lemo-opuscar}; export LIB
mkdir -p "$PROJ/out" "$PROJ/fonts"
cp "$ENG"/index.html "$ENG"/main.js "$ENG"/story.js "$ENG"/product.js "$ENG"/studio.js "$PROJ"/; cp "$ENG"/fonts/* "$PROJ/fonts/"
cd "$LIB"
node core/render/events.mjs "$PROJ" --size 1080x1920
"$LIB/.venv/bin/python" "$ENG/mix.py" "$PROJ"
[ -n "$STILLS" ] && { node core/render/still.mjs "$PROJ" $STILLS --size 1080x1920; exit 0; }
node core/render/video.mjs "$PROJ" --fps 24 --workers ${WORKERS:-3} --size 1080x1920 --out "$PROJ/out/video.mp4"
sh core/render/mux.sh "$PROJ/out/video.mp4" "$PROJ/mix.wav" "$PROJ/$NAME.mp4" 24 0
ffmpeg -v error -y -ss 9.6 -i "$PROJ/$NAME.mp4" -frames:v 1 -q:v 3 "$PROJ/poster.jpg"
echo "done: $PROJ/$NAME.mp4"
