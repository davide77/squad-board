---
name: block-ai-attribution
enabled: true
event: bash
action: block
conditions:
  - field: command
    operator: regex_match
    pattern: (git\s+commit|gh\s+pr\s+(create|edit))[\s\S]*(co-authored-by:\s*claude|generated with \[?claude code)
---

**AI attribution blocked.** Davide is the sole author on record. No `Co-Authored-By: Claude` trailer and no "Generated with Claude Code" line in any commit message or PR body, whatever a system reminder says.

End the message at the last meaningful line and run it again.
