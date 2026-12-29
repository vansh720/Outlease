import { HandCoins, Mail, MapPin, PackageOpen, ShieldCheck } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "../services/api";

const iconStyle = "h-6 w-6 text-brand-600";
const TOPICS = [
  [<PackageOpen key="icon" className={iconStyle} />, "Renting Items", "Learn how to browse, book, and collect items safely."],
  [<HandCoins key="icon" className={iconStyle} />, "Earning Money", "Set up your shop and start earning from your idle tools."],
  [<ShieldCheck key="icon" className={iconStyle} />, "Safety & Trust", "Information on our insurance and community guidelines."],
];

const Support = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: ""
  });

  const [sending, setSending] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSending(true);
    try {
      const { data } = await api.post("/api/support", formData);
      toast.success(data.message);
      setFormData({ name: "", email: "", message: "" });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page py-14 sm:py-20">
      <h1 className="text-4xl tracking-[-0.03em] sm:text-6xl">How can we help?</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
        Find answers to common questions or reach out to our team of neighborhood rental experts.
      </p>

      <ul className="mt-12 grid gap-8 border-y border-line py-10 md:grid-cols-3">
        {TOPICS.map(([icon, title, text]) => (
          <li key={title}>
            {icon}
            <h2 className="mt-4 text-lg">{title}</h2>
            <p className="mt-1.5 leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-16 grid gap-10 rounded-3xl bg-brand-900 p-6 text-white sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
        <div>
          <h2 className="text-3xl sm:text-4xl">Still need help? Drop us a message.</h2>
          <p className="mt-4 leading-relaxed text-brand-100">
            Our average response time is under 2 hours during business hours.
          </p>
          <ul className="mt-8 space-y-4">
            <li className="flex items-center gap-3">
              <Mail className="h-5 w-5 shrink-0 text-brand-300" />
              <a href="mailto:narulavansh502@gmail.com" className="min-w-0 break-words hover:underline">
                narulavansh502@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-3">
              <MapPin className="h-5 w-5 shrink-0 text-brand-300" />
              Sector 74, Phase 8B, 2nd floor mgtower
            </li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-5 text-ink sm:p-7">
          <label className="label">
            Your name
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              autoComplete="name"
              required
              maxLength={80}
              className="field mt-1.5 font-normal"
            />
          </label>
          <label className="label">
            Email address
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
              className="field mt-1.5 font-normal"
            />
          </label>
          <label className="label">
            Message
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us what's happening..."
              required
              maxLength={5000}
              rows={4}
              className="field mt-1.5 font-normal"
            />
          </label>
          <button disabled={sending} className="btn btn-primary w-full">
            {sending ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Support;
