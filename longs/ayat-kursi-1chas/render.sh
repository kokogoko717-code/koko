#!/bin/sh
# Рендер сегмента «Картина Рая» 1920x1080 и сборка часового видео (сегмент ×6).
set -e
P=/home/user/koko/longs/ayat-kursi-1chas; LIB=/root/lemo-opuscar
while pgrep -f "kartina/ayat-94-7 --fps" >/dev/null; do sleep 20; done
cd $LIB
node core/render/video.mjs $P --fps 24 --size 1920x1080 --workers 4 --out $P/out/video.mp4
sh core/render/mux.sh $P/out/video.mp4 $P/out/mix.wav $P/out/segment.mp4 24 0
cd $P/out; rm -f loop.txt; for i in 1 2 3 4 5 6; do echo "file 'segment.mp4'" >> loop.txt; done
ffmpeg -v error -y -f concat -safe 0 -i loop.txt -c copy -movflags +faststart $P/ayat-kursi-1chas.mp4
ffmpeg -v error -y -ss 70 -i $P/ayat-kursi-1chas.mp4 -frames:v 1 -q:v 2 $P/poster.jpg
echo RENDER_DONE
