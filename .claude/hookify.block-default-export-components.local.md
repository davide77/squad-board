---
name: block-default-export-components
enabled: true
event: file
action: block
conditions:
  - field: file_path
    operator: regex_match
    pattern: ^(?!.*\.stories\.tsx$).*/src/components/.*\.tsx?$
  - field: content
    operator: regex_match
    pattern: \bexport\s+default\b
---

**Default export in `src/components/`.** Components use named function exports. Only App Router files (`page.tsx`, `layout.tsx`, `error.tsx` and the like) default export, and those live in `src/app/`.

Storybook files (`*.stories.tsx`) are exempt, because `export default meta` is how Storybook reads them.
