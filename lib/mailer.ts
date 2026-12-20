export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export interface EmailSendResult {
  success: boolean;
  mode: 'LIVE_RESEND' | 'SANDBOX_READY';
  id?: string;
  message: string;
}

export function isMailerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Pluggable transactional email sender powered by Resend REST API.
 * Automatically operates in SANDBOX_READY mode until RESEND_API_KEY & EMAIL_FROM are configured.
 */
export async function sendBrandedEmail(payload: EmailPayload): Promise<EmailSendResult> {
  if (!isMailerConfigured()) {
    return {
      success: true,
      mode: 'SANDBOX_READY',
      message: 'Email queued in sandbox mode — set RESEND_API_KEY & EMAIL_FROM to enable live delivery.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { success: false, mode: 'LIVE_RESEND', message: errText };
    }

    const data = await res.json();
    return {
      success: true,
      mode: 'LIVE_RESEND',
      id: data?.id,
      message: 'Email delivered via Resend',
    };
  } catch (error: any) {
    return {
      success: false,
      mode: 'LIVE_RESEND',
      message: error.message || 'Email delivery failed',
    };
  }
}

export function buildVisionEmailHtml(params: {
  title: string;
  body: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background:#030B1E;font-family:Cairo,Arial,sans-serif;color:#F8FAFC;">
  <div style="max-width:560px;margin:0 auto;background:#07193C;border:1px solid #38BDF844;border-radius:20px;padding:28px;">
    <div style="font-size:20px;font-weight:900;color:#FFFFFF;margin-bottom:16px;">
      VISION <span style="color:#FBBF24;">SHIPPING</span>
    </div>
    <h2 style="margin:0 0 12px;font-size:18px;color:#FDE68A;">${params.title}</h2>
    <div style="font-size:14px;line-height:1.8;color:#E2E8F0;">${params.body}</div>
    ${
      params.ctaUrl && params.ctaLabel
        ? `<a href="${params.ctaUrl}" style="display:inline-block;margin-top:20px;padding:12px 24px;border-radius:12px;background:#FBBF24;color:#030B1E;font-weight:900;text-decoration:none;font-size:13px;">${params.ctaLabel}</a>`
        : ''
    }
    <div style="margin-top:24px;padding-top:14px;border-top:1px solid #ffffff22;font-size:11px;color:#94A3B8;">
      VISION SHIPPING & TRADE • China ➔ Egypt • Saudi Arabia • UAE
    </div>
  </div>
</body>
</html>`;
}
