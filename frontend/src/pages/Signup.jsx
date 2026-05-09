import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import FurnitureOnboardingPanel from "../components/auth/FurnitureOnboardingPanel";
import { registerUser } from "../api/auth";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";
import { validateSignupForm } from "../utils/validation";

function registerErrorMessage(err) {
  const d = err?.response?.data;
  if (!d) return "Signup failed. Please try again.";
  if (typeof d === "string") return d;
  if (typeof d.detail === "string") return d.detail;
  if (typeof d.message === "string") return d.message;
  if (Array.isArray(d.non_field_errors) && d.non_field_errors[0]) {
    return d.non_field_errors[0];
  }
  for (const key of Object.keys(d)) {
    const v = d[key];
    if (Array.isArray(v) && v.length) return String(v[0]);
    if (typeof v === "string") return v;
  }
  return "Signup failed. Please try again.";
}

function Signup() {
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    role: "",
    companyName: "",
  });
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateSignupForm({
      username: formData.username,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      companyName: formData.companyName,
    });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormMessage("Please fix the errors before submitting.");
      return;
    }

    setFormMessage("");
    setIsSubmitting(true);

    try {
      const payload = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        is_customer: formData.role === ROLES.CUSTOMER,
        is_designer: formData.role === ROLES.DESIGNER,
        is_vendor: formData.role === ROLES.VENDOR,
        company_name:
          formData.role === ROLES.VENDOR
            ? formData.companyName.trim()
            : "",
      };
      const response = await registerUser(payload);
      const data = response?.data ?? {};
      if (!data?.username) {
        throw new Error("Invalid signup response.");
      }
      success("Account created successfully.");
      navigate("/login", { replace: true });
    } catch (err) {
      const message = registerErrorMessage(err);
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
          <FurnitureOnboardingPanel mode="signup" />
        </div>

        <div className="order-2 flex items-center">
          <Card className="w-full">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-heritage">
              Create your account
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Join Zawaya to match tiles, stage rooms, and connect with designers.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input
                label="Username"
                value={formData.username}
                onChange={(e) => updateField("username", e.target.value)}
                placeholder="Choose a username"
              />
              {errors.username && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.username}
                </p>
              )}

              <Input
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="name@example.com"
              />
              {errors.email && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.email}
                </p>
              )}

              <Input
                label="Password"
                type="password"
                value={formData.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="At least 8 characters"
              />
              {errors.password && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.password}
                </p>
              )}

              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink-muted">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => {
                    updateField("role", e.target.value);
                    setErrors((prev) => ({ ...prev, companyName: "" }));
                  }}
                  className="w-full rounded-sm border border-sand-deep bg-parchment px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent-dim"
                >
                  <option value="">Select role</option>
                  <option value={ROLES.CUSTOMER}>Customer</option>
                  <option value={ROLES.DESIGNER}>Designer / Carpenter</option>
                  <option value={ROLES.VENDOR}>Supplier / Vendor</option>
                </select>
              </div>
              {errors.role && (
                <p className="text-sm text-red-700" role="alert">
                  {errors.role}
                </p>
              )}

              {formData.role === ROLES.VENDOR ? (
                <div>
                  <Input
                    label="Company name"
                    value={formData.companyName}
                    onChange={(e) =>
                      updateField("companyName", e.target.value)
                    }
                    placeholder="Your showroom or brand name"
                  />
                  {errors.companyName && (
                    <p className="text-sm text-red-700 mt-1" role="alert">
                      {errors.companyName}
                    </p>
                  )}
                </div>
              ) : null}

              {formMessage && (
                <p className="text-sm text-red-800" role="alert">
                  {formMessage}
                </p>
              )}

              <div className="pt-2">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Creating account..." : "Create account"}
                </Button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-ink-muted">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-accent-dim underline decoration-accent/35 underline-offset-2 hover:text-heritage"
              >
                Log in
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default Signup;
