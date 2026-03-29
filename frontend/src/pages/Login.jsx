import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import { getMe, loginUser } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { validateLoginForm } from "../utils/validation";
import { normalizeRole, ROLES } from "../utils/roles";

function Login() {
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
    return "/";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateLoginForm({ username, password });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormMessage("Please fix the errors before submitting.");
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

        success("Logged in successfully.");

        const from = location.state?.from?.pathname;
        const fallbackRoute = getRoleHome(normalizeRole(me));
        navigate(from || fallbackRoute, { replace: true });
      } catch {
        logout();
        const message =
          "Signed in but could not load your account. Please try again.";
        setFormMessage(message);
        notifyError(message);
      }
    } catch (err) {
      const message =
        err?.response?.data?.message || "Login failed. Please try again.";
      setFormMessage(message);
      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-72px)] flex items-center justify-center px-4 py-10">
      <div className="max-w-lg mx-auto w-full">
        <Card>
          <h1 className="text-2xl font-semibold tracking-tight">Login</h1>
          <p className="mt-2 text-sm text-gray-500">
            Enter your username and password to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Username"
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrors((prev) => ({ ...prev, username: "" }));
              }}
              placeholder="your_username"
            />
            {errors.username && (
              <p className="text-sm text-red-600" role="alert">
                {errors.username}
              </p>
            )}

            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: "" }));
              }}
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password}
              </p>
            )}

            {formMessage && (
              <p className="text-sm text-red-700" role="alert">
                {formMessage}
              </p>
            )}

            <div className="pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Logging in..." : "Login"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default Login;
