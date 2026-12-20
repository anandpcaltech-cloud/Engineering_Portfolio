#!/usr/bin/env bash
# Turns full-quality photos into the files the site uses.
#
#   Put originals in images-original/<folder>/<name>.jpg (or .jpeg .png .heic), same folder
#   and name as the slot in images/<folder>/. Then run:
#
#       tools/optimize-images.sh            # every folder in images-original/
#       tools/optimize-images.sh cosmos     # one folder
#
# For each photo it writes images/<folder>/<name>.jpg  (1600 px wide, quality 82)
#                     and  images/<folder>/<name>@800.jpg  (800 px wide, for phones).
# Location (EXIF) data is removed. Orientation is applied first, so photos stay upright.
# Originals are never changed. images-original/ is git-ignored.
set -euo pipefail
cd "$(dirname "$0")/.."

if command -v magick >/dev/null 2>&1; then IM="magick"
elif command -v convert >/dev/null 2>&1; then IM="convert"
else IM=""; fi

if [ -z "$IM" ] && ! command -v npx >/dev/null 2>&1; then
  echo "Need ImageMagick (convert/magick) or Node (npx sharp-cli). Install one and run again." >&2
  exit 1
fi

resize() {  # resize <in> <out> <width>
  if [ -n "$IM" ]; then
    $IM "$1[0]" -auto-orient -strip -resize "${3}x>" -interlace Plane -sampling-factor 4:2:0 -quality 82 "$2"
  else
    # sharp-cli fallback: rotate() applies EXIF orientation; metadata is dropped by default.
    npx --yes sharp-cli --input "$1" --output "$2" --format jpeg --quality 82 \
      rotate resize "$3" --withoutEnlargement
  fi
}

[ -d images-original ] || { echo "No images-original/ folder. Create it and add photos in images-original/<folder>/." >&2; exit 1; }
folders=("$@"); [ ${#folders[@]} -gt 0 ] || folders=($(cd images-original && ls -d */ 2>/dev/null | tr -d /))
count=0
for d in "${folders[@]}"; do
  mkdir -p "images/$d"
  for f in images-original/$d/*; do
    [ -f "$f" ] || continue
    case "${f,,}" in *.jpg|*.jpeg|*.png|*.heic|*.webp) ;; *) continue ;; esac
    name="$(basename "${f%.*}")"
    resize "$f" "images/$d/$name.jpg" 1600
    resize "$f" "images/$d/$name@800.jpg" 800
    echo "ok  images/$d/$name.jpg"
    count=$((count+1))
  done
done
echo "Done: $count photo(s)."
