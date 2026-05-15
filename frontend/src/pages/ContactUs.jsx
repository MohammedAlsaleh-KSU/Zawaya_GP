import { useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import { useNotification } from "../context/NotificationContext";

const SUPPORT_EMAIL = "support@zawaya.com";
const SUPPORT_PHONE = "+966 11 000 0000";

const inputClass =
  "w-full rounded-sm border border-sand-deep/80 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-heritage/30";

function ContactUs() {
  const { success } = useNotification();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});

  function validate() {
    const next = {};
    if (!name.trim()) next.name = "Please enter your name.";
    const emailTrim = email.trim();
    if (!emailTrim) {
      next.email = "Please enter your email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      next.email = "Please enter a valid email address.";
    }
    if (!subject.trim()) next.subject = "Please add a subject.";
    if (message.trim().length < 10) {
      next.message = "Please write at least 10 characters.";
    }
    return next;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      "",
      message.trim(),
    ].join("\n");

    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      subject.trim(),
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = mailto;
    success("Your email app should open with your message ready to send.");
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
          Contact us
        </h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-xl">
          Questions about Zawaya, your account, or a design project? Reach out —
          we typically reply within one business day.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Email
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-2 block text-sm font-semibold text-accent-dim hover:text-heritage underline underline-offset-2"
          >
            {SUPPORT_EMAIL}
          </a>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Phone
          </p>
          <a
            href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
            className="mt-2 block text-sm font-semibold text-accent-dim hover:text-heritage underline underline-offset-2"
          >
            {SUPPORT_PHONE}
          </a>
          <p className="mt-2 text-xs text-ink-muted">
            Sun–Thu, 9:00–17:00 (Riyadh time)
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-xl font-semibold text-heritage">
          Send a message
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          Fill in the form below and we&apos;ll open your email app with the
          message ready — nothing is stored until you hit send in your inbox.
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-ink">Your name</span>
              <input
                type="text"
                className={`mt-1 ${inputClass}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((p) => ({ ...p, name: undefined }));
                }}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-700">{errors.name}</p>
              )}
            </label>
            <label className="block">
              <span className="text-sm font-medium text-ink">Email</span>
              <input
                type="email"
                className={`mt-1 ${inputClass}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((p) => ({ ...p, email: undefined }));
                }}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-700">{errors.email}</p>
              )}
            </label>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-ink">Subject</span>
            <input
              type="text"
              className={`mt-1 ${inputClass}`}
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setErrors((p) => ({ ...p, subject: undefined }));
              }}
            />
            {errors.subject && (
              <p className="mt-1 text-sm text-red-700">{errors.subject}</p>
            )}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-ink">Message</span>
            <textarea
              className={`mt-1 min-h-[140px] ${inputClass}`}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setErrors((p) => ({ ...p, message: undefined }));
              }}
              placeholder="How can we help?"
            />
            {errors.message && (
              <p className="mt-1 text-sm text-red-700">{errors.message}</p>
            )}
          </label>

          <Button type="submit">Open in email app</Button>
        </form>
      </Card>
    </div>
  );
}

export default ContactUs;
