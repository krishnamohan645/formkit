import type { DocPage } from "./DocsView.js";

const KEY_STEP =
  "In the GetFormKit dashboard, open Account & API → API Keys, create a key, and copy it. It is shown only once.";
const WEBHOOK_STEP =
  "In the GetFormKit dashboard, open Webhooks, choose your form, paste the URL, and click Add Webhook. Save the whsec_ signing secret if you plan to verify signatures.";
const TEST_STEP =
  "Submit your form once so the tool receives a real sample. The result appears under Webhooks → deliveries, where you can also Replay it.";

/** Block ids double as deep-link targets from the Integrations page. */
export const INTEGRATION_DOC_PAGES: DocPage[] = [
  {
    id: "connect-ai",
    group: "Integrations",
    title: "Connect AI & Agents",
    summary: "Step-by-step setup for Claude, Cursor, ChatGPT, OpenAI, Gemini, and n8n.",
    blocks: [
      {
        id: "connect-claude",
        heading: "Claude Code & Desktop",
        body: "Claude connects to the GetFormKit MCP server and can list forms, create forms, read submissions, star or archive leads, and read analytics.",
        steps: [
          KEY_STEP,
          "Claude Code: run the command in the first tab, replacing the key.",
          "Claude Desktop: install Node.js, open Settings → Developer → Edit Config, and add the JSON from the second tab. It uses the mcp-remote bridge to send your API key.",
          "Fully quit and reopen Claude Desktop. In Claude Code, run /mcp to check that getformkit is connected.",
          "Try: “Summarize this week's form submissions and star the most urgent leads.”",
        ],
        tabs: [
          {
            label: "Claude Code",
            code: `claude mcp add --transport http getformkit https://api.getformkit.com/mcp \\
  --header "Authorization: Bearer gfk_live_YOUR_API_KEY"`,
          },
          {
            label: "Claude Desktop",
            code: `{
  "mcpServers": {
    "getformkit": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://api.getformkit.com/mcp",
        "--header",
        "Authorization:\${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Bearer gfk_live_YOUR_API_KEY"
      }
    }
  }
}`,
          },
        ],
      },
      {
        id: "connect-cursor",
        heading: "Cursor",
        body: "Cursor can create a form and wire its access key into your code without leaving the editor.",
        steps: [
          KEY_STEP,
          "Create ~/.cursor/mcp.json for all projects, or .cursor/mcp.json for one project, with the config below. Do not commit a file that contains your key.",
          "Open Cursor's MCP settings and check that getformkit is enabled and shows 5 tools.",
          "Try: “Create a GetFormKit contact form without Turnstile and add it to my contact page.”",
        ],
        codeLabel: "~/.cursor/mcp.json",
        code: `{
  "mcpServers": {
    "getformkit": {
      "url": "https://api.getformkit.com/mcp",
      "headers": {
        "Authorization": "Bearer gfk_live_YOUR_API_KEY"
      }
    }
  }
}`,
      },
      {
        id: "connect-openai",
        heading: "ChatGPT & OpenAI",
        body: "There are two routes. The OpenAI API connects to our MCP server directly. In the ChatGPT app, use a custom GPT with an Action: ChatGPT's own MCP connector screen accepts only OAuth or no authentication, so it cannot send a GetFormKit API key.",
        steps: [
          KEY_STEP,
          "OpenAI API: pass GetFormKit as an MCP tool, as in the first tab.",
          "ChatGPT: create a GPT, open Configure → Actions → Create new action, and paste the schema from the second tab.",
          "Under Authentication choose API Key, set the type to Bearer, and paste your gfk_live_ key.",
          "Keep the GPT private (Only me). Anyone who can use it can read your submissions.",
        ],
        tabs: [
          {
            label: "OpenAI API",
            code: `import OpenAI from "openai";

const client = new OpenAI();
const response = await client.responses.create({
  model: "YOUR_MODEL",
  tools: [
    {
      type: "mcp",
      server_label: "getformkit",
      server_url: "https://api.getformkit.com/mcp",
      authorization: process.env.GETFORMKIT_API_KEY, // gfk_live_...
      allowed_tools: ["list_forms", "list_submissions", "get_analytics"],
      require_approval: "never",
    },
  ],
  input: "Summarize my newest leads and draft a reply to each.",
});
console.log(response.output_text);`,
          },
          {
            label: "Custom GPT schema",
            code: `openapi: 3.1.0
info:
  title: GetFormKit
  version: 1.0.0
servers:
  - url: https://api.getformkit.com
paths:
  /v1/forms:
    get:
      operationId: listForms
      summary: List all forms
      responses:
        "200":
          description: Forms
  /v1/submissions:
    get:
      operationId: listSubmissions
      summary: List recent submissions with all submitted fields
      parameters:
        - name: formId
          in: query
          schema: { type: string }
        - name: status
          in: query
          schema: { type: string, enum: [inbox, spam, archived] }
        - name: limit
          in: query
          schema: { type: integer, minimum: 1, maximum: 100 }
      responses:
        "200":
          description: Submissions
  /v1/submissions/{id}:
    patch:
      operationId: updateSubmission
      summary: Star, archive, or add a note to a submission
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                status: { type: string, enum: [inbox, spam, archived] }
                starred: { type: boolean }
                internalNote: { type: string }
      responses:
        "200":
          description: Updated`,
          },
        ],
      },
      {
        id: "connect-gemini",
        heading: "Google Gemini AI",
        body: "Gemini powers built-in AI Triage: a spam score, intent, urgency from 1 to 10, a short summary, and a reply draft for each submission. It needs the AI Lead or Agency plan.",
        steps: [
          "Open Forms → Settings for your form, turn on AI Triage, and save.",
          "Submit a test message, then open it in the Inbox to see the summary, urgency, and reply draft.",
          "Self-hosting only: create a key in Google AI Studio and run the command below in apps/api. Without the key, submissions still arrive but are not triaged.",
        ],
        codeLabel: "Self-hosting only",
        code: "npx wrangler secret put GEMINI_API_KEY",
      },
      {
        id: "connect-n8n",
        heading: "n8n AI Workflows",
        body: "Start any n8n workflow, including AI agent nodes, whenever a real submission arrives.",
        steps: [
          "Add a Webhook node as the trigger and set HTTP Method to POST.",
          "Copy the Production URL and activate (publish) the workflow. The Test URL works only while the editor is listening. The URL must be public, so localhost will not work.",
          WEBHOOK_STEP,
          TEST_STEP,
          "Use the expressions below in later nodes, for example an AI Agent, HubSpot, or Gmail node.",
        ],
        codeLabel: "n8n expressions",
        code: `{{ $json.body.data.email }}
{{ $json.body.data.fields.message }}
{{ $json.body.data.aiSummary }}`,
      },
    ],
  },
  {
    id: "connect-alerts",
    group: "Integrations",
    title: "Alerts, Email & Security",
    summary: "Built-in connections for Slack, Discord, Telegram, Notion, email, and Turnstile.",
    blocks: [
      {
        id: "connect-slack",
        heading: "Slack",
        body: "Every non-spam submission is posted to one Slack channel.",
        steps: [
          "Go to api.slack.com/apps, choose Create New App → From scratch, and pick your workspace.",
          "Open Incoming Webhooks, switch it on, and click Add New Webhook to Workspace.",
          "Choose the channel, click Allow, and copy the URL. It starts with https://hooks.slack.com/services/.",
          "In GetFormKit, open Forms → Settings, paste it into Slack Incoming Webhook URL, and save.",
          "Submit your form once and check the channel.",
        ],
      },
      {
        id: "connect-discord",
        heading: "Discord",
        body: "Submissions arrive as formatted cards showing the sender, AI triage, and up to 10 fields.",
        steps: [
          "In Discord, open the channel's settings → Integrations → Webhooks. You need the Manage Webhooks permission.",
          "Click New Webhook, give it a name, and click Copy Webhook URL.",
          "In GetFormKit, open Forms → Settings, paste it into Discord Webhook URL, and save.",
          "Submit your form once and check the channel.",
        ],
      },
      {
        id: "connect-telegram",
        heading: "Telegram",
        body: "Get a message on your phone from your own private bot.",
        steps: [
          "In Telegram, message @BotFather, send /newbot, and copy the bot token it returns.",
          "Open your new bot and send it any message. Bots cannot message you first. For a group, add the bot to the group and send a message there.",
          "Open the URL below in a browser with your token and copy the number at message.chat.id. Group IDs start with a minus sign, so keep it.",
          "In GetFormKit, open Forms → Settings, enter the Chat ID and Bot Token, and save.",
          "Submit your form once and check Telegram.",
        ],
        codeLabel: "Find your Chat ID",
        code: "https://api.telegram.org/botYOUR_BOT_TOKEN/getUpdates",
      },
      {
        id: "connect-notion",
        heading: "Notion",
        body: "Each non-spam submission becomes a new page in your database. The subject becomes the title and the submitted fields go in the page body. To fill separate columns instead, send a webhook to Zapier, Make, or n8n and map the fields there.",
        steps: [
          "Go to notion.so/my-integrations, create an internal integration with permission to insert content, and copy its token (ntn_...).",
          "Open your Notion database as a full page. In the ••• menu choose Connections and add your integration.",
          "Copy the database link. The ID is the 32-character code before ?v=.",
          "In GetFormKit, open Forms → Settings, enter the Database ID and Integration Token, and save.",
          "Submit your form once and check the database. If nothing appears, step 2 is the usual cause.",
        ],
      },
      {
        id: "connect-email",
        heading: "Resend & Postmark",
        body: "On hosted GetFormKit, email alerts already work and you do not need an account with either provider. If you self-host, Resend sends first and Postmark takes over when Resend fails.",
        steps: [
          "Open Forms and click Verify Email, then use the link sent to your notification address. Alerts are not emailed until it is verified.",
          "To reply to visitors automatically, turn on Autoresponder in Forms → Settings (Pro plan and up).",
          "Self-hosting only: verify your sending domain in Resend, and in Postmark if you use it.",
          "Self-hosting only: run the commands below in apps/api. EMAIL_FROM must be on the domain you verified.",
        ],
        codeLabel: "Self-hosting only",
        code: `npx wrangler secret put RESEND_API_KEY
npx wrangler secret put POSTMARK_SERVER_TOKEN   # optional backup
npx wrangler secret put EMAIL_FROM              # e.g. forms@yourdomain.com`,
      },
      {
        id: "connect-turnstile",
        heading: "Cloudflare Turnstile",
        body: "Turnstile checks visitors without puzzles. When it is on, submissions without a valid token are rejected, so a form on your own site must include the widget. Hosted GetFormKit form pages add it for you.",
        steps: [
          "In the Cloudflare dashboard, open Turnstile, add a widget, and enter your website's hostname.",
          "Copy the Site Key and the Secret Key.",
          "In GetFormKit, open Forms → Settings, turn on Require a CAPTCHA, choose Cloudflare Turnstile, paste the Secret Key, and save.",
          "Add the script and widget below to your form, using your Site Key.",
          "If you don't want the widget on your page, turn the CAPTCHA off for that form. The honeypot and spam scoring still run.",
        ],
        codeLabel: "HTML",
        code: `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>

<form action="https://api.getformkit.com/submit" method="POST">
  <input type="hidden" name="access_key" value="YOUR_ACCESS_KEY" />
  <input type="email" name="email" required />
  <textarea name="message" required></textarea>
  <div class="cf-turnstile" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit">Send</button>
</form>`,
      },
    ],
  },
  {
    id: "connect-apps",
    group: "Integrations",
    title: "Apps, CRMs & Automation",
    summary: "Use webhooks to connect Zapier, Make, Google Sheets, Airtable, HubSpot, and Linear.",
    blocks: [
      {
        id: "webhook-payload",
        heading: "What GetFormKit Sends",
        body: "Every connection on this page starts from the same JSON POST. Your form's own inputs are inside data.fields. The AI values are null unless AI Triage is on.",
        codeLabel: "submission.created",
        code: `{
  "id": "SUBMISSION_ID",
  "event": "submission.created",
  "createdAt": "2026-12-23T10:00:00.000Z",
  "formId": "FORM_ID",
  "data": {
    "subject": "New lead",
    "fromName": "Jane Doe",
    "email": "jane@example.com",
    "spamScore": 0,
    "aiIntent": "lead",
    "aiUrgency": 8,
    "aiSummary": "Wants a quote for a new website.",
    "fields": {
      "name": "Jane Doe",
      "email": "jane@example.com",
      "message": "Can you send me a quote?"
    }
  }
}`,
      },
      {
        id: "connect-zapier",
        heading: "Zapier",
        body: "Send submissions to any app Zapier supports. Webhooks by Zapier is a premium app, so it needs a paid Zapier plan.",
        steps: [
          "Create a Zap, choose Webhooks by Zapier as the trigger, and select Catch Hook.",
          "Copy the webhook URL Zapier gives you.",
          WEBHOOK_STEP,
          TEST_STEP,
          "In Zapier, click Test trigger, pick the sample, and add your action. Form inputs appear with names like Data Fields Email.",
          "Publish the Zap.",
        ],
      },
      {
        id: "connect-make",
        heading: "Make",
        body: "Build visual scenarios with filters, routers, and AI steps.",
        steps: [
          "Create a scenario, add the Webhooks module, and choose Custom webhook.",
          "Click Add, name it, and copy the address. Leave Make listening for data.",
          WEBHOOK_STEP,
          TEST_STEP,
          "Once Make has learned the structure, add your next module and map values from data → fields.",
          "Save the scenario and turn it on.",
        ],
      },
      {
        id: "connect-google-sheets",
        heading: "Google Sheets",
        body: "Use Zapier or Make with a Google Sheets “Create row” or “Add a row” action, or connect directly for free with the Apps Script below.",
        steps: [
          "In your sheet, open Extensions → Apps Script, paste the script, and change SECRET to a long random value.",
          "Click Deploy → New deployment → Web app. Set Execute as to Me and Who has access to Anyone, then authorize it.",
          "Copy the web app URL ending in /exec and add ?key=YOUR_SECRET to the end.",
          WEBHOOK_STEP,
          "Submit your form once and check for a new row. After editing the script, deploy a new version for the change to take effect.",
        ],
        codeLabel: "Apps Script",
        code: `const SECRET = "CHANGE_ME";

// Stop submitted text from running as a spreadsheet formula
const safe = (v) => {
  const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /^[=+\\-@]/.test(s) ? "'" + s : s;
};

function doPost(e) {
  if (e.parameter.key !== SECRET) return ContentService.createTextOutput("Forbidden");
  const p = JSON.parse(e.postData.contents);
  const f = p.data.fields;
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([
    new Date(p.createdAt),
    safe(p.data.fromName),
    safe(p.data.email),
    safe(f.message), // change or add your own field names
  ]);
  return ContentService.createTextOutput("ok");
}`,
      },
      {
        id: "connect-airtable",
        heading: "Airtable",
        body: "Airtable can receive the webhook itself, so you don't need Zapier or Make.",
        steps: [
          "In your base, open Automations, create one, and choose the trigger When webhook received.",
          "Copy the webhook URL.",
          WEBHOOK_STEP,
          TEST_STEP,
          "In Airtable, test the trigger so it loads the sample, then add the action Create record.",
          "Choose your table, map values from data → fields to your columns, and turn the automation on.",
        ],
      },
      {
        id: "connect-hubspot",
        heading: "HubSpot",
        body: "Create or update a contact, and optionally a deal, from each submission. This runs through Zapier, Make, or n8n.",
        steps: [
          "Set up the trigger by following the Zapier, Make, or n8n guide.",
          "Add a HubSpot step, sign in, and choose Create or Update Contact. Updating avoids duplicates when someone submits twice.",
          "Map Email to data.email, and map name, phone, and company from data.fields.",
          "Optional: add a Create Deal step and associate it with the contact from the previous step.",
          "Test it, check the contact in HubSpot, and turn the workflow on.",
        ],
      },
      {
        id: "connect-linear",
        heading: "Linear",
        body: "Turn bug reports and feedback into Linear issues. This runs through Zapier, Make, or n8n.",
        steps: [
          "Set up the trigger by following the Zapier, Make, or n8n guide.",
          "Add a Linear step, sign in, and choose Create Issue.",
          "Choose the team. Map the title to data.subject and the description to data.fields.message.",
          "Optional: with AI Triage on, add a filter so only submissions where data.aiIntent is support create issues.",
          "Test it, check the issue in Linear, and turn the workflow on.",
        ],
      },
    ],
  },
];
