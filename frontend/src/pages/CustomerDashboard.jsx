import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../components/Card";
import Button from "../components/Button";
import { getMyRequests } from "../api/requests";
import { acceptOffer } from "../api/offers";
import { useNotification } from "../context/NotificationContext";
import { resolveMediaUrl } from "../utils/mediaUrl";
import { getApiErrorMessage } from "../utils/apiErrors";

function statusLabel(status) {
  if (status === "open") return "Open";
  if (status === "in_progress") return "In progress";
  return status?.replace(/_/g, " ") || "—";
}

function proposalStatusLabel(status) {
  if (status === "pending") return "Pending";
  if (status === "accepted") return "Accepted";
  if (status === "rejected") return "Rejected";
  return status || "—";
}

function CustomerDashboard() {
  const { success, error: notifyError } = useNotification();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [acceptingId, setAcceptingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await getMyRequests();
      const list = Array.isArray(data) ? data : data?.results ?? [];
      setRequests(list);
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not load your requests.");
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAccept(proposalId) {
    setAcceptingId(proposalId);
    try {
      await acceptOffer(proposalId);
      success("Offer accepted. Your project is now in progress.");
      await load();
      setExpandedId(null);
    } catch (err) {
      notifyError(getApiErrorMessage(err, "Could not accept this offer."));
    } finally {
      setAcceptingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            My design requests
          </h1>
          <p className="mt-2 text-sm text-gray-600 max-w-xl">
            Track your requests and review offers from designers.
          </p>
        </div>
        <Link
          to="/make-my-design/request"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors duration-200 bg-black text-white hover:bg-gray-900 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-black/20"
        >
          New request
        </Link>
      </div>

      {loading && (
        <p className="text-sm text-gray-500">Loading your requests…</p>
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
            You have not created any design requests yet.
          </p>
          <Link
            to="/make-my-design/request"
            className="inline-block mt-4 text-sm font-medium text-gray-900 underline"
          >
            Create your first request
          </Link>
        </Card>
      )}

      {!loading && !error && requests.length > 0 && (
        <ul className="space-y-4">
          {requests.map((req) => {
            const isOpen = expandedId === req.id;
            const proposals = Array.isArray(req.proposals) ? req.proposals : [];
            const imgSrc = resolveMediaUrl(req.sketch_image);

            return (
              <li key={req.id}>
                <Card>
                  <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex gap-4 min-w-0">
                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt=""
                          className="h-20 w-20 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          Request #{req.id}
                        </p>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                          {req.description}
                        </p>
                        <p className="mt-2 text-xs text-gray-500">
                          Budget:{" "}
                          <span className="font-medium text-gray-700">
                            {req.budget != null ? Number(req.budget).toLocaleString() : "—"}
                          </span>
                          {" · "}
                          Status:{" "}
                          <span className="font-medium text-gray-700">
                            {statusLabel(req.status)}
                          </span>
                          {req.created_at && (
                            <>
                              {" · "}
                              {new Date(req.created_at).toLocaleDateString()}
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setExpandedId(isOpen ? null : req.id)
                      }
                    >
                      {isOpen ? "Hide offers" : `Offers (${proposals.length})`}
                    </Button>
                  </div>

                  {isOpen && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      {proposals.length === 0 ? (
                        <p className="text-sm text-gray-500">
                          No offers yet. Designers can submit proposals while
                          this request is open.
                        </p>
                      ) : (
                        <ul className="space-y-4">
                          {proposals.map((p) => {
                            const canAccept =
                              req.status === "open" &&
                              p.status === "pending";
                            return (
                              <li
                                key={p.id}
                                className="rounded-lg border border-gray-100 bg-gray-50/80 p-4"
                              >
                                <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-start">
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">
                                      {p.designer_username
                                        ? `@${p.designer_username}`
                                        : `Designer #${p.designer_id ?? "—"}`}
                                    </p>
                                    <p className="mt-1 text-sm text-gray-600">
                                      Price:{" "}
                                      <span className="font-medium">
                                        {p.price != null
                                          ? Number(p.price).toLocaleString()
                                          : "—"}
                                      </span>
                                      {" · "}
                                      Time: {p.expected_time || "—"}
                                    </p>
                                    <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                                      {p.message}
                                    </p>
                                    {(p.contact_phone || p.contact_email) && (
                                      <div className="mt-3 text-sm text-gray-700 space-y-1">
                                        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                                          Designer contact
                                        </p>
                                        {p.contact_phone ? (
                                          <p>
                                            <a
                                              href={`tel:${String(p.contact_phone).replace(/\s/g, "")}`}
                                              className="font-medium text-gray-900 underline decoration-gray-300 hover:decoration-gray-600"
                                            >
                                              {p.contact_phone}
                                            </a>
                                          </p>
                                        ) : null}
                                        {p.contact_email ? (
                                          <p>
                                            <a
                                              href={`mailto:${encodeURIComponent(p.contact_email)}`}
                                              className="font-medium text-gray-900 underline decoration-gray-300 hover:decoration-gray-600 break-all"
                                            >
                                              {p.contact_email}
                                            </a>
                                          </p>
                                        ) : null}
                                      </div>
                                    )}
                                    <p className="mt-2 text-xs text-gray-500">
                                      Offer status:{" "}
                                      {proposalStatusLabel(p.status)}
                                    </p>
                                  </div>
                                  {canAccept && (
                                    <Button
                                      type="button"
                                      disabled={acceptingId === p.id}
                                      onClick={() => handleAccept(p.id)}
                                    >
                                      {acceptingId === p.id
                                        ? "Accepting…"
                                        : "Accept offer"}
                                    </Button>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default CustomerDashboard;
