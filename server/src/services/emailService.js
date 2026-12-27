import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.nodeEnv !== 'test') {
      console.info(`[Email Dev Fallback] To: ${to} | Subject: ${subject}\n${text}`);
    }
    return { delivered: false, fallback: true };
  }

  await mailer.sendMail({
    from: env.smtpFrom,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, fallback: false };
}
