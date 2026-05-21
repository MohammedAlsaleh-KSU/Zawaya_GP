import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import { getProfile, updateProfile, changePassword } from "../api/profile";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";
import { getApiErrorMessage } from "../utils/apiErrors";
import {
  mapApiFieldErrors,
  validatePasswordChangeForm,
} from "../utils/validation";
import { formatDash } from "../utils/locale";

const textareaClass =
  "w-full rounded-sm border border-sand-deep bg-parchment px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent-dim";

const readOnlyValueClass =
  "rounded-sm border border-sand-deep/80 bg-sand/40 px-3 py-2 text-sm text-ink";

function ReadOnlyField({ label, value, hint }) {
  return (
    <div className="space-y-1">
      <span className="block text-sm font-medium text-ink-muted">{label}</span>
      <p className={readOnlyValueClass}>{value || formatDash()}</p>
      {hint ? <p className="text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

function ProfileSection({ title, description, children }) {
  return (
    <Card>
      <h2 className="font-display text-xl font-semibold text-heritage">{title}</h2>
      {description ? (
        <p className="mt-1 text-sm text-ink-muted leading-relaxed">{description}</p>
      ) : null}
      <div className="mt-6">{children}</div>
    </Card>
  );
}

function Profile() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const { success, error: notifyError } = useNotification();

  const [account, setAccount] = useState({
    username: "",
    email: "",
    experience: "",
    company_name: "",
  });
  const [flags, setFlags] = useState({
    is_customer: false,
    is_designer: false,
    is_vendor: false,
  });
  const [accountErrors, setAccountErrors] = useState({});
  const [accountMessage, setAccountMessage] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordMessage, setPasswordMessage] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      try {
        const { data: profile } = await getProfile();
        if (cancelled) return;
        setAccount({
          username: profile.username ?? "",
          email: profile.email ?? "",
          experience: profile.experience ?? "",
          company_name: profile.company_name ?? "",
        });
        setFlags({
          is_customer: Boolean(profile.is_customer),
          is_designer: Boolean(profile.is_designer),
          is_vendor: Boolean(profile.is_vendor),
        });
        updateUser(profile);
      } catch (err) {
        if (cancelled) return;
        const message = getApiErrorMessage(err, t("profile.loadFailed"));
        setAccountMessage(message);
        notifyError(message);
        setAccount((prev) => ({
          ...prev,
          username: prev.username || user?.name || "",
          email: prev.email || user?.email || "",
        }));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateAccountField(field, value) {
    setAccount((prev) => ({ ...prev, [field]: value }));
    setAccountErrors((prev) => ({ ...prev, [field]: "" }));
    setAccountMessage("");
  }

  function updatePasswordField(field, value) {
    setPasswords((prev) => ({ ...prev, [field]: value }));
    setPasswordErrors((prev) => ({ ...prev, [field]: "" }));
    setPasswordMessage("");
  }

  function roleLabel() {
    if (user?.role === ROLES.DESIGNER) return t("profile.roleDesigner");
    if (user?.role === ROLES.CUSTOMER) return t("profile.roleCustomer");
    if (user?.role === ROLES.VENDOR) return t("profile.roleVendor");
    return user?.role || formatDash();
  }

  const canEditProfile = flags.is_designer || flags.is_vendor;

  async function handleAccountSubmit(e) {
    e.preventDefault();
    if (!canEditProfile) return;

    setSavingAccount(true);
    setAccountMessage("");
    try {
      const payload = {};
      if (flags.is_designer) {
        payload.experience = account.experience;
      }
      if (flags.is_vendor) {
        payload.company_name = account.company_name.trim();
      }

      const { data: profile } = await updateProfile(payload);
      updateUser(profile);
      setAccount({
        username: profile.username ?? "",
        email: profile.email ?? "",
        experience: profile.experience ?? "",
        company_name: profile.company_name ?? "",
      });
      success(t("profile.accountUpdated"));
    } catch (err) {
      const fieldErrors = mapApiFieldErrors(err?.response?.data);
      if (Object.keys(fieldErrors).length) {
        setAccountErrors(fieldErrors);
      }
      const message = getApiErrorMessage(err, t("profile.accountUpdateFailed"));
      setAccountMessage(message);
      notifyError(message);
    } finally {
      setSavingAccount(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    const nextErrors = validatePasswordChangeForm(passwords);
    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setPasswordMessage(t("validation.fixBeforeSubmit"));
      return;
    }

    setSavingPassword(true);
    setPasswordMessage("");
    try {
      await changePassword({
        current_password: passwords.currentPassword,
        new_password: passwords.newPassword,
        new_password_confirm: passwords.confirmPassword,
      });
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      success(t("profile.passwordUpdated"));
    } catch (err) {
      const fieldErrors = mapApiFieldErrors(err?.response?.data);
      const mapped = {};
      if (fieldErrors.current_password) {
        mapped.currentPassword = fieldErrors.current_password;
      }
      if (fieldErrors.new_password) {
        mapped.newPassword = fieldErrors.new_password;
      }
      if (fieldErrors.new_password_confirm) {
        mapped.confirmPassword = fieldErrors.new_password_confirm;
      }
      if (Object.keys(mapped).length) {
        setPasswordErrors(mapped);
      }
      const message = getApiErrorMessage(err, t("profile.passwordUpdateFailed"));
      setPasswordMessage(message);
      notifyError(message);
    } finally {
      setSavingPassword(false);
    }
  }

  if (isLoading) {
    return (
      <div className="max-w-2xl">
        <p className="text-sm text-ink-muted">{t("profile.loading")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
          {t("profile.title")}
        </h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">
          {t("profile.subtitle")}
        </p>
      </div>

      <ProfileSection
        title={t("profile.accountDetails")}
        description={t("profile.accountDesc")}
      >
        <form onSubmit={handleAccountSubmit} className="space-y-4" noValidate>
          <ReadOnlyField
            label={t("auth.username")}
            value={account.username}
            hint={t("profile.usernameHint")}
          />
          <ReadOnlyField
            label={t("auth.email")}
            value={account.email}
            hint={t("profile.emailHint")}
          />
          <ReadOnlyField label={t("profile.accountType")} value={roleLabel()} />

          {flags.is_designer && (
            <div className="space-y-1">
              <label className="block text-sm font-medium text-ink-muted">
                {t("profile.experience")}
              </label>
              <textarea
                value={account.experience}
                onChange={(e) => updateAccountField("experience", e.target.value)}
                rows={4}
                className={textareaClass}
                placeholder={t("profile.experiencePlaceholder")}
              />
              {accountErrors.experience && (
                <p className="text-sm text-red-700" role="alert">
                  {accountErrors.experience}
                </p>
              )}
            </div>
          )}

          {flags.is_vendor && (
            <>
              <Input
                label={t("profile.companyName")}
                value={account.company_name}
                onChange={(e) => updateAccountField("company_name", e.target.value)}
                placeholder={t("profile.companyPlaceholder")}
              />
              {accountErrors.company_name && (
                <p className="text-sm text-red-700" role="alert">
                  {accountErrors.company_name}
                </p>
              )}
            </>
          )}

          {accountMessage && (
            <p className="text-sm text-red-700" role="alert">
              {accountMessage}
            </p>
          )}

          {canEditProfile && (
            <div className="pt-2">
              <Button type="submit" disabled={savingAccount}>
                {savingAccount ? t("profile.saving") : t("profile.saveChanges")}
              </Button>
            </div>
          )}
        </form>
      </ProfileSection>

      <ProfileSection
        title={t("profile.passwordSecurity")}
        description={t("profile.passwordDesc")}
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <Input
            label={t("profile.currentPassword")}
            name="current-password"
            type="password"
            autoComplete="current-password"
            value={passwords.currentPassword}
            onChange={(e) => updatePasswordField("currentPassword", e.target.value)}
            placeholder="••••••••"
          />
          {passwordErrors.currentPassword && (
            <p className="text-sm text-red-700" role="alert">
              {passwordErrors.currentPassword}
            </p>
          )}

          <Input
            label={t("profile.newPassword")}
            name="new-password"
            type="password"
            autoComplete="new-password"
            value={passwords.newPassword}
            onChange={(e) => updatePasswordField("newPassword", e.target.value)}
            placeholder={t("authPlaceholders.password")}
            hint={t("profile.passwordFieldHint")}
          />
          {passwordErrors.newPassword && (
            <p className="text-sm text-red-700" role="alert">
              {passwordErrors.newPassword}
            </p>
          )}

          <Input
            label={t("profile.confirmPassword")}
            name="confirm-password"
            type="password"
            autoComplete="new-password"
            value={passwords.confirmPassword}
            onChange={(e) => updatePasswordField("confirmPassword", e.target.value)}
            placeholder={t("profile.repeatPassword")}
          />
          {passwordErrors.confirmPassword && (
            <p className="text-sm text-red-700" role="alert">
              {passwordErrors.confirmPassword}
            </p>
          )}

          {passwordMessage && (
            <p className="text-sm text-red-700" role="alert">
              {passwordMessage}
            </p>
          )}

          <div className="pt-2">
            <Button type="submit" disabled={savingPassword}>
              {savingPassword ? t("profile.updating") : t("profile.updatePassword")}
            </Button>
          </div>
        </form>
      </ProfileSection>
    </div>
  );
}

export default Profile;
