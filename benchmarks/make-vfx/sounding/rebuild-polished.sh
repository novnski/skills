#!/bin/sh
set -eu
cd "$(dirname "$0")"

# Exact selected edit: the accepted film supplies 245 untouched pictures and
# the original AAC packets. Rebuild it first if no master was supplied.
rebuilt=0
accepted=${SOUNDING_ACCEPTED_MASTER:-Sounding.mp4}
if [ ! -f "$accepted" ] && [ "$accepted" = Sounding.mp4 ]; then
  sh render.sh
  rebuilt=1
fi
expected=d63c224f3c55292132ebfde54af186d9ad17d050c69b0bc546c697e0cb44749b
actual=$(shasum -a 256 "$accepted" | cut -d ' ' -f 1)
if [ "$actual" != "$expected" ]; then
  if [ "$rebuilt" != 1 ]; then
    echo "Existing input differs from the accepted master. Use the exact master or rebuild in a clean copy." >&2
    exit 1
  fi
  echo "The freshly rendered and verified base differs from the reference hash. This is a local reproduction." >&2
fi

mkdir -p polish/inputs/original/source polish/proofs polish/passes polish/receipts polish/.work/tmp
cp "$accepted" polish/inputs/original/Sounding.mp4
cp -R source/. polish/inputs/original/source/
(
  cd polish
  export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
  export PYTHONDONTWRITEBYTECODE=1 TMPDIR="$PWD/.work/tmp"
  find inputs/original -type f -exec shasum -a 256 {} + > receipts/input.sha256
  sh source/build.sh
  python3 source/export.py proofs
  python3 source/verify.py proofs
  python3 source/export.py finish
  python3 source/export.py passes
  for check in film conform camera boundaries spatial reopen; do
    python3 source/verify.py "$check"
  done
  shasum -a 256 Sounding.mp4
)
