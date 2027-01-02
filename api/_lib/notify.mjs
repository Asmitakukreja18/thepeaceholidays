import nodemailer from "nodemailer";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildLeadPayload(kind, record) {
  const isReview = kind === "review";
  const toEmail = process.env.NOTIFY_EMAIL || "info@thepeaceholidays.com";
  const subject = isReview
    ? `[The Peace Holidays] New Client Review ${record.referenceCode} — ${record.customerName}`
    : `[The Peace Holidays] New ${record.source === "visa-enquiry" ? "Visa" : "Travel"} Enquiry ${record.referenceCode} — ${record.customerName}`;

  const fields = isReview
    ? [
        ["Reference", record.referenceCode],
        ["Type", "Client Review Submission"],
        ["Customer Name", record.customerName],
        ["Destination / Visa", record.destination],
        ["Trip Type", record.tripType],
        ["Rating", `${record.rating} / 5 Stars`],
        ["Headline", record.headline],
        ["Review", record.quote],
        ["Video / Embed", record.mp4Url || record.webmUrl || record.embedUrl],
        ["Submitted At", record.createdAt],
      ]
    : [
        ["Reference", record.referenceCode],
        ["Source", record.source],
        ["Page", record.pageUrl],
        ["Full Name", record.customerName],
        ["Phone / WhatsApp", record.phone],
        ["Email", record.email],
        ["Destination", record.destination],
        ["Package", record.packageSlug],
        ["Visa Country", record.visaCountry],
        ["Visa Purpose", record.visaType],
        ["Service Category", record.serviceCategory],
        ["Travel Dates", record.travelDates],
        ["Adults", record.adults],
        ["Children", record.children ? record.children : ""],
        ["Rooms", record.rooms > 1 ? record.rooms : ""],
        ["Budget Range", record.budgetRange],
        ["Travel Type", record.travelType],
        ["Notes / Message", record.notes],
        ["Submitted At", record.createdAt],
      ];

  const activeFields = fields.filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== "");

  const whatsappText = [
    isReview ? "*New Client Review — The Peace Holidays*" : "*New Website Query — The Peace Holidays*",
    ...activeFields.map(([label, val]) => `*${label}:* ${String(val).trim()}`),
  ].join("\n");

  const text = activeFields.map(([label, val]) => `${label}: ${String(val).trim()}`).join("\n");

  const rowsHtml = activeFields
    .map(
      ([label, val]) =>
        `<tr><td style="padding:6px 0;color:#4c6477;width:155px;vertical-align:top;"><strong>${esc(label)}</strong></td><td style="padding:6px 0;">${esc(String(val).trim())}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e5dcc5;border-radius:12px;overflow:hidden;background:#fffcf4;">
      <div style="background:#0b2c42;color:#fffcf4;padding:18px 22px;border-bottom:3px solid #eaa323;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#eaa323;font-weight:700;">The Peace Holidays &middot; Instant Notification</div>
        <h2 style="margin:6px 0 0;font-size:20px;">${isReview ? "New Review" : "New Query"}: ${esc(record.referenceCode)}</h2>
      </div>
      <div style="padding:20px 22px;color:#0f293d;font-size:14px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;">
          ${rowsHtml}
        </table>
      </div>
    </div>
  `;

  return { toEmail, subject, text, html, whatsappText };
}

export async function sendLeadNotification({ kind = "enquiry", record }) {
  const result = {
    emailSent: false,
    whatsappSent: false,
    webhookSent: false,
    configured: false,
    channels: [],
    targetEmail: process.env.NOTIFY_EMAIL || "info@thepeaceholidays.com",
  };

  const mail = buildLeadPayload(kind, record);

  // 1. Email via SMTP (Google Workspace / Gmail App Password / Hostinger SMTP)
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
        replyTo: record.email || undefined,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      result.emailSent = true;
      result.channels.push("smtp-email");
    } catch (err) {
      result.emailError = err?.message || "SMTP delivery failed";
    }
  } else if (process.env.RESEND_API_KEY) {
    // 2. Email via Resend HTTP API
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
          reply_to: record.email || undefined,
          subject: mail.subject,
          text: mail.text,
          html: mail.html,
        }),
      });
      if (resp.ok) {
        result.emailSent = true;
        result.channels.push("resend-email");
      } else {
        result.emailError = `Resend HTTP ${resp.status}`;
      }
    } catch (err) {
      result.emailError = err?.message || "Resend delivery failed";
    }
  }

  // 3A. Silent WhatsApp via CallMeBot API (1-minute free setup for +91 81694 73039)
  if (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) {
    result.configured = true;
    try {
      const phone = String(process.env.CALLMEBOT_PHONE).replace(/[^0-9]/g, "");
      const cbUrl = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(mail.whatsappText)}&apikey=${encodeURIComponent(process.env.CALLMEBOT_APIKEY)}`;
      const cbResp = await fetch(cbUrl);
      if (cbResp.ok) {
        result.whatsappSent = true;
        result.channels.push("callmebot-whatsapp");
      }
    } catch {
      // keep non-fatal
    }
  }

  // 3B. Silent WhatsApp via Meta WhatsApp Cloud API
  if (!result.whatsappSent && process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_ID && process.env.WHATSAPP_NOTIFY_TO) {
    result.configured = true;
    try {
      const recipient = String(process.env.WHATSAPP_NOTIFY_TO).replace(/[^0-9]/g, "");
      const waResp = await fetch(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(process.env.WHATSAPP_PHONE_ID)}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: recipient,
            type: "text",
            text: { body: mail.whatsappText },
          }),
        }
      );
      if (waResp.ok) {
        result.whatsappSent = true;
        result.channels.push("meta-whatsapp-cloud");
      }
    } catch {
      // keep non-fatal
    }
  }

  // 4. Generic Webhook (Make / Zapier / Pabbly / Interakt / AiSensy / Twilio)
  if (process.env.ENQUIRY_WEBHOOK_URL) {
    result.configured = true;
    try {
      const whResp = await fetch(process.env.ENQUIRY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: kind === "review" ? "review.created" : "enquiry.created",
          record,
          whatsappText: mail.whatsappText,
          emailSubject: mail.subject,
          targetEmail: mail.toEmail,
        }),
      });
      if (whResp.ok) {
        result.webhookSent = true;
        result.channels.push("webhook");
      }
    } catch {
      result.webhookSent = false;
    }
  }

  return result;
}

export async function sendEnquiryNotifications(record) {
  return sendLeadNotification({ kind: "enquiry", record });
}
