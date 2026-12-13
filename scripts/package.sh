#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(node -p "require(\"$ROOT_DIR/manifest.json\").version")"
OUTPUT_DIR="$ROOT_DIR/dist"
STAGE_DIR="$OUTPUT_DIR/extension"
ARCHIVE="$OUTPUT_DIR/ai-feature-hider-$VERSION.zip"
ARCHIVE_CONTENTS_FILE="$OUTPUT_DIR/archive-contents.txt"

command -v zip >/dev/null 2>&1 || { echo "The zip command is required." >&2; exit 1; }
command -v unzip >/dev/null 2>&1 || { echo "The unzip command is required." >&2; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "The curl command is required to fetch Google site favicons." >&2; exit 1; }
rm -rf "$OUTPUT_DIR"
mkdir -p "$STAGE_DIR/src" "$STAGE_DIR/icons" "$STAGE_DIR/assets/service-icons" "$STAGE_DIR/THIRD_PARTY_NOTICES"

cp "$ROOT_DIR/manifest.json" "$ROOT_DIR/popup.html" "$ROOT_DIR/popup.css" "$ROOT_DIR/popup.js" "$ROOT_DIR/options.html" "$ROOT_DIR/options.css" "$STAGE_DIR/"
cp "$ROOT_DIR/src/storage.js" "$ROOT_DIR/src/active-tab.js" "$ROOT_DIR/src/gemini-matcher.js" "$ROOT_DIR/src/search-mode.js" "$ROOT_DIR/src/content.js" "$ROOT_DIR/src/background.js" "$ROOT_DIR/src/hide-gemini.css" "$STAGE_DIR/src/"
# Install the standard SVG and ICO conversion tools on GitHub-hosted release builds.
if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
  sudo apt-get update
  sudo apt-get install -y imagemagick librsvg2-bin
fi
cp -R "$ROOT_DIR/assets/service-icons/." "$STAGE_DIR/assets/service-icons/"
node "$ROOT_DIR/scripts/fetch-service-favicons.js" "$STAGE_DIR/assets/service-icons"
cp "$ROOT_DIR/THIRD_PARTY_NOTICES/THESVG-MIT-LICENSE.txt" "$ROOT_DIR/THIRD_PARTY_NOTICES/GILBARBARA-LOGOS-CC0.txt" "$STAGE_DIR/THIRD_PARTY_NOTICES/"
for icon in icon-16.png icon-32.png icon-48.png icon-128.png; do
  source_icon="$ROOT_DIR/icons/$icon"
  test -s "$source_icon" || { echo "Required extension icon is missing or empty: icons/$icon" >&2; exit 1; }
  cp "$source_icon" "$STAGE_DIR/icons/$icon"
done

# Normalise timestamps and archive entry order so repeat builds from the same
# inputs produce a stable ZIP layout. Keep the ZIP timestamp timezone fixed.
export TZ=UTC
find "$STAGE_DIR" -type f -exec touch -t 200001010000 {} +
(
  cd "$STAGE_DIR"
  find . -type f -print |
    sed 's#^\./##' |
    LC_ALL=C sort |
    zip -X -q "$ARCHIVE" -@
)
unzip -tq "$ARCHIVE"
unzip -Z1 "$ARCHIVE" > "$ARCHIVE_CONTENTS_FILE"

for required in manifest.json popup.html popup.js options.html options.css src/storage.js src/active-tab.js src/gemini-matcher.js src/search-mode.js src/content.js src/background.js src/hide-gemini.css icons/icon-16.png icons/icon-32.png icons/icon-48.png icons/icon-128.png; do
  grep -Fx "$required" "$ARCHIVE_CONTENTS_FILE" >/dev/null || { echo "Package is missing $required" >&2; exit 1; }
done


# Independently verify every manifest-referenced script, stylesheet, page and icon
# is present in the archive. This prevents a new manifest entry being omitted
# from the explicit staging copy list.
node - "$STAGE_DIR/manifest.json" "$ARCHIVE_CONTENTS_FILE" <<'NODE'
const fs = require("node:fs");
const [manifestPath, archiveListingPath] = process.argv.slice(2);
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const archived = new Set(fs.readFileSync(archiveListingPath, "utf8").split(/\\r?\\n/).filter(Boolean));
const required = new Set();
for (const script of manifest.content_scripts || []) {
  for (const file of [...(script.js || []), ...(script.css || [])]) required.add(file);
}
if (manifest.background && manifest.background.service_worker) required.add(manifest.background.service_worker);
if (manifest.action && manifest.action.default_popup) required.add(manifest.action.default_popup);
if (manifest.options_ui && manifest.options_ui.page) required.add(manifest.options_ui.page);
for (const file of Object.values(manifest.icons || {})) required.add(file);
if (manifest.action && manifest.action.default_icon) {
  if (typeof manifest.action.default_icon === "string") required.add(manifest.action.default_icon);
  else for (const file of Object.values(manifest.action.default_icon)) required.add(file);
}
const missing = [...required].filter((file) => !archived.has(file));
if (missing.length) {
  throw new Error("Archive is missing manifest-referenced files: " + missing.join(", "));
}
NODE

# Verify each distinct website favicon once; multiple Labs experiments share their hostname's icon.
while IFS= read -r site_icon; do
  required="assets/service-icons/${site_icon}"
  grep -Fx "$required" "$ARCHIVE_CONTENTS_FILE" >/dev/null || {
    echo "Package is missing the Google-served site favicon $required" >&2
    exit 1
  }
done < <(node -e 'const fs=require("node:fs"); const config=JSON.parse(fs.readFileSync(process.argv[1],"utf8")); for (const host of new Set(Object.values(config.serviceFavicons))) console.log(host.replace(/\./g,"-")+".png")' "$ROOT_DIR/assets/service-icons/favicons.json")

if grep -E "(^|/)(tests|scripts|node_modules|\.github)/|^README\.md$" "$ARCHIVE_CONTENTS_FILE" >/dev/null; then
  echo "The release package contains development-only files." >&2
  exit 1
fi

node "$ROOT_DIR/scripts/write-checksum.js" "$ARCHIVE" "$OUTPUT_DIR/SHA256SUMS.txt"

echo "Created and verified: $ARCHIVE"
echo "SHA-256 recorded in: $OUTPUT_DIR/SHA256SUMS.txt"
