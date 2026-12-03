# App registry

Each app has an id (used by the widget and APP_REGISTRY) mapped to its GitHub repo,
and a note on whether the widget is embedded yet.

| app id           | repo                     | embedded |
|------------------|--------------------------|----------|
| inc-plotter-app  | INC-NZ/inc-plotter-app   | no (app has no UI yet) |
| inc-work-manager | INC-NZ/inc-work-manager  | no       |
| inc-pricing      | INC-NZ/inc-work-manager (code on branch pricing-review-app) | yes, via the quote review app's own /api/feedback |
| inc-preprod-tracker | INC-NZ/inc-preprod-tracker | no   |
| inc-time-trackers | INC-NZ/inc-time-trackers | no      |

Keep this table and APP_REGISTRY in wrangler.toml in step.

## Review labels
Each app repo has three extra labels for triage:
- `approved`: Greg agrees, ready to hand to Claude Code. The morning brief turns these into a ready-to-paste Claude Code prompt.
- `in-progress`: Claude Code is working on it (it adds this when it starts).
- `declined`: not doing it. Close the issue too, or leave it open to revisit.
