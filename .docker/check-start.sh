#!/bin/sh
# Starts the app on a virtual screen, takes a picture of it and fails when the app does not
# come up, ends by itself or reports an error.
set -eu

if [ -z "${DISPLAY:-}" ]; then
    exec xvfb-run --auto-servernum --server-args="-screen 0 1280x800x24" "$0"
fi

log=$(mktemp)
# Fresh settings, so that every start is the same
XDG_CONFIG_HOME=$(mktemp -d)
export XDG_CONFIG_HOME

# npm does not run Electron's install script; this does nothing where Electron is there already
node node_modules/electron/install.js

# Chromium's sandbox needs rights a container does not have
node_modules/electron/dist/electron --no-sandbox --enable-logging=stderr . > "$log" 2>&1 &
app=$!
sleep "${WAIT:-13}"

mkdir -p dist
import -window root dist/app-start.png
# A container has no D-Bus and no graphics card; Chromium goes on without them
grep -vE "dbus/|viz_main_impl|gpu" "$log" || true

if ! kill -0 "$app" 2> /dev/null; then
    echo "FAILED: the app ended by itself" >&2
    exit 1
fi
kill "$app"

# After 10 seconds the search window asks the main process for messages and shows the one on
# the end of life, so by then both of them run
if ! grep -q "show health-check response" "$log"; then
    echo "FAILED: the search window did not come up" >&2
    exit 1
fi
if grep -E "Uncaught|Unhandled|Error:" "$log"; then
    echo "FAILED: the app reports an error" >&2
    exit 1
fi

echo "OK: the app runs, see dist/app-start.png"
