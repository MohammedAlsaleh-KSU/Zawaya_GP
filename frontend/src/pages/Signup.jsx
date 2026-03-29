import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import { registerUser } from "../api/auth";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";
import { validateSignupForm } from "../utils/validation";

function Signup() {
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    role: "",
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
    const nextErrors = validateSignupForm(formData);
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
        is_vendor: false,
      };
      const response = await registerUser(payload);
      const data = response?.data ?? {};
      if (!data?.username) {
        throw new Error("Invalid signup response.");
      }
      success("Account created successfully.");
      navigate("/login", { replace: true });
    } catch (err) {
      const message =
        err?.response?.data?.message || "Signup failed. Please try again.";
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
          <h1 className="text-2xl font-semibold tracking-tight">Sign up</h1>
          <p className="mt-2 text-sm text-gray-500">
            Create your account to start using ZAWAYA.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Username"
              value={formData.username}
              onChange={(e) => updateField("username", e.target.value)}
              placeholder="Choose a username"
            />
            {errors.username && (
              <p className="text-sm text-red-600" role="alert">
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
              <p className="text-sm text-red-600" role="alert">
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
              <p className="text-sm text-red-600" role="alert">
                {errors.password}
              </p>
            )}

            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Role
              </label>
              <select
                value={formData.role}
                onChange={(e) => updateField("role", e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
              >
                <option value="">Select role</option>
                <option value={ROLES.CUSTOMER}>Customer</option>
                <option value={ROLES.DESIGNER}>Designer / Carpenter</option>
              </select>
            </div>
            {errors.role && (
              <p className="text-sm text-red-600" role="alert">
                {errors.role}
              </p>
            )}

            {formMessage && (
              <p className="text-sm text-red-700" role="alert">
                {formMessage}
              </p>
            )}

            <div className="pt-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating account..." : "Create account"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default Signup;
