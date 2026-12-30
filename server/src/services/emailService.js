import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const tx = getTransporter();
  if (!tx) {
    console.log(`[Rideconnect Email Preview] To: ${to} | Subject: ${subject}\n${text || html.replace(/<[^>]+>/g, ' ').slice(0, 260)}`);
    return { sent: true, mode: 'preview' };
  }
  const info = await tx.sendMail({
    from: env.SMTP_FROM,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]+>/g, ' '),
  });
  return { sent: true, mode: 'smtp', messageId: info.messageId };
}

export function buildVerificationEmail(name, verifyUrl) {
  return `
    <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:28px;background:#FAFAF6;border-radius:16px;border:1px solid #E8EDE9;">
      <h2 style="color:#267A61;margin:0 0 8px;">Welcome to Rideconnect, ${name}!</h2>
      <p style="color:#252D2A;line-height:1.6;">Share Routes. Share Costs. Travel Together.</p>
      <p style="color:#777F7B;line-height:1.6;">Please verify your email address to unlock trusted communities, instant ride updates, and full booking features.</p>
      <a href="${verifyUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#267A61;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;">Verify Email</a>
      <p style="color:#777F7B;font-size:12px;">If you did not create this account, you can safely ignore this email.</p>
    </div>
  `;
}

export function buildResetEmail(name, resetUrl) {
  return `
    <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:28px;background:#FAFAF6;border-radius:16px;border:1px solid #E8EDE9;">
      <h2 style="color:#267A61;margin:0 0 8px;">Reset your Rideconnect password</h2>
      <p style="color:#252D2A;line-height:1.6;">Hi ${name}, we received a request to reset your password.</p>
      <a href="${resetUrl}" style="display:inline-block;margin:16px 0;padding:12px 24px;background:#FF9B70;color:#252D2A;text-decoration:none;border-radius:10px;font-weight:600;">Reset Password</a>
      <p style="color:#777F7B;font-size:12px;">This link expires in 30 minutes.</p>
    </div>
  `;
}
