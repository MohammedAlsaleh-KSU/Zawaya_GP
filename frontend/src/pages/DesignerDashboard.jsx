import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";
import { getOpenRequests } from "../api/requests";
import { submitOffer } from "../api/offers";
import { useNotification } from "../context/NotificationContext";
import { resolveMediaUrl } from "../utils/mediaUrl";
import { getApiErrorMessage } from "../utils/apiErrors";

function DesignerDashboard() {
  const { user } = useAuth();
  const { success, error: notifyError } = useNotification();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [offerFor, setOfferFor] = useState(null);
  const [price, setPrice] = useState("");
  const [expectedTime, setExpectedTime] = useState("");
  const [message, setMessage] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await getOpenRequests();
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setRequests(list);
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Could not load open requests."
      );
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  function openOfferModal(req) {
    setOfferFor(req);
    setPrice("");
    setExpectedTime("");
    setMessage("");
    setContactPhone("");
    setContactEmail("");
    setFormErrors({});
    setFormMessage("");
  }

  function closeOfferModal() {
    if (submitting) return;
    setOfferFor(null);
  }

  function validateOffer() {
    const next = {};
    const priceNum = Number(price);
    if (price === "" || Number.isNaN(priceNum)) {
      next.price = "Price is required and must be a number.";
    } else if (priceNum <= 0) {
      next.price = "Price must be greater than zero.";
    }
    if (!expectedTime.trim()) {
      next.expectedTime = "Time needed is required.";
    }
    if (!message.trim()) {
      next.message = "Message is required.";
    }
    const phone = contactPhone.trim();
    if (!phone) {
      next.contactPhone = "Phone number is required.";
    } else if (phone.replace(/\D/g, "").length < 7) {
      next.contactPhone = "Enter a valid phone number.";
    }
    const email = contactEmail.trim();
    if (!email) {
      next.contactEmail = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.contactEmail = "Enter a valid email address.";
    }
    return next;
  }

  async function handleSubmitOffer(e) {
    e.preventDefault();
    if (!offerFor) return;

    const nextErrors = validateOffer();
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormMessage("Please fix the errors before submitting.");
      return;
    }

    setSubmitting(true);
    setFormMessage("");
    try {
      await submitOffer({
        request: offerFor.id,
        price: String(Number(price)),
        expected_time: expectedTime.trim(),
        message: message.trim(),
        contact_phone: contactPhone.trim(),
        contact_email: contactEmail.trim(),
      });
      success("Your offer was submitted.");
      setOfferFor(null);
      await load();
    } catch (err) {
      const msg = getApiErrorMessage(err, "Could not submit offer.");
      setFormMessage(msg);
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Open design requests
        </h1>
        <p className="mt-2 text-sm text-gray-600 max-w-xl">
          Browse customer requests that are open for proposals. Submit an offer
          with your price, timeline, message, and contact details so customers can
          reach you.
        </p>
      </div>

      {loading && (
        <p className="text-sm text-gray-500">Loading requests…</p>
      )}

      {error && !loading && (
        <Card>
          <p className="text-sm text-red-600">{error}</p>
          <div className="mt-4">
            <Button type="button" onClick={() => load()}>
              Try again
            </Button>
          </div>
        </Card>
      )}

      {!loading && !error && requests.length === 0 && (
        <Card>
          <p className="text-sm text-gray-600">
            There are no open requests right now. Check back later.
          </p>
        </Card>
      )}

      {!loading && !error && requests.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {requests.map((req) => {
            const imgSrc = resolveMediaUrl(req.sketch_image);
            const myPending =
              Array.isArray(req.proposals) &&
              req.proposals.some(
                (p) =>
                  p.status === "pending" && p.designer_id === user?.id
              );

            return (
              <li key={req.id}>
                <Card>
                  {imgSrc && (
                    <div className="-mx-2 -mt-2 mb-4 rounded-lg overflow-hidden border border-gray-100 bg-gray-50">
                      <img
                        src={imgSrc}
                        alt=""
                        className="w-full h-40 object-cover"
                      />
                    </div>
                  )}
                  <p className="text-xs font-medium text-gray-500">
                    Request #{req.id}
                  </p>
                  <p className="mt-2 text-sm text-gray-800 whitespace-pre-wrap">
                    {req.description}
                  </p>
                  <p className="mt-3 text-sm text-gray-600">
                    Budget:{" "}
                    <span className="font-medium text-gray-900">
                      {req.budget != null
                        ? Number(req.budget).toLocaleString()
                        : "—"}
                    </span>
                  </p>
                  {req.created_at && (
                    <p className="mt-1 text-xs text-gray-500">
                      Posted {new Date(req.created_at).toLocaleDateString()}
                    </p>
                  )}
                  <div className="mt-4">
                    <Button
                      type="button"
                      onClick={() => openOfferModal(req)}
                      disabled={myPending}
                    >
                      {myPending ? "Offer pending" : "Submit offer"}
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {offerFor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offer-modal-title"
          onClick={closeOfferModal}
        >
          <div
            className="bg-white rounded-xl shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="offer-modal-title"
              className="text-lg font-semibold text-gray-900"
            >
              Offer for request #{offerFor.id}
            </h2>
            <p className="mt-1 text-xs text-gray-500 line-clamp-2">
              {offerFor.description}
            </p>

            <form onSubmit={handleSubmitOffer} className="mt-6 space-y-4">
              <div>
                <Input
                  label="Price"
                  type="number"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    setFormErrors((p) => ({ ...p, price: undefined }));
                  }}
                  placeholder="0.00"
                />
                {formErrors.price && (
                  <p className="mt-1 text-sm text-red-600">{formErrors.price}</p>
                )}
              </div>
              <div>
                <Input
                  label="Time needed"
                  value={expectedTime}
                  onChange={(e) => {
                    setExpectedTime(e.target.value);
                    setFormErrors((p) => ({ ...p, expectedTime: undefined }));
                  }}
                  placeholder="e.g. 2 weeks"
                />
                {formErrors.expectedTime && (
                  <p className="mt-1 text-sm text-red-600">
                    {formErrors.expectedTime}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    setFormErrors((p) => ({ ...p, message: undefined }));
                  }}
                  rows={4}
                  placeholder="Introduce yourself and how you will deliver the work."
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                />
                {formErrors.message && (
                  <p className="mt-1 text-sm text-red-600">
                    {formErrors.message}
                  </p>
                )}
              </div>
              <div>
                <Input
                  label="Phone number"
                  type="tel"
                  autoComplete="tel"
                  value={contactPhone}
                  onChange={(e) => {
                    setContactPhone(e.target.value);
                    setFormErrors((p) => ({ ...p, contactPhone: undefined }));
                  }}
                  placeholder="+966 … or local number"
                />
                {formErrors.contactPhone && (
                  <p className="mt-1 text-sm text-red-600">
                    {formErrors.contactPhone}
                  </p>
                )}
              </div>
              <div>
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    setFormErrors((p) => ({ ...p, contactEmail: undefined }));
                  }}
                  placeholder="you@example.com"
                />
                {formErrors.contactEmail && (
                  <p className="mt-1 text-sm text-red-600">
                    {formErrors.contactEmail}
                  </p>
                )}
              </div>

              {formMessage && (
                <p className="text-sm text-red-600" role="alert">
                  {formMessage}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Sending…" : "Send offer"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={submitting}
                  onClick={closeOfferModal}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DesignerDashboard;
