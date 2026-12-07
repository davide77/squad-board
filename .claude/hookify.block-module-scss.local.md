---
name: block-module-scss
enabled: true
event: file
action: block
conditions:
  - field: file_path
    operator: regex_match
    pattern: \.module\.scss$
---

**No `.module.scss` files.** Components are styled with utility classes in the JSX. What a class genuinely cannot express goes in a global BEM file, `src/styles/components/_kebab-name.scss`, registered with `@forward` in `src/styles/components/_index.scss`.

Work the decision ladder: utility class first, then extend the token map, then the global component file.
