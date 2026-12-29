import mailer from "../configs/mailer.js";
import { frontendUrl } from "../configs/env.js";

export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char],
  );

/*
 * rows: [label, value] pairs shown in the details card. Every value is escaped here,
 * so callers pass plain text.
 */
const layout = ({ heading, greeting, intro, rows = [], total, button, note }) => `
<div style="font-family: Arial, sans-serif; background:#f4f6f8; padding:20px;">
  <div style="max-width:600px; margin:auto; background:white; border-radius:12px; overflow:hidden; box-shadow:0 4px 12px rgba(0,0,0,0.1);">
    <div style="background:#0f172a; color:white; padding:20px; text-align:center;">
      <h1 style="margin:0; font-size:22px;">Outlease</h1>
      <p style="margin:5px 0 0; font-size:14px; opacity:0.8;">${escapeHtml(heading)}</p>
    </div>
    <div style="padding:25px;">
      <h2 style="color:#111827;">Hi ${escapeHtml(greeting)},</h2>
      <p style="color:#4b5563; font-size:15px; white-space:pre-line;">${escapeHtml(intro)}</p>
      ${
        rows.length
          ? `<div style="background:#f9fafb; padding:20px; border-radius:10px; margin-top:15px;">
        ${rows
          .map(([label, value]) => `<p style="margin:8px 0;"><b>${escapeHtml(label)}:</b> ${escapeHtml(value)}</p>`)
          .join("")}
        ${
          total
            ? `<hr style="margin:15px 0; border:none; border-top:1px solid #e5e7eb;" />
        <p style="font-size:18px; font-weight:bold; color:#059669;">${escapeHtml(total)}</p>`
            : ""
        }
      </div>`
          : ""
      }
      ${
        button
          ? `<div style="text-align:center; margin-top:25px;">
        <a href="${escapeHtml(frontendUrl() + button.path)}" style="background:#0f766e; color:white; padding:12px 20px; text-decoration:none; border-radius:8px; font-size:14px;">${escapeHtml(button.label)}</a>
      </div>`
          : ""
      }
      <p style="margin-top:30px; font-size:13px; color:#6b7280;">${escapeHtml(note || "If you have any questions, feel free to contact support.")}</p>
    </div>
    <div style="background:#f1f5f9; padding:15px; text-align:center; font-size:12px; color:#6b7280;">
      © ${new Date().getFullYear()} Outlease Marketplace • All rights reserved
    </div>
  </div>
</div>`;

// Never throws: a mail outage must not undo a paid booking. Returns whether it was sent.
// Callers only wait for it when the answer to the user depends on it.
export const sendEmail = async ({ to, subject, replyTo, ...content }) => {
  try {
    await mailer.sendMail({
      from: { name: "Outlease", address: process.env.EMAIL_USER },
      to,
      replyTo,
      subject,
      html: layout(content),
    });
    return true;
  } catch (error) {
    console.error(`Email "${subject}" was not sent:`, error.message);
    return false;
  }
};
