---
name: warn-inline-style
enabled: true
event: file
action: warn
conditions:
  - field: file_path
    operator: regex_match
    pattern: ^(?!.*/src/app/(icon|apple-icon|opengraph-image|twitter-image)\.tsx$).*\.tsx$
  - field: content
    operator: regex_match
    pattern: style=\{\{(?!\s*["']--)
---

**Inline `style` prop.** CLAUDE.md allows only two kinds:

1. framer-motion values, `style={{ y }}` where `y` is a `MotionValue`.
2. Per-instance custom properties read by the SCSS, `style={{ "--x": ... } as CSSProperties}`.

Anything else (layout, spacing, sizing, opacity, type) is a utility class. If this is case 1, carry on.
