#!/bin/sh
set -eu
cd "$(dirname "$0")"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
export PYTHONDONTWRITEBYTECODE=1 TMPDIR="$PWD/.work/tmp"
mkdir -p .work/tmp receipts
build() {
    sh source/build.sh
    python3 source/audio.py
    python3 source/spatial_check.py
}
proofs() {
    python3 source/production.py proofs
    python3 source/proof_manifest.py
    python3 source/verify.py proofs
    node source/check-browser.mjs --proofs
}
verify() {
    .work/survey source/scene.ini > receipts/camera.json
    python3 source/reopen.py
    python3 source/verify.py
    node source/check-browser.mjs
}
case "${1:-all}" in
    all)
        build
        proofs
        python3 source/production.py finish
        python3 source/production.py passes
        verify ;;
    proofs) build; proofs ;;
    finish) build; python3 source/production.py finish ;;
    film) build; python3 source/production.py film ;;
    passes) sh source/build.sh; python3 source/production.py passes ;;
    verify) python3 source/verify.py proofs; verify ;;
    *) echo 'Use all, proofs, finish, film, passes or verify.' >&2; exit 2;;
esac
