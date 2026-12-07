---
name: block-long-dashes-in-git
enabled: true
event: bash
action: block
conditions:
  - field: command
    operator: regex_match
    pattern: (git\s+commit|gh\s+pr\s+(create|edit))[\s\S]*[—–]
---

**Long dash in a commit message or PR body.** CLAUDE.md bans em-dashes and en-dashes in commit messages and PR descriptions too. Use a hyphen with spaces, or rewrite.
