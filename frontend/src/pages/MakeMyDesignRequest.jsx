import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { useDesignCopy, friendlyDesignError } from "../components/design/copy";

function MakeMyDesignRequest() {
  const { t } = useTranslation();
  const COPY = useDesignCopy();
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
    if (!trimmed) next.description = t("validation.designDescription");

    const budgetNum = Number(budget);
    if (budget === "" || Number.isNaN(budgetNum)) {
      next.budget = t("validation.budgetNumber");
    } else if (budgetNum <= 0) {
      next.budget = t("validation.budgetPositive");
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
      setFormMessage(COPY.create.validation);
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
      success(COPY.create.success);
      navigate("/make-my-design/customer", { replace: true });
    } catch (err) {
      const message = friendlyDesignError(
        err,
        t("validation.postRequestFailed"),
      );
      setFormMessage(message);
      notifyError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const fileInputClass =
    "block w-full text-sm text-ink-muted file:mr-4 file:rounded-sm file:border file:border-sand-deep file:bg-parchment file:px-4 file:py-2 file:text-sm file:font-semibold file:text-heritage hover:file:bg-sand-deep/40 transition-colors";

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
          {COPY.create.title}
        </h1>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">
          {COPY.create.subtitle}
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-heritage">
              {COPY.create.sketchLabel}
            </label>
            <p className="text-xs text-ink-muted">{COPY.create.sketchHint}</p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setFile(f);
                setErrors((prev) => ({ ...prev, sketch: undefined }));
              }}
              className={fileInputClass}
            />
            {errors.sketch && (
              <p className="text-sm text-red-700">{errors.sketch}</p>
            )}
            {previewUrl && (
              <div className="mt-4 rounded-sm border border-sand-deep/70 overflow-hidden bg-sand/30">
                <p className="px-3 py-2 text-xs font-medium text-ink-muted border-b border-sand-deep/50">
                  Preview
                </p>
                <img
                  src={previewUrl}
                  alt="Your sketch preview"
                  className="max-h-72 w-full object-contain"
                />
              </div>
            )}
          </div>

          <div>
            <Input
              label={COPY.create.descriptionLabel}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder={COPY.create.descriptionPlaceholder}
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-700">{errors.description}</p>
            )}
          </div>

          <div>
            <Input
              label={COPY.create.budgetLabel}
              type="number"
              value={budget}
              onChange={(e) => {
                setBudget(e.target.value);
                setErrors((prev) => ({ ...prev, budget: undefined }));
              }}
              placeholder={COPY.create.budgetPlaceholder}
            />
            {errors.budget && (
              <p className="mt-1 text-sm text-red-700">{errors.budget}</p>
            )}
          </div>

          {formMessage && (
            <p className="text-sm text-red-700 rounded-sm bg-red-50 border border-red-100 px-3 py-2" role="alert">
              {formMessage}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? COPY.create.submitting : COPY.create.submit}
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
