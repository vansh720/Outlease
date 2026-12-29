import AppError from "../utils/AppError.js";
import { sendEmail } from "../utils/email.js";
import { asEmail, asString } from "../utils/validate.js";

export const sendSupportMessage = async (req, res) => {
  const name = asString(req.body?.name, "Name", { max: 80 });
  const email = asEmail(req.body.email);
  const message = asString(req.body.message, "Message", { max: 5000 });

  const sent = await sendEmail({
    to: process.env.EMAIL_USER,
    replyTo: email,
    subject: "New support message",
    heading: "New Support Request",
    greeting: "team",
    intro: message,
    rows: [
      ["Name", name],
      ["Email", email],
    ],
    note: "Reply to this email to answer the customer.",
  });
  if (!sent) throw new AppError(502, "Your message could not be sent. Please try again later");
  res.json({ success: true, message: "Message sent" });
};
