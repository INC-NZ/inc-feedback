# inc-feedback

Shared bug-report and suggestion service for all INC micro apps.

A tiny drop-in widget adds a **Feedback** button to any app. Submissions go to a
single Cloudflare Worker, which files them as **GitHub issues** in that app's repo
(labelled `bug` or `suggestion`), and optionally pings a Teams channel.

    [micro app] --(widget)--> [inc-feedback Worker] --> GitHub issue in the app's repo
                                                   \--> (optional) Teams channel

Build it once, embed it everywhere. Each app adds a two-line script include and
passes its own app id; the Worker maps the id to the right repo.

## Layout
    worker/   Cloudflare Worker (the endpoint) + wrangler.toml
    widget/   inc-feedback.js - the embeddable button + form, no dependencies
    docs/     SETUP.md (deploy + embed) and app-registry.md (app -> repo map)

## Why GitHub Issues
Feedback lands next to the code, is triageable, and the fix links back to the issue.
Staff never see GitHub - they only see the widget. (A central database instead of
Issues is possible; see docs/SETUP.md for when that would make sense.)

## Status
- [x] Worker (creates issues, optional Teams ping)
- [x] Widget (floating button, bug/suggestion form, auto-captures page/user/version)
- [x] Deployed to Cloudflare + secrets set (see docs/SETUP.md)
- [x] Live in the quote review app (inc-pricing, filed to inc-work-manager)
- [ ] Teams ping (needs a Teams Workflows webhook, see docs/SETUP.md)
- [ ] Embedded in inc-plotter-app once it has a UI, then the other apps
