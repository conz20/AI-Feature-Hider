#!/usr/bin/env bash
set -euo pipefail

BROWSER="${1:-}"
if [[ "$BROWSER" != "chrome" ]]; then
  echo "This project installs and tests Google Chrome only. Usage: bash scripts/install-ci-browser.sh chrome" >&2
  exit 2
fi

sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends ca-certificates curl gnupg wget zip unzip xvfb gsettings-desktop-schemas dbus-daemon dbus-x11 fonts-liberation fonts-noto-color-emoji

# The validation workflow installs Google's official Chrome for Testing stable build.
# Do not install Edge, Brave, Vivaldi, Opera or another browser in this project.
echo "Google Chrome for Testing will be installed by the validation workflow."
