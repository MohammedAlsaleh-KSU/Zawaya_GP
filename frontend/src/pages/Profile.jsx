import { useEffect, useState } from "react";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import { getProfile, updateProfile } from "../api/profile";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";
import { validateProfileForm } from "../utils/validation";

function Profile() {
  const { user, updateUser } = useAuth();
  const { success, error: notifyError } = useNotification();
  const [formData, setFormData] = useState({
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
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      try {
        const response = await getProfile();
        const profile = response?.data ?? {};
        if (cancelled) return;
        setFormData({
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
        const message =
          err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Could not load profile.";
        setFormMessage(message);
        notifyError(message);
        setFormData((prev) => ({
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount; avoids updateUser identity loops
  }, []);

  function updateField(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validateProfileForm({
      username: formData.username,
      email: formData.email,
    });
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setFormMessage("Please fix the errors before submitting.");
      return;
    }

    setIsSaving(true);
    setFormMessage("");
    try {
      const payload = {
        username: formData.username,
        email: formData.email,
      };
      if (flags.is_designer) {
        payload.experience = formData.experience;
      }
      if (flags.is_vendor) {
        payload.company_name = formData.company_name;
      }

      const response = await updateProfile(payload);
      const profile = response?.data ?? {};
      updateUser(profile);
      setFormData({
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
      success("Profile updated successfully.");
    } catch (err) {
      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Profile update failed. Please try again.";
      setFormMessage(message);
      notifyError(message);
    } finally {
      setIsSaving(false);
    }
  }

  function roleLabel() {
    if (user?.role === ROLES.DESIGNER) return "Designer / Carpenter";
    if (user?.role === ROLES.CUSTOMER) return "Customer";
    if (user?.role === ROLES.VENDOR) return "Vendor";
    return user?.role || "N/A";
  }

  return (
    <div className="max-w-xl">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-2 text-sm text-gray-500">
          View and update your account details.
        </p>

        {isLoading ? (
          <p className="mt-6 text-sm text-gray-500">Loading profile...</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Username"
              value={formData.username}
              onChange={(e) => updateField("username", e.target.value)}
              placeholder="Your username"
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

            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                Role
              </label>
              <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
                {roleLabel()}
              </p>
            </div>

            {flags.is_designer && (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Experience
                </label>
                <textarea
                  value={formData.experience}
                  onChange={(e) => updateField("experience", e.target.value)}
                  rows={4}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                  placeholder="Describe your experience"
                />
              </div>
            )}

            {flags.is_vendor && (
              <Input
                label="Company name"
                value={formData.company_name}
                onChange={(e) => updateField("company_name", e.target.value)}
                placeholder="Your company"
              />
            )}

            {formMessage && (
              <p className="text-sm text-red-700" role="alert">
                {formMessage}
              </p>
            )}

            <div className="pt-2">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export default Profile;
