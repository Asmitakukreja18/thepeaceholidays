import nodemailer from "nodemailer";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildEmailContent(record) {
  const toEmail = process.env.NOTIFY_EMAIL || "info@thepeaceholidays.com";
  const subject = `[The Peace Holidays] New ${record.source === "visa-enquiry" ? "Visa" : "Travel"} Enquiry ${record.referenceCode} — ${record.customerName}`;

  const lines = [
    `New Enquiry Received — The Peace Holidays`,
    `Reference: ${record.referenceCode}`,
    `Source: ${record.source}`,
    `Name: ${record.customerName}`,
    `Phone / WhatsApp: ${record.phone}`,
    `Email: ${record.email}`,
    record.destination ? `Destination: ${record.destination}` : "",
    record.travelDates ? `Travel Dates: ${record.travelDates}` : "",
    `Travelers (Adults): ${record.adults}`,
    record.budgetRange ? `Budget Range: ${record.budgetRange}` : "",
    record.visaType ? `Visa Purpose: ${record.visaType}` : "",
    record.packageSlug ? `Package: ${record.packageSlug}` : "",
    record.notes ? `Notes: ${record.notes}` : "",
    `Submitted At: ${record.createdAt}`,
  ].filter(Boolean);

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e5dcc5;border-radius:12px;overflow:hidden;background:#fffcf4;">
      <div style="background:#0b2c42;color:#fffcf4;padding:18px 22px;border-bottom:3px solid #eaa323;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#eaa323;font-weight:700;">The Peace Holidays &middot; Lead Notification</div>
        <h2 style="margin:6px 0 0;font-size:20px;">New Query: ${esc(record.referenceCode)}</h2>
      </div>
      <div style="padding:20px 22px;color:#0f293d;font-size:14px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:6px 0;color:#4c6477;width:150px;"><strong>Full Name</strong></td><td style="padding:6px 0;">${esc(record.customerName)}</td></tr>
          <tr><td style="padding:6px 0;color:#4c6477;"><strong>Phone / WhatsApp</strong></td><td style="padding:6px 0;"><a href="tel:${esc(record.phone)}" style="color:#0d6a9c;font-weight:700;">${esc(record.phone)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#4c6477;"><strong>Email</strong></td><td style="padding:6px 0;"><a href="mailto:${esc(record.email)}" style="color:#0d6a9c;">${esc(record.email)}</a></td></tr>
          <tr><td style="padding:6px 0;color:#4c6477;"><strong>Destination</strong></td><td style="padding:6px 0;">${esc(record.destination || "Custom Trip")}</td></tr>
          <tr><td style="padding:6px 0;color:#4c6477;"><strong>Travel Dates</strong></td><td style="padding:6px 0;">${esc(record.travelDates || "Flexible")}</td></tr>
          <tr><td style="padding:6px 0;color:#4c6477;"><strong>Travelers</strong></td><td style="padding:6px 0;">${esc(record.adults)} Adult(s)</td></tr>
          ${record.budgetRange ? `<tr><td style="padding:6px 0;color:#4c6477;"><strong>Budget</strong></td><td style="padding:6px 0;">${esc(record.budgetRange)}</td></tr>` : ""}
          ${record.visaType ? `<tr><td style="padding:6px 0;color:#4c6477;"><strong>Visa Purpose</strong></td><td style="padding:6px 0;">${esc(record.visaType)}</td></tr>` : ""}
          ${record.packageSlug ? `<tr><td style="padding:6px 0;color:#4c6477;"><strong>Package</strong></td><td style="padding:6px 0;">${esc(record.packageSlug)}</td></tr>` : ""}
          <tr><td style="padding:6px 0;color:#4c6477;vertical-align:top;"><strong>Notes / Message</strong></td><td style="padding:6px 0;">${esc(record.notes || "—")}</td></tr>
        </table>
      </div>
    </div>
  `;

  return { toEmail, subject, text: lines.join("\n"), html };
}

export async function sendEnquiryNotifications(record) {
  const result = {
    emailSent: false,
    webhookSent: false,
    configured: false,
    channel: null,
    targetEmail: process.env.NOTIFY_EMAIL || "info@thepeaceholidays.com",
  };

  const mail = buildEmailContent(record);

  // 1. SMTP via Nodemailer (Google Workspace / Gmail App Password / Hostinger SMTP)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    result.configured = true;
    try {
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port,
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"The Peace Holidays Web" <${process.env.SMTP_USER}>`,
        to: mail.toEmail,
        cc: process.env.NOTIFY_CC || undefined,
        replyTo: record.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      result.emailSent = true;
      result.channel = "smtp";
    } catch (err) {
      result.emailError = err?.message || "SMTP delivery failed";
    }
  } else if (process.env.RESEND_API_KEY) {
    // 2. Resend HTTP API fallback
    result.configured = true;
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM || "The Peace Holidays <onboarding@resend.dev>",
          to: [mail.toEmail],
          reply_to: record.email,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        }),
      });
      if (resp.ok) {
        result.emailSent = true;
        result.channel = "resend";
      } else {
        result.emailError = `Resend HTTP ${resp.status}`;
      }
    } catch (err) {
      result.emailError = err?.message || "Resend delivery failed";
    }
  }

  // 3. Optional Webhook (Make / Zapier / Pabbly / WhatsApp Bot)
  if (process.env.ENQUIRY_WEBHOOK_URL) {
    result.configured = true;
    try {
      const whResp = await fetch(process.env.ENQUIRY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "enquiry.created", enquiry: record }),
      });
      result.webhookSent = whResp.ok;
    } catch {
      result.webhookSent = false;
    }
  }

  return result;
}
