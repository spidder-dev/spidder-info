#!/bin/bash
# Make the sample media in public/media: the video, audio and images the media
# docs, the Learn chapter and the recipes play and show. Everything is
# generated here (a clock, tones, gradients), so the site owns it outright.
#
#   ./scripts/make-media.sh
#
# Needs an ffmpeg with libx264, libvpx, libopus, libmp3lame and drawtext
# (FFMPEG=/path/to/ffmpeg to choose one; `pip install imageio-ffmpeg` has one),
# and the DejaVu fonts (FONTS=/path/to/dejavu).
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$here/public/media"
FF="${FFMPEG:-ffmpeg}"
FONTS="${FONTS:-/usr/share/fonts/truetype/dejavu}"
BOLD="$FONTS/DejaVuSans-Bold.ttf"
SANS="$FONTS/DejaVuSans.ttf"
mkdir -p "$OUT"
q() { "$FF" -hide_banner -loglevel error -y "$@"; }

# --- Video: a 20-second clock, with a tone that steps up every 5 seconds, so
# a seek can be seen and heard. 640x360, H.264 + AAC (mp4) and VP9 + Opus (webm).
DUR=20
VF="drawbox=x=0:y=ih-10:w=iw*t/$DUR:h=10:color=0xe40c1c:t=fill,\
drawtext=fontfile=$BOLD:text='%{eif\:trunc(t/60)\:d}\:%{eif\:mod(trunc(t),60)\:d\:2}':fontsize=120:fontcolor=white:x=(w-tw)/2:y=(h-th)/2-20,\
drawtext=fontfile=$SANS:text='spidder sample video':fontsize=24:fontcolor=0xa1a1aa:x=(w-tw)/2:y=h/2+70"
AUDIO="aevalsrc='0.15*sin(2*PI*(220+55*floor(t/5))*t)':s=44100:d=$DUR"
q -f lavfi -i "color=c=0x0b0b0f:s=640x360:r=24:d=$DUR" -f lavfi -i "$AUDIO" \
  -vf "$VF" -c:v libx264 -profile:v main -pix_fmt yuv420p -crf 30 -preset slow -movflags +faststart \
  -c:a aac -b:a 64k -shortest "$OUT/clock.mp4"
q -f lavfi -i "color=c=0x0b0b0f:s=640x360:r=24:d=$DUR" -f lavfi -i "$AUDIO" \
  -vf "$VF" -c:v libvpx-vp9 -crf 40 -b:v 0 -row-mt 1 -c:a libopus -b:a 48k -shortest "$OUT/clock.webm"
# The poster: the first frame.
q -i "$OUT/clock.mp4" -frames:v 1 -q:v 4 "$OUT/clock.jpg"
# Captions, one every 5 seconds.
cat > "$OUT/clock.vtt" <<'VTT'
WEBVTT

00:00.000 --> 00:05.000
A low tone, at 220 hertz.

00:05.000 --> 00:10.000
One step up: 275 hertz.

00:10.000 --> 00:15.000
Another step: 330 hertz.

00:15.000 --> 00:20.000
The last and highest: 385 hertz.
VTT

# --- Audio: three short tracks, each a different arpeggio. MP3, mono.
track() {
  local name=$1 expr=$2 dur=$3
  q -f lavfi -i "aevalsrc='$expr':s=44100:d=$dur" -af "afade=t=in:d=0.5,afade=t=out:st=$((dur - 1)):d=1" \
    -c:a libmp3lame -b:a 64k -ac 1 "$OUT/$name.mp3"
}
# A note every half second, from a list of four, decaying.
arp() { # base ratio1 ratio2 ratio3
  echo "0.3*sin(2*PI*$1*(1+($2-1)*eq(mod(floor(t*2),4),1)+($3-1)*eq(mod(floor(t*2),4),2)+($4-1)*eq(mod(floor(t*2),4),3))*t)*exp(-3*mod(t,0.5))"
}
track morning "$(arp 261.63 1.25 1.5 2)" 12
track drift "$(arp 196 1.2 1.5 1.8)" 15
track pulse "$(arp 329.63 1.335 1.5 1.25)" 10

# --- Images: six for a gallery, 1200x800 JPEG, each with a 400x267 thumbnail.
image() {
  local name=$1 src=$2
  q -f lavfi -i "$src" -frames:v 1 -q:v 5 "$OUT/$name.jpg"
  q -i "$OUT/$name.jpg" -vf scale=400:-2 -q:v 6 "$OUT/$name-small.jpg"
}
image dusk "gradients=s=1200x800:c0=0x1e1b4b:c1=0x7c3aed:c2=0xf472b6:nb_colors=3:x0=0:y0=0:x1=1200:y1=800:seed=1"
image lagoon "gradients=s=1200x800:c0=0x064e3b:c1=0x14b8a6:c2=0xa5f3fc:nb_colors=3:x0=1200:y0=0:x1=0:y1=800:seed=2"
image ember "gradients=s=1200x800:c0=0x450a0a:c1=0xe40c1c:c2=0xfbbf24:nb_colors=3:x0=0:y0=800:x1=1200:y1=0:seed=3"
image bloom "gradients=s=1200x800:type=radial:c0=0xfde68a:c1=0xf97316:c2=0x7f1d1d:nb_colors=3:x0=600:y0=400:x1=1200:y1=800:seed=4"
image tide "gradients=s=1200x800:type=circular:c0=0x0c4a6e:c1=0x38bdf8:c2=0xe0f2fe:c3=0x0369a1:nb_colors=4:x0=300:y0=600:x1=1100:y1=100:seed=5"
image swirl "gradients=s=1200x800:type=spiral:c0=0x18181b:c1=0x52525b:c2=0xe4e4e7:nb_colors=3:x0=600:y0=400:x1=900:y1=200:seed=6"

du -sh "$OUT"
