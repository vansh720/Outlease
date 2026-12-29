import nodemailer from "nodemailer";

const TIMEOUT_MS = 10000;

const gmail = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  // The defaults wait for up to two minutes when a host blocks the mail ports
  connectionTimeout: TIMEOUT_MS,
  greetingTimeout: TIMEOUT_MS,
  socketTimeout: TIMEOUT_MS,
});

// Sends over HTTPS, which also works on hosts that block the mail ports, such as Render's free plan
export const sendWithBrevo = async ({ from, to, replyTo, subject, html }) => {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { name: from.name, email: from.address },
      to: [{ email: to }],
      ...(replyTo && { replyTo: { email: replyTo } }),
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Brevo answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }
};

const mailer = {
  sendMail: (mail) => (process.env.BREVO_API_KEY ? sendWithBrevo(mail) : gmail.sendMail(mail)),
};

export default mailer;
