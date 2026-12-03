/**
 * INC feedback Worker (Cloudflare)
 * Receives feedback from the INC micro-app widget and files it as a GitHub issue
 * in the matching app repo. Optional Teams ping.
 *
 * Secrets (wrangler secret put <NAME>):
 *   GITHUB_TOKEN    fine-grained PAT, "Issues: Read and write" on the INC-NZ app repos
 *   FEEDBACK_KEY    shared key the widget sends in the x-feedback-key header
 *   TEAMS_WEBHOOK   optional Teams Workflows webhook URL (leave unset = no Teams ping)
 * Vars ([vars] in wrangler.toml):
 *   APP_REGISTRY    JSON string: { "<app-id>": "owner/repo", ... }
 *   ALLOWED_ORIGINS comma-separated origins allowed to call this Worker
 */

const JSON_HEADERS = { "content-type": "application/json" };

function cors(origin, allowed) {
  const ok = !allowed.length || allowed.includes(origin);
  return {
    "access-control-allow-origin": ok ? (origin || "*") : "null",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type, x-feedback-key",
    "access-control-max-age": "86400",
  };
}
const json = (obj, status, extra) =>
  new Response(JSON.stringify(obj), { status, headers: { ...JSON_HEADERS, ...(extra || {}) } });
const safeParse = (s) => { try { return JSON.parse(s); } catch { return null; } };

// Teams Workflows webhooks ("Send webhook alerts to a channel") only post Adaptive Cards
// sent as message attachments. The old {text} payload of retired Incoming Webhooks posts nothing.
function teamsCard({ kind, app, user, summary, number, link }) {
  const body = [
    { type: "TextBlock", text: `New ${kind} on ${app}`, weight: "Bolder", wrap: true },
    { type: "TextBlock", text: String(summary).slice(0, 300), wrap: true },
  ];
  if (user) body.push({ type: "TextBlock", text: `From ${user}`, isSubtle: true, spacing: "Small", wrap: true });
  return {
    type: "message",
    attachments: [{
      contentType: "application/vnd.microsoft.card.adaptive",
      contentUrl: null,
      content: {
        $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
        type: "AdaptiveCard",
        version: "1.4",
        body,
        actions: [{ type: "Action.OpenUrl", title: `Open #${number}`, url: link }],
      },
    }],
  };
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const ch = cors(origin, allowed);

    if (request.method === "OPTIONS") return new Response(null, { headers: ch });
    if (request.method !== "POST") return json({ ok: false, error: "not found" }, 404, ch);
    // Browsers always send Origin on these posts. A call with none comes from another
    // server (an app passing feedback on from its own Worker), and the key still guards it.
    if (allowed.length && origin && !allowed.includes(origin)) return json({ ok: false, error: "origin not allowed" }, 403, ch);
    if (request.headers.get("x-feedback-key") !== env.FEEDBACK_KEY) return json({ ok: false, error: "bad key" }, 401, ch);

    const body = await request.json().catch(() => null);
    if (!body) return json({ ok: false, error: "bad json" }, 400, ch);
    const { app, type, title, message, user, url, version, meta } = body;
    if (!app || !message) return json({ ok: false, error: "app and message required" }, 400, ch);

    const repo = (safeParse(env.APP_REGISTRY) || {})[app];
    if (!repo) return json({ ok: false, error: `unknown app '${app}'` }, 400, ch);

    const kind = type === "bug" ? "bug" : "suggestion";
    const issueTitle = `[${kind}] ${(title || message).slice(0, 70)}`;
    const issueBody = [
      message, "", "---",
      `- app: ${app}`,
      `- type: ${kind}`,
      user ? `- from: ${user}` : null,
      url ? `- page: ${url}` : null,
      version ? `- version: ${version}` : null,
      meta ? "- meta: `" + JSON.stringify(meta) + "`" : null,
      `- submitted: ${new Date().toISOString()}`,
    ].filter(Boolean).join("\n");

    const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "user-agent": "inc-feedback-worker",
        "content-type": "application/json",
      },
      body: JSON.stringify({ title: issueTitle, body: issueBody, labels: [kind] }),
    });
    if (!ghRes.ok) {
      return json({ ok: false, error: "github error", status: ghRes.status, detail: await ghRes.text() }, 502, ch);
    }
    const issue = await ghRes.json();

    if (env.TEAMS_WEBHOOK) {
      const card = teamsCard({ kind, app, user, summary: title || message, number: issue.number, link: issue.html_url });
      ctx.waitUntil(fetch(env.TEAMS_WEBHOOK, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(card) }).catch(() => {}));
    }
    return json({ ok: true, issue_url: issue.html_url, number: issue.number }, 200, ch);
  },
};
