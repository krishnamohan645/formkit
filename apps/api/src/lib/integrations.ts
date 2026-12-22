export interface AlertMessage {
  formName: string;
  subject: string | null;
  fromName: string | null;
  replyToEmail: string | null;
  aiIntent: string | null;
  aiUrgency: number | null;
  aiSummary: string | null;
  data: Record<string, unknown>;
}

function buildPlainAlert(msg: AlertMessage): string {
  const header = msg.subject || `New submission: ${msg.formName}`;
  const intent = msg.aiIntent
    ? ` [${msg.aiIntent.toUpperCase()}${msg.aiUrgency ? ` ${msg.aiUrgency}/10` : ""}]`
    : "";
  const lines = [
    `${header}${intent}`,
    `Form: ${msg.formName}`,
    msg.fromName || msg.replyToEmail
      ? `From: ${msg.fromName ?? "Anonymous"} <${msg.replyToEmail ?? "no-email"}>`
      : null,
    msg.aiSummary ? `Summary: ${msg.aiSummary}` : null,
    "",
    ...Object.entries(msg.data)
      .slice(0, 10)
      .map(([k, v]) => `${k}: ${String(v ?? "").slice(0, 300)}`),
  ].filter((l): l is string => l !== null);

  return lines.join("\n").slice(0, 3500);
}

export async function sendSlackAlert(webhookUrl: string, msg: AlertMessage): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: buildPlainAlert(msg) }),
    });
    return res.ok;
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "slack.alert_failed", error: String(err) }));
    return false;
  }
}

export async function sendDiscordAlert(webhookUrl: string, msg: AlertMessage): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: buildPlainAlert(msg).slice(0, 1950) }),
    });
    return res.ok;
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "discord.alert_failed", error: String(err) }));
    return false;
  }
}

export async function sendTelegramAlert(
  botToken: string,
  chatId: string,
  msg: AlertMessage
): Promise<boolean> {
  try {
    const url = `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: buildPlainAlert(msg) }),
    });
    return res.ok;
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "telegram.alert_failed", error: String(err) }));
    return false;
  }
}

export async function sendNotionPage(
  notionApiKey: string,
  databaseId: string,
  msg: AlertMessage
): Promise<boolean> {
  try {
    const cleanDbId = databaseId.replace(/[^a-fA-F0-9-]/g, "");
    if (!cleanDbId) return false;
    const titleText = (msg.subject || `Submission from ${msg.fromName || msg.replyToEmail || "Anonymous"}`).slice(0, 200);
    const details = buildPlainAlert(msg).slice(0, 1900);

    const res = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        authorization: `Bearer ${notionApiKey}`,
        "content-type": "application/json",
        "notion-version": "2022-06-28",
      },
      body: JSON.stringify({
        parent: { database_id: cleanDbId },
        properties: {
          Name: {
            title: [{ text: { content: titleText } }],
          },
        },
        children: [
          {
            object: "block",
            type: "paragraph",
            paragraph: {
              rich_text: [{ type: "text", text: { content: details } }],
            },
          },
        ],
      }),
    });
    if (!res.ok) {
      const body = (await res.text()).slice(0, 250);
      console.error(JSON.stringify({ level: "warn", event: "notion.sync_failed", status: res.status, body }));
      return false;
    }
    return true;
  } catch (err) {
    console.error(JSON.stringify({ level: "error", event: "notion.sync_exception", error: String(err) }));
    return false;
  }
}

export function escapeCsvCell(value: unknown): string {
  const str = typeof value === "string" ? value : JSON.stringify(value ?? "");
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const clean = neutralized.replace(/"/g, '""');
  return `"${clean}"`;
}

export function submissionsToCsv(
  rows: Array<{
    id: string;
    formName: string;
    status: string;
    subject: string;
    fromName: string;
    replyToEmail: string;
    spamScore: number;
    aiIntent: string | null;
    aiUrgency: number | null;
    createdAt: string;
    data: Record<string, unknown>;
  }>
): string {
  const header = [
    "id",
    "formName",
    "status",
    "subject",
    "fromName",
    "replyToEmail",
    "spamScore",
    "aiIntent",
    "aiUrgency",
    "createdAt",
    "payload",
  ].join(",");

  const lines = rows.map((r) =>
    [
      r.id,
      r.formName,
      r.status,
      r.subject,
      r.fromName,
      r.replyToEmail,
      r.spamScore,
      r.aiIntent ?? "",
      r.aiUrgency ?? "",
      r.createdAt,
      r.data,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [header, ...lines].join("\n");
}
