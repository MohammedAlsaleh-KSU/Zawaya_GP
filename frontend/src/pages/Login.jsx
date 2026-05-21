import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import FurnitureOnboardingPanel from "../components/auth/FurnitureOnboardingPanel";
import { getMe, loginUser } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { validateLoginForm } from "../utils/validation";
import { normalizeRole, ROLES } from "../utils/roles";

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, updateUser, logout } = useAuth();
  const { success, error: notifyError } = useNotification();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function getRoleHome(role) {
    if (role === ROLES.DESIGNER) return "/make-my-design/designer";
    if (role === ROLES.CUSTOMER) return "/make-my-design/customer";
    if (role === ROLES.VENDOR) return "/vendor";
    return "/";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateLoginForm({ username, password });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormMessage(t("validation.fixBeforeSubmit"));
      return;
    }

    setIsSubmitting(true);
    setFormMessage("");
    try {
      const response = await loginUser({ username, password });
      const authPayload = response?.data ?? {};
      login(authPayload);

      try {
        const meRes = await getMe();
        const me = meRes?.data ?? {};
        updateUser(me);

        success(t("auth.loggedInSuccess"));

        const from = location.state?.from?.pathname;
        const fallbackRoute = getRoleHome(normalizeRole(me));
        navigate(from || fallbackRoute, { replace: true });
      } catch {
        logout();
        const message = t("auth.accountLoadFailed");
        setFormMessage(message);
        notifyError(message);
      }
    } catch (err) {
      const message =
        err?.response?.data?.message || t("auth.loginFailed");
      setFormMessage(message);
      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-5.5rem)] items-center justify-center px-4 py-10 lg:py-14">
      <div className="grid w-full max-w-5xl grid-cols-1 items-stretch gap-10 lg:grid-cols-2 lg:gap-12">
        <div className="order-1">
          <FurnitureOnboardingPanel mode="login" />
        </div>

        <div className="order-2 flex items-center">
          <Card className="w-full">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-heritage">
              {t("auth.logIn")}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">{t("auth.logInHint")}</p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label={t("auth.username")}
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setErrors((prev) => ({ ...prev, username: "" }));
                }}
                placeholder="your_username"
              />
              {errors.username && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.username}
                </p>
              )}

              <Input
                label={t("auth.password")}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: "" }));
                }}
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.password}
                </p>
              )}

              {formMessage && (
                <p className="text-sm text-red-800" role="alert">
                  {formMessage}
                </p>
              )}

              <div className="pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? t("auth.loggingIn") : t("auth.loginBtn")}
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              {t("auth.newToZawaya")}{" "}
              <Link
                to="/signup"
                className="font-semibold text-accent-dim underline decoration-accent/35 underline-offset-2 hover:text-heritage"
              >
                {t("auth.createAccount")}
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Login;
