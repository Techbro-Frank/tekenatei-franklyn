import { Inject, Injectable, Logger } from '@nestjs/common';
import { asc } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { users } from '../db/schema.js';

export interface Mail {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/**
 * Sends email to the owner through Resend (https://resend.com). Needs
 * RESEND_API_KEY; MAIL_FROM is the sender (a verified domain address) and
 * MAIL_TO overrides the recipient, which is otherwise the owner's login email.
 */
@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);
  constructor(@Inject(DB) private readonly db: Database) {}

  get configured() {
    return !!process.env.RESEND_API_KEY;
  }

  get from() {
    return process.env.MAIL_FROM || 'The Office <onboarding@resend.dev>';
  }

  async recipient() {
    if (process.env.MAIL_TO) return process.env.MAIL_TO;
    const [owner] = await this.db.select({ email: users.email }).from(users).orderBy(asc(users.createdAt)).limit(1);
    return owner?.email ?? null;
  }

  /** Sends one email to the owner. Returns false (and logs why) if it couldn't. */
  async send(mail: Mail): Promise<boolean> {
    if (!this.configured) return false;
    const to = await this.recipient();
    if (!to) return false;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: this.from, to: [to], subject: mail.subject, html: mail.html, text: mail.text, reply_to: mail.replyTo }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        this.log.warn(`Resend refused the email (${res.status}): ${(await res.text()).slice(0, 300)}`);
        return false;
      }
      return true;
    } catch (err) {
      this.log.warn(`Email failed: ${(err as Error).message}`);
      return false;
    }
  }
}

/** Escapes text for use inside email HTML. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Wraps email content in a simple, readable layout. */
export function layout(title: string, body: string) {
  const site = process.env.SITE_URL ?? 'https://tekenateifranklyn.tech';
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="margin:0 0 12px;font-size:12px;letter-spacing:.15em;text-transform:uppercase;color:#71717a">The Office</p>
<div style="background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:24px">
<h1 style="margin:0 0 16px;font-size:20px">${esc(title)}</h1>${body}
</div>
<p style="margin:16px 0 0;font-size:12px;color:#71717a"><a href="${site}/office" style="color:#71717a">Open The Office</a></p>
</div></body></html>`;
}
