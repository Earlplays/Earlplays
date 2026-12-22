#!/bin/bash
# Resume-safe chunked render: scripts/chunks.sh <compId> <outDir> <from> <to> [chunk]
set -e
id=$1; dir=$2; a=$3; b=$4; c=${5:-120}
mkdir -p "$dir"
for ((s=a; s<=b; s+=c)); do
  e=$((s+c-1)); [ $e -gt $b ] && e=$b
  f="$dir/c$(printf %04d $s).mp4"
  [ -f "$f" ] && continue
  node scripts/render.mjs "$id" "$f.tmp.mp4" 1 "$s-$e" 1 > "$dir/log_$s.txt" 2>&1
  mv "$f.tmp.mp4" "$f"; echo "chunk $s-$e $(tail -1 $dir/log_$s.txt)"
done
ls "$dir"/c*.mp4 | sed "s|^|file '$PWD/|; s|$|'|" > "$dir/list.txt"
echo done
