/**
 * Avisos no Slack (canal #alert-youtube-adsense-connection) por Incoming Webhook.
 * Sem SLACK_WEBHOOK_URL nada é enviado e o app segue normalmente.
 */
type Campo = [string, string];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function slackConfigurado() {
  return !!process.env.SLACK_WEBHOOK_URL;
}

export async function avisarSlack(o: { titulo: string; texto?: string; campos?: Campo[]; link?: { rotulo: string; url: string } | null }): Promise<boolean> {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return false;
  const blocks: unknown[] = [{ type: "header", text: { type: "plain_text", text: o.titulo.slice(0, 150), emoji: true } }];
  if (o.texto) blocks.push({ type: "section", text: { type: "mrkdwn", text: esc(o.texto) } });
  if (o.campos?.length) {
    // O Slack aceita até 10 campos por seção.
    for (let i = 0; i < o.campos.length; i += 10) {
      blocks.push({ type: "section", fields: o.campos.slice(i, i + 10).map(([k, v]) => ({ type: "mrkdwn", text: `*${esc(k)}*\n${esc(v || "—")}`.slice(0, 2000) })) });
    }
  }
  if (o.link) blocks.push({ type: "actions", elements: [{ type: "button", text: { type: "plain_text", text: o.link.rotulo }, url: o.link.url }] });
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: o.titulo, blocks }),
      cache: "no-store",
    });
    if (!r.ok) console.error("Falha ao avisar no Slack", r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) {
    console.error("Falha ao avisar no Slack", e);
    return false;
  }
}

/** Link absoluto para o admin, quando ADMIN_URL está definido. */
export function linkAdmin(caminho: string) {
  const base = process.env.ADMIN_URL?.replace(/\/$/, "");
  return base ? { rotulo: "Abrir no admin", url: `${base}${caminho}` } : null;
}
