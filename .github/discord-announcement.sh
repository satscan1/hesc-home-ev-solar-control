#!/usr/bin/env bash
# Builds the Discord webhook payload for a release announcement from a GitHub release JSON (gh api .../releases/tags/<tag>).
# House style (release notes layout): title "v<version> — <promise>", headline quote, highlights table, closing line.
# Usage: discord-announcement.sh release.json > payload.json
set -euo pipefail
rel="$1"
tag=$(jq -r .tag_name "$rel"); name=$(jq -r '.name // ""' "$rel")
url=$(jq -r .html_url "$rel"); when=$(jq -r '.published_at // empty' "$rel")
body=$(jq -r '.body // ""' "$rel" | tr -d '\r')
# Logo: the SatScan logo from the house style, copied to .github/discord/.
# Breathing version top right in the message, still version as the avatar of the post.
repo=$(cut -d/ -f4,5 <<<"$url")
raw="https://raw.githubusercontent.com/${repo}/main/.github/discord"
logo=""; avatar=""
[ -f .github/discord/satscan-logo-neon-ademend.webp ] && logo="${raw}/satscan-logo-neon-ademend.webp"
[ -f .github/discord/satscan-logo-neon.png ] && avatar="${raw}/satscan-logo-neon.png"

# Project and kind from the bold line "**<Project> · v<version> · <kind>**"; fall back to the repo name.
bold=$(grep -m1 -E '^\*\*.+ · v.+ · .+\*\*$' <<<"$body" | sed -E 's/^\*\*(.*)\*\*$/\1/' || true)
project=${bold%% · *}; [ -n "$project" ] || project=${PROJECT_NAME:-$(jq -r ".html_url" "$rel" | cut -d/ -f5)}
title="${project} ${name:-$tag}"
[[ "$name" == "$tag"* ]] || title="${project} ${tag} — ${name}"

# Headline: the quoted heading and its explanation.
head=$(grep -m1 -E '^> #+ ' <<<"$body" | sed -E 's/^> #+ //' || true)
intro=$(grep -E '^> [^#]' <<<"$body" | sed 's/^> //' | head -2 || true)
# Highlights: table rows "| icon **Label** | sentence |" become "icon **Label** · sentence".
highlights=$(grep -E '^\| .*\*\*.+\*\* *\|' <<<"$body" | sed -E 's/^\| *(.*\*\*) *\| *(.*[^ ]) *\|$/\1 · \2/' || true)

desc=""
[ -n "$head" ] && desc="**${head}**"$'\n'
[ -n "$intro" ] && desc+="${intro}"$'\n'
[ -n "$highlights" ] && desc+=$'\n'"${highlights}"$'\n'
[ -n "$desc" ] || desc="${body:0:600}"$'\n'
desc+=$'\n'"⬆ Update in HACS · [Release notes](${url})"

jq -n --arg t "${title:0:256}" --arg d "${desc:0:4000}" --arg u "$url" --arg w "$when" --arg f "${bold:-$project $tag}" --arg l "$logo" --arg a "$avatar" '{
  username: "SatScan",
  allowed_mentions: {parse: []},
  embeds: [{
    title: $t, url: $u, description: $d,
    color: 438484,
    footer: {text: ($f + "  ·  Facts, only facts matter. 🔋")}
  } + (if $w == "" then {} else {timestamp: $w} end)
    + (if $l == "" then {} else {thumbnail: {url: $l}} end)]
} + (if $a == "" then {} else {avatar_url: $a} end)'
