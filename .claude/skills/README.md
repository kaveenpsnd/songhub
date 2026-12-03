# Design skills

Copied into the repo at a fixed version so every session uses the same rules. Update them on purpose, never automatically.

| Skill | What it does here | Source | Version | Licence |
|---|---|---|---|---|
| `web-design-guidelines` | Checks pages against 100+ interface rules: focus, labels, images, reduced motion, dark mode | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines) | commit `5a37a63` (skill 1.1.0), rules pinned to web-interface-guidelines `434b7f9` | MIT |
| `break-ui` | Stress-tests a component with realistic worst-case data: long Sinhala titles, many singers, missing credits, empty lists | [emilkowalski/skills](https://github.com/emilkowalski/skills/tree/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/break-ui) | commit `f2a50de` | MIT (`break-ui/LICENSE`) |
| `mobile-native` | Fixes phone problems: 100vh, input zoom, sticky hover, tap highlight, safe areas | [emilkowalski/skills](https://github.com/emilkowalski/skills/tree/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills/mobile-native) | commit `f2a50de` | MIT (`mobile-native/LICENSE`) |

The skill files are unchanged from upstream. `break-ui` and `mobile-native` mention sibling skills (`animate`, `review-animations`, `emil-design-eng`, `prototype`) that are deliberately not installed.

The design review agent lives in `.claude/agents/ui-reviewer.md`.

## Updating

1. Pick a new upstream commit and read the diff.
2. Copy the skill folder over the old one.
3. Update the commit in this table.
