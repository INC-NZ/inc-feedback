# Setup

## 1. GitHub token
Create a fine-grained Personal Access Token (GitHub > Settings > Developer settings):
- Resource owner: INC-NZ
- Repository access: the app repos you want feedback filed into (start with inc-plotter-app)
- Permissions: **Issues: Read and write**
Copy the token.

## 2. Deploy the Worker
    cd worker
    npm i -g wrangler        # if not installed
    wrangler login
    # edit wrangler.toml: set ALLOWED_ORIGINS to the real app origin(s),
    # and APP_REGISTRY to map each app id to its repo.
    wrangler secret put GITHUB_TOKEN      # paste the PAT
    wrangler secret put FEEDBACK_KEY      # any long random string; the widget sends this
    wrangler secret put TEAMS_WEBHOOK     # optional; skip to disable Teams pings (see 2b)
    wrangler deploy
Note the deployed URL, e.g. https://inc-feedback.<subdomain>.workers.dev
The widget posts to `<that URL>/feedback`.

## 2b. Teams ping (optional)
Teams retired the old Incoming Webhook connector, so use a Workflows webhook:
1. In Teams, open the channel the pings should go to, click the channel's ... menu > Workflows.
2. Pick "Send webhook alerts to a channel", name it "INC app feedback", Next, check the team
   and channel, Add workflow.
3. Copy the URL it shows, then from the worker folder:
       wrangler secret put TEAMS_WEBHOOK     # paste the URL
       wrangler deploy
4. Send a test from the app's Feedback button. The card shows the app, the summary, who sent it,
   and an "Open #N" button to the GitHub issue.
The Worker sends an Adaptive Card because that is the only payload a Workflows webhook posts.

## 3. Embed in an app
Add once, near the end of the app's HTML:
    <script src="https://.../inc-feedback.js"
            data-endpoint="https://inc-feedback.<subdomain>.workers.dev/feedback"
            data-app="inc-plotter-app"
            data-key="<FEEDBACK_KEY>"
            data-user="greg"></script>
- `data-app` must match a key in APP_REGISTRY.
- `data-user` is optional; set it from the app's logged-in user if there is one.
- App version: add `<meta name="app-version" content="...">` or pass `data-version`.

## 4. Add another app
1. Add its origin to ALLOWED_ORIGINS and its id->repo to APP_REGISTRY in wrangler.toml, redeploy.
2. Add the token's repository access to that repo.
3. Add the script include to that app.

## When a database would be better than Issues
If non-GitHub staff need to manage the backlog themselves, swap the Worker's GitHub
call for a write to Cloudflare D1 and add a small admin page. You lose the automatic
link between feedback and the commit that fixes it, so only do this if that matters.
