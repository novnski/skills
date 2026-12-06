#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p .work/tmp
export TMPDIR="$PWD/.work/tmp"
compiler=${CXX:-c++}
xcode_toolchain=/Applications/Xcode.app/Contents/Developer
if [ -z "${CXX:-}" ] && [ -x "$xcode_toolchain/Toolchains/XcodeDefault.xctoolchain/usr/bin/clang++" ]; then
    compiler="$xcode_toolchain/Toolchains/XcodeDefault.xctoolchain/usr/bin/clang++"
    export SDKROOT="$xcode_toolchain/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk"
fi
if [ -d /opt/homebrew/opt/libpng ]; then
    "$compiler" -std=c++17 -O3 -pthread -I/opt/homebrew/opt/libpng/include source/render.cpp -L/opt/homebrew/opt/libpng/lib -lpng -o .work/render
else
    "$compiler" -std=c++17 -O3 -pthread source/render.cpp -lpng -o .work/render
fi

# The sound stage uses the same scene clock and listener basis as the picture.
"$compiler" -std=c++17 -O3 -pthread source/stage.cpp -o .work/stage
"$compiler" -std=c++17 -O3 source/survey.cpp -o .work/survey
