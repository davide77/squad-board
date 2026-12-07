---
name: block-legacy-react
enabled: true
event: file
action: block
conditions:
  - field: file_path
    operator: regex_match
    pattern: \.tsx?$
  - field: content
    operator: regex_match
    pattern: \bforwardRef\b|\bReact\.FC\b|:\s*FC<
---

**Legacy React pattern.** This is React 19.2: no `forwardRef` (ref is an ordinary prop, extend `ComponentPropsWithRef<"button">` as `Button.tsx` does) and no `React.FC` (props are a local `interface` with `readonly` fields, destructured in the signature).
