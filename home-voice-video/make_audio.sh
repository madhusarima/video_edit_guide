#!/usr/bin/env bash
# Builds narration track, music and the ducked final mix. Usage: ./make_audio.sh
set -e
cd "$(dirname "$0")"; mkdir -p build deliverables
TOTAL=$(node -e "console.log(require('./src/data.js').total.toFixed(3))")
python3 make_music.py build/music.wav $TOTAL
# narration: each scene clip delayed to its start time
ARGS=(); FILT=""; i=0
for f in audio/s*.mp3; do
  id=$(basename $f .mp3); at=$(node -e "const s=require('./src/data.js').scenes.find(s=>s.id=='$id');console.log(Math.round(s.audioAt*1000))")
  ARGS+=(-i $f); FILT+="[$i:a]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${at}|${at}[a$i];"; i=$((i+1))
done
MIX=""; for k in $(seq 0 $((i-1))); do MIX+="[a$k]"; done
ffmpeg -y -v error "${ARGS[@]}" -filter_complex "${FILT}${MIX}amix=inputs=$i:normalize=0:duration=longest,apad=whole_dur=$TOTAL,atrim=0:$TOTAL,loudnorm=I=-16:TP=-1.5:LRA=7" -ar 44100 build/narration.wav
ffmpeg -y -v error -i build/narration.wav -codec:a libmp3lame -q:a 2 deliverables/abhyasa-home-voice-telugu-narration.mp3
# duck music under narration, then mix
ffmpeg -y -v error -i build/narration.wav -i build/music.wav -filter_complex "[1:a]volume=0.55[m];[0:a]asplit[n1][n2];[m][n1]sidechaincompress=threshold=0.015:ratio=10:attack=30:release=500[md];[md][n2]amix=inputs=2:normalize=0,alimiter=limit=0.95[o]" -map "[o]" -ar 44100 build/final_mix.wav
echo audio done
