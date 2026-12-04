import nodemailer, { type Transporter } from 'nodemailer';
import type { Logger } from 'pino';
import type { Config } from '../config/env.js';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send: (message: MailMessage) => Promise<void>;
  /**
   * Development only: the latest messages that would have been sent, so e-mail links can be
   * opened without a mail account. Present only when no SMTP server is configured.
   */
  outbox?: OutboxMessage[];
}

export interface OutboxMessage extends Omit<MailMessage, 'html'> {
  sentAt: string;
}

/** The development outbox keeps this many messages, newest first. */
export const OUTBOX_SIZE = 50;

type TransportFactory = (options: {
  host: string;
  port: number;
  secure: boolean;
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
  auth?: { user: string; pass: string };
}) => Pick<Transporter, 'sendMail'>;

/** Brevo's endpoint for sending one e-mail over HTTPS. */
export const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';

/** How long a mail server may take before delivery is given up (and logged). */
export const MAIL_TIMEOUT_MS = 10_000;

/** "Sabaq <hello@example.com>" → its name and address. */
export function parseSender(from: string): { name?: string; email: string } {
  const match = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(from);
  if (!match) return { email: from.trim() };
  const [, name = '', email = ''] = match;
  return name ? { name, email: email.trim() } : { email: email.trim() };
}

/**
 * Sends e-mail through Brevo's HTTPS API when a key is set (hosts such as Render's free plan
 * block the SMTP ports), otherwise through SMTP. Without either, which is only allowed outside
 * production, messages are written to the log so links can be opened locally.
 */
export function createMailer(
  config: Pick<Config, 'mail'>,
  logger: Logger,
  createTransport: TransportFactory = (options) => nodemailer.createTransport(options),
  fetchImpl: typeof fetch = fetch,
): Mailer {
  const { from, smtp, brevoApiKey } = config.mail;
  if (brevoApiKey) {
    const sender = parseSender(from);
    return {
      send: async ({ to, subject, text, html }) => {
        const response = await fetchImpl(BREVO_SEND_URL, {
          method: 'POST',
          headers: {
            'api-key': brevoApiKey,
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            sender,
            to: [{ email: to }],
            subject,
            textContent: text,
            htmlContent: html,
          }),
          signal: AbortSignal.timeout(MAIL_TIMEOUT_MS),
        });
        if (!response.ok) {
          const detail = (await response.text()).slice(0, 300);
          throw new Error(`Brevo refused the e-mail (${response.status}): ${detail}`);
        }
      },
    };
  }
  if (!smtp) {
    const outbox: OutboxMessage[] = [];
    return {
      outbox,
      send: async ({ to, subject, text }) => {
        outbox.unshift({ to, subject, text, sentAt: new Date().toISOString() });
        outbox.splice(OUTBOX_SIZE);
        logger.info({ mail: { to, subject, text } }, 'E-mail written to the log (no SMTP server)');
      },
    };
  }
  const transport = createTransport({
    host: smtp.host,
    port: smtp.port,
    // Port 465 uses TLS from the start; other ports upgrade with STARTTLS.
    secure: smtp.port === 465,
    connectionTimeout: MAIL_TIMEOUT_MS,
    greetingTimeout: MAIL_TIMEOUT_MS,
    socketTimeout: MAIL_TIMEOUT_MS,
    ...(smtp.user && smtp.pass && { auth: { user: smtp.user, pass: smtp.pass } }),
  });
  return {
    send: async (message) => {
      await transport.sendMail({ from, ...message });
    },
  };
}
