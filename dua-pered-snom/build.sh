#!/bin/sh
# Шортс «Дуа перед сном» (Firefly Pointillism), одна команда:
#   sh build.sh            шрифты (если нет), голос ElevenLabs (только недостающие клипы), таймлайн, картинка, звук, мастер
# Нужна библиотека Lemo-Opuscar (core tier) и ключ ElevenLabs для api.elevenlabs.io в окружении (подставляет прокси).
set -e
LIB=${LIB:-/root/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY=${PY:-"$LIB/.venv/bin/python"}
NAME=dua-pered-snom
mkdir -p "$HERE/fonts" "$HERE/out"
G=https://raw.githubusercontent.com/google/fonts/main/ofl
[ -f "$HERE/fonts/Amiri-Regular.ttf" ] || curl -sfL -o "$HERE/fonts/Amiri-Regular.ttf" "$G/amiri/Amiri-Regular.ttf"
[ -f "$HERE/fonts/Lora.ttf" ] || curl -sfL -o "$HERE/fonts/Lora.ttf" "$G/lora/Lora%5Bwght%5D.ttf"
[ -f "$HERE/fonts/Lora-Italic.ttf" ] || curl -sfL -o "$HERE/fonts/Lora-Italic.ttf" "$G/lora/Lora-Italic%5Bwght%5D.ttf"

cd "$HERE"
"$PY" tts_eleven.py
"$PY" timeline.py --srt subtitles_ru.srt
"$PY" mix.py
DUR=$("$PY" -c "import json;print(json.load(open('timeline.json'))['DUR'])")
WORKERS=${WORKERS:-4} "$PY" film.py render 0 "$DUR" out/video.mp4
cd "$LIB"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 30 0
ffmpeg -v error -y -ss 24 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
