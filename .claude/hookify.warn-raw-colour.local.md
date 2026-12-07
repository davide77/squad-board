---
name: warn-raw-colour
enabled: true
event: file
action: warn
conditions:
  - field: file_path
    operator: regex_match
    pattern: /src/styles/(?!abstracts/).*\.scss$
  - field: content
    operator: regex_match
    pattern: (?<![\w&-])#[0-9a-f]{3,8}\b|\brgba?\(
---

**Raw colour in SCSS.** Colours go through accessors: `color(name)` for a map value, `tint(kit, 13%)` for a translucent kit tint (kit colours are custom properties, so never `rgba()`). A colour that is not in `$theme-colors` is added to the map in `src/styles/abstracts/_colors.scss` first, and must mirror `brand.md`.
