#!/bin/bash
# Shrinks large photos in the images/ folder so the page loads quickly.
# Double-click this file to run it.
#
# Only photos wider or taller than 2000 pixels are changed. Smaller photos are
# left exactly as they are. The files in images/ are changed in place, so keep
# your original photos somewhere else.

cd "$(dirname "$0")/images" || { echo "Could not find the images folder."; exit 1; }

MAX=2000
shopt -s nullglob nocaseglob
changed=0
left=0

for f in *.jpg *.jpeg *.png; do
  w=$(sips -g pixelWidth "$f" 2>/dev/null | awk '/pixelWidth/ {print $2}')
  h=$(sips -g pixelHeight "$f" 2>/dev/null | awk '/pixelHeight/ {print $2}')
  if [ -z "$w" ] || [ -z "$h" ]; then
    echo "  skipped  $f  (could not read it)"
    continue
  fi
  if [ "$w" -gt "$MAX" ] || [ "$h" -gt "$MAX" ]; then
    if sips -Z "$MAX" "$f" >/dev/null 2>&1; then
      echo "  shrunk   $f  (was ${w} x ${h})"
      changed=$((changed + 1))
    else
      echo "  failed   $f"
    fi
  else
    echo "  left     $f  (${w} x ${h})"
    left=$((left + 1))
  fi
done

echo
if [ $((changed + left)) -eq 0 ]; then
  echo "No photos found in images/."
else
  echo "Done. $changed shrunk, $left already small enough."
fi
