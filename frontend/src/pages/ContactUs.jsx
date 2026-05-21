import { useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import Button from "../components/Button";
import { useNotification } from "../context/NotificationContext";

const SUPPORT_EMAIL = "support@zawaya.com";
const SUPPORT_PHONE = "+966 11 000 0000";

const inputClass =
  "w-full rounded-sm border border-sand-deep/80 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-heritage/30";

function ContactUs() {
  const { t } = useTranslation();
  const { success } = useNotification();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});

  function validate() {
    const next = {};
    if (!name.trim()) next.name = t("contact.nameRequired");
    const emailTrim = email.trim();
    if (!emailTrim) {
      next.email = t("contact.emailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      next.email = t("contact.emailInvalid");
    }
    if (!subject.trim()) next.subject = t("contact.subjectRequired");
    if (message.trim().length < 10) {
      next.message = t("contact.messageMin");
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
    success(t("contact.emailOpened"));
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
          {t("contact.title")}
        </h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-xl">
          {t("contact.subtitle")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {t("contact.email")}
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
            {t("contact.phone")}
          </p>
          <a
            href={`tel:${SUPPORT_PHONE.replace(/\s/g, "")}`}
            className="mt-2 block text-sm font-semibold text-accent-dim hover:text-heritage underline underline-offset-2"
          >
            {SUPPORT_PHONE}
          </a>
          <p className="mt-2 text-xs text-ink-muted">{t("contact.hours")}</p>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-xl font-semibold text-heritage">
          {t("contact.sendMessage")}
        </h2>
        <p className="mt-2 text-sm text-ink-muted">{t("contact.sendFormHint")}</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium text-ink">{t("contact.yourName")}</span>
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
              <span className="text-sm font-medium text-ink">{t("contact.email")}</span>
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
            <span className="text-sm font-medium text-ink">{t("contact.subject")}</span>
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
            <span className="text-sm font-medium text-ink">{t("contact.message")}</span>
            <textarea
              className={`mt-1 min-h-[140px] ${inputClass}`}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setErrors((p) => ({ ...p, message: undefined }));
              }}
              placeholder={t("contact.messagePlaceholder")}
            />
            {errors.message && (
              <p className="mt-1 text-sm text-red-700">{errors.message}</p>
            )}
          </label>

          <Button type="submit">{t("contact.sendBtn")}</Button>
        </form>
      </Card>
    </div>
  );
}

export default ContactUs;
