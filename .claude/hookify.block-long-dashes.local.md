---
name: block-long-dashes
enabled: true
event: file
action: block
conditions:
  - field: content
    operator: regex_match
    pattern: [—–]
---

**Long dash blocked.** CLAUDE.md bans em-dashes (U+2014) and en-dashes (U+2013) in every file.

- Parenthetical break: hyphen with spaces, `The trial is free - come along before you decide.`
- Range or score: plain hyphen, `4-3-3`, `9-11 year olds`.
- Or rewrite so no dash is needed.

Only exception: a regex character class that deliberately matches an en-dash when parsing third-party HTML. If that is what this is, set `enabled: false` on this rule for the one edit and say so.
