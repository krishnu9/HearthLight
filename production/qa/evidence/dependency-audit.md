# Dependency / Isolation Audit — HearthLight Godot v0.1.0

Date: 2026-12-03.

## Scans

| Check | Command | Result |
|---|---|---|
| Browser/asset files in `godot/` | `find godot -type f \( -name '*.ts' -o -name '*.js' -o -name '*.html' -o -name '*.css' -o -name '*.png' -o -name '*.jpg' -o -name '*.webp' -o -name '*.wav' -o -name '*.mp3' -o -name '*.ogg' \)` | **none** |
| Addons / node_modules | `find godot -type d \( -name node_modules -o -name addons \)` | **none** |
| Network / API use | `grep -rnE 'HTTPRequest\|https?://\|npm \|node_modules' godot/src godot/scenes godot/ui godot/tests` | **none** |
| JS build untouched | `git status --short -- src assets dist index.html package.json tests docs/REVIEW.md` | **empty** |

`godot/` contains only GDScript, `.tscn`, the generated `icon.svg`, and Godot
`.godot/` cache/metadata. The only image/vector file is `godot/icon.svg`
(original placeholder).

## Verdict

**PASS** — the Godot build is self-contained, has no browser/JS/TS/CSS, no
third-party addons, no npm, and no network dependency.
