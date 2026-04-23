import { db, notificationsTable, emailTemplatesTable, emailLogTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

type NotifPayload = {
  title: string;
  message: string;
  type: string;
  projectId?: number;
  projectName?: string;
};

export async function sendNotification(userId: number, payload: NotifPayload): Promise<void> {
  await db.insert(notificationsTable).values({
    userId,
    title: payload.title,
    message: payload.message,
    type: payload.type,
    projectId: payload.projectId ?? null,
    projectName: payload.projectName ?? null,
  });
}

function renderTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

export async function sendEmail(opts: {
  toUserId?: number | null;
  toEmail?: string | null;
  templateCode: string;
  vars: Record<string, string>;
}): Promise<void> {
  let toEmail = opts.toEmail ?? null;
  if (!toEmail && opts.toUserId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, opts.toUserId));
    toEmail = u?.email ?? null;
  }
  if (!toEmail) return;

  const [tpl] = await db.select().from(emailTemplatesTable).where(eq(emailTemplatesTable.code, opts.templateCode));
  if (!tpl) {
    await db.insert(emailLogTable).values({
      toUserId: opts.toUserId ?? null,
      toEmail,
      templateCode: opts.templateCode,
      subject: `[Template missing: ${opts.templateCode}]`,
      body: JSON.stringify(opts.vars),
      status: "error",
      errorMessage: `Template ${opts.templateCode} not found`,
    });
    return;
  }

  const subject = renderTemplate(tpl.subject, opts.vars);
  const body = renderTemplate(tpl.body, opts.vars);

  // In dev, we just log to email_log table. Production would call SMTP / nodemailer.
  await db.insert(emailLogTable).values({
    toUserId: opts.toUserId ?? null,
    toEmail,
    templateCode: opts.templateCode,
    subject,
    body,
    status: "sent",
  });
}
