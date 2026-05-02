import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import { createRequest } from "../api/requests";
import { useNotification } from "../context/NotificationContext";
import {
  createImagePreviewUrl,
  revokeImagePreviewUrl,
  validateImageFile,
} from "../utils/imageUpload";
import { getApiErrorMessage } from "../utils/apiErrors";

function MakeMyDesignRequest() {
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = createImagePreviewUrl(file);
    setPreviewUrl(url);
    return () => revokeImagePreviewUrl(url);
  }, [file]);

  function validate() {
    const next = {};
    const trimmed = description.trim();
    if (!trimmed) next.description = "Description is required.";

    const budgetNum = Number(budget);
    if (budget === "" || Number.isNaN(budgetNum)) {
      next.budget = "Budget is required and must be a number.";
    } else if (budgetNum <= 0) {
      next.budget = "Budget must be greater than zero.";
    }

    const img = validateImageFile(file);
    if (!img.ok) next.sketch = img.error;

    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormMessage("Please fix the errors before submitting.");
      return;
    }

    setIsSubmitting(true);
    setFormMessage("");
    const formData = new FormData();
    formData.append("sketch_image", file);
    formData.append("description", description.trim());
    formData.append("budget", String(Number(budget)));

    try {
      await createRequest(formData);
      success("Design request submitted successfully.");
      navigate("/make-my-design/customer", { replace: true });
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not submit request.");
      setFormMessage(message);
      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          New design request
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Upload a sketch or reference photo, describe what you need, and set
          your budget. Designers will be able to submit offers.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">
              Sketch or reference image
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setErrors((prev) => ({ ...prev, sketch: undefined }));
              }}
              className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border file:border-gray-300 file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-50"
            />
            {errors.sketch && (
              <p className="text-sm text-red-600">{errors.sketch}</p>
            )}
            {previewUrl && (
              <div className="mt-3 rounded-lg border border-gray-200 overflow-hidden bg-gray-50">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-64 w-full object-contain"
                />
              </div>
            )}
          </div>

          <div>
            <Input
              label="Description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder="What furniture or design do you need?"
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description}</p>
            )}
          </div>

          <div>
            <Input
              label="Budget"
              type="number"
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value);
                setErrors((prev) => ({ ...prev, budget: undefined }));
              }}
              placeholder="0.00"
            />
            {errors.budget && (
              <p className="mt-1 text-sm text-red-600">{errors.budget}</p>
            )}
          </div>

          {formMessage && (
            <p className="text-sm text-red-600" role="alert">
              {formMessage}
            </p>
          )}

          <div className="flex gap-3">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting…" : "Submit request"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => navigate("/make-my-design/customer")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default MakeMyDesignRequest;
