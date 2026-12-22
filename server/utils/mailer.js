import nodemailer from 'nodemailer';

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = (process.env.SMTP_FROM || process.env.SMTP_USER || '').trim();
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (!host || !user || !pass || !from) {
    return null;
  }

  return { host, port, user, pass, from, secure };
}

export function isSmtpConfigured() {
  return Boolean(getSmtpConfig());
}

export async function sendTeamInvitationEmail({
  toEmail,
  toName,
  companyName,
  inviterName,
  role,
  inviteUrl,
  expiresAt,
}) {
  const cfg = getSmtpConfig();
  if (!cfg) {
    return {
      ok: false,
      configured: false,
      error: 'SMTP email provider is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM.',
    };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    tls: {
      rejectUnauthorized: process.env.SMTP_ALLOW_SELF_SIGNED !== 'true',
    },
  });

  try {
    await transporter.verify();
  } catch (err) {
    console.error('[Mailer] SMTP verification failed:', err.message);
    return {
      ok: false,
      configured: true,
      error: `SMTP authentication or connection failed: ${err.message}`,
    };
  }

  const expiryText = new Date(expiresAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0F172A; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #1E1B4B;">You're invited to join ${companyName} on JobNest</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #334155;">
        Hi ${toName},<br/><br/>
        <strong>${inviterName}</strong> has invited you to join <strong>${companyName}</strong> as a <strong>${role}</strong>.
      </p>
      <div style="margin: 24px 0;">
        <a href="${inviteUrl}" style="display: inline-block; background: #4338CA; color: #FFFFFF; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600; font-size: 14px;">
          Accept Invitation &amp; Set Up Account
        </a>
      </div>
      <p style="font-size: 13px; color: #64748B; line-height: 1.5;">
        This invitation link is valid until <strong>${expiryText}</strong> and is intended only for <strong>${toEmail}</strong>.
      </p>
      <hr style="border: none; border-top: 1px solid #E2E8F0; margin: 20px 0;" />
      <p style="font-size: 12px; color: #94A3B8; margin: 0;">
        If you did not expect this invitation, you can safely ignore this email.
      </p>
    </div>
  `;

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to: toEmail,
      subject: `Invitation to join ${companyName} on JobNest (${role})`,
      html,
      text: `Hi ${toName},\n\n${inviterName} has invited you to join ${companyName} as a ${role}.\n\nAccept your invitation here: ${inviteUrl}\n\nThis link expires on ${expiryText}.`,
    });

    return {
      ok: true,
      configured: true,
      messageId: info.messageId,
    };
  } catch (err) {
    console.error('[Mailer] Failed to send invitation email:', err.message);
    return {
      ok: false,
      configured: true,
      error: `Email delivery failed: ${err.message}`,
    };
  }
}
