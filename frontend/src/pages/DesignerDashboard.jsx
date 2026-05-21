import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import Button from "../components/Button";
import { getOpenRequests } from "../api/requests";
import {
  submitOffer,
  getMyProposals,
  deliverDesign,
  raiseDesignerDispute,
} from "../api/offers";
import { useNotification } from "../context/NotificationContext";
import { resolveMediaUrl } from "../utils/mediaUrl";
import { partitionDesignerProposals } from "../utils/designStatus";
import {
  applyDesignFilters,
  DEFAULT_DESIGN_FILTERS,
  toAmount,
} from "../utils/designFilters";
import DesignTabBar from "../components/design/DesignTabBar";
import OpenRequestCard from "../components/design/OpenRequestCard";
import DesignerProjectCard from "../components/design/DesignerProjectCard";
import SubmitOfferModal from "../components/design/SubmitOfferModal";
import EmptyState from "../components/design/EmptyState";
import LoadingState from "../components/design/LoadingState";
import ConfirmModal from "../components/design/ConfirmModal";
import DisputeModal from "../components/design/DisputeModal";
import DesignListFilters from "../components/design/DesignListFilters";
import CelebrationModal from "../components/design/CelebrationModal";
import { useCelebration } from "../hooks/useCelebration";
import { useDesignCopy, friendlyDesignError } from "../components/design/copy";

const TAB_OPEN = "open";
const TAB_MINE = "mine";
const TAB_REJECTED = "rejected";
const TAB_COMPLETED = "completed";

function DesignerDashboard() {
  const { t } = useTranslation();
  const COPY = useDesignCopy();
  const { user } = useAuth();
  const { success, error: notifyError } = useNotification();
  const [tab, setTab] = useState(TAB_OPEN);

  const [requests, setRequests] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [loadingOpen, setLoadingOpen] = useState(true);
  const [loadingMine, setLoadingMine] = useState(true);
  const [errorOpen, setErrorOpen] = useState(null);
  const [errorMine, setErrorMine] = useState(null);

  const [offerFor, setOfferFor] = useState(null);
  const [price, setPrice] = useState("");
  const [expectedTime, setExpectedTime] = useState("");
  const [message, setMessage] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [formMessage, setFormMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [disputeFor, setDisputeFor] = useState(null);
  const [listFilters, setListFilters] = useState(DEFAULT_DESIGN_FILTERS);

  const loadOpen = useCallback(async () => {
    setLoadingOpen(true);
    setErrorOpen(null);
    try {
      const { data } = await getOpenRequests();
      const list = Array.isArray(data) ? data : (data?.results ?? []);
      setRequests(list);
    } catch (err) {
      const message = friendlyDesignError(err, COPY.designer.loadOpenError);
      setErrorOpen(message);
      notifyError(message);
    } finally {
      setLoadingOpen(false);
    }
  }, [notifyError]);

  const loadMine = useCallback(async () => {
    setLoadingMine(true);
    setErrorMine(null);
    try {
      const { data } = await getMyProposals();
      const list = Array.isArray(data) ? data : (data?.results ?? []);
      setProposals(list);
    } catch (err) {
      const message = friendlyDesignError(err, COPY.designer.loadMineError);
      setErrorMine(message);
      notifyError(message);
    } finally {
      setLoadingMine(false);
    }
  }, [notifyError]);

  useEffect(() => {
    loadOpen();
    loadMine();
  }, [loadOpen, loadMine]);

  const {
    active: activeProjects,
    rejected: rejectedProjects,
    completed: completedProjects,
  } = partitionDesignerProposals(proposals);

  const celebration = useCelebration(
    "accepted-offer",
    proposals,
    loadingMine,
  );

  useEffect(() => {
    setListFilters(DEFAULT_DESIGN_FILTERS);
  }, [tab]);

  const filteredOpenRequests = useMemo(
    () =>
      applyDesignFilters(
        requests,
        listFilters,
        (r) => toAmount(r.budget),
        (r) => r.created_at,
      ),
    [requests, listFilters],
  );

  const filteredActiveProjects = useMemo(
    () =>
      applyDesignFilters(activeProjects, listFilters, (p) => toAmount(p.price)),
    [activeProjects, listFilters],
  );

  function renderSortBar(sourceList) {
    if (sourceList.length === 0) return null;
    return (
      <DesignListFilters filters={listFilters} onChange={setListFilters} />
    );
  }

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
      next.price = t("validation.offerPriceNumber");
    } else if (priceNum <= 0) {
      next.price = t("validation.offerPricePositive");
    }
    if (!expectedTime.trim()) {
      next.expectedTime = t("validation.offerTimeRequired");
    }
    if (!message.trim()) {
      next.message = t("validation.offerMessageRequired");
    }
    const phone = contactPhone.trim();
    if (!phone) {
      next.contactPhone = t("validation.offerPhoneRequired");
    } else if (phone.replace(/\D/g, "").length < 7) {
      next.contactPhone = t("validation.offerPhoneInvalid");
    }
    const email = contactEmail.trim();
    if (!email) {
      next.contactEmail = t("validation.offerEmailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.contactEmail = t("validation.offerEmailInvalid");
    }
    return next;
  }

  async function handleSubmitOffer(e) {
    e.preventDefault();
    if (!offerFor) return;

    const nextErrors = validateOffer();
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormMessage(COPY.create.validation);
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
      success(COPY.designer.offerSuccess);
      setOfferFor(null);
      await loadOpen();
      await loadMine();
      setTab(TAB_MINE);
    } catch (err) {
      const msg = friendlyDesignError(err, t("validation.sendOfferFailed"));
      setFormMessage(msg);
      notifyError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function runProjectAction(key, fn, successMsg) {
    setBusyKey(key);
    try {
      await fn();
      success(successMsg);
      setConfirm(null);
      setDisputeFor(null);
      await loadOpen();
      await loadMine();
    } catch (err) {
      notifyError(friendlyDesignError(err));
    } finally {
      setBusyKey(null);
    }
  }

  function runConfirmed() {
    if (!confirm) return;
    const { type, requestId } = confirm;
    if (type === "deliver") {
      runProjectAction(
        `deliver-${requestId}`,
        () => deliverDesign(requestId),
        COPY.designer.deliverSuccess,
      );
    }
  }

  function submitDispute(message) {
    if (!disputeFor) return;
    const requestId = disputeFor;
    runProjectAction(
      `dispute-${requestId}`,
      () => raiseDesignerDispute(requestId, message),
      COPY.designer.disputeSuccess,
    );
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
          {COPY.designer.title}
        </h1>
        <p className="mt-2 text-sm text-ink-muted max-w-xl leading-relaxed">
          {COPY.designer.subtitle}
        </p>
      </div>

      <DesignTabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: TAB_OPEN, label: t("design.tabs.open") },
          {
            id: TAB_MINE,
            label: t("design.tabs.myProjectsCount", {
              count: activeProjects.length,
            }),
          },
          {
            id: TAB_REJECTED,
            label: t("design.tabs.notSelectedCount", {
              count: rejectedProjects.length,
            }),
          },
          {
            id: TAB_COMPLETED,
            label: t("design.tabs.completedCount", {
              count: completedProjects.length,
            }),
          },
        ]}
      />

      {tab === TAB_OPEN && (
        <>
          {loadingOpen && <LoadingState message={COPY.designer.loadingOpen} />}
          {errorOpen && !loadingOpen && (
            <EmptyState
              icon="!"
              title={t("common.errorTitle")}
              description={errorOpen}
              actionLabel={t("common.retry")}
              onAction={loadOpen}
            />
          )}
          {!loadingOpen && !errorOpen && requests.length === 0 && (
            <EmptyState
              title={COPY.designer.emptyOpen}
              description={COPY.designer.emptyOpenHint}
            />
          )}
          {!loadingOpen && !errorOpen && requests.length > 0 && (
            <div className="space-y-4">
              {renderSortBar(requests)}
            <ul className="grid gap-5 sm:grid-cols-2">
              {filteredOpenRequests.map((req) => {
                const myPending =
                  Array.isArray(req.proposals) &&
                  req.proposals.some(
                    (p) =>
                      p.status === "pending" && p.designer_id === user?.id,
                  );
                return (
                  <li key={req.id}>
                    <OpenRequestCard
                      request={req}
                      imageUrl={resolveMediaUrl(req.sketch_image)}
                      hasPendingOffer={myPending}
                      onSubmitOffer={() => openOfferModal(req)}
                    />
                  </li>
                );
              })}
            </ul>
            </div>
          )}
        </>
      )}

      {tab === TAB_MINE && (
        <>
          {loadingMine && <LoadingState message={COPY.designer.loadingMine} />}
          {errorMine && !loadingMine && (
            <EmptyState
              icon="!"
              title={t("common.errorTitle")}
              description={errorMine}
              actionLabel={t("common.retry")}
              onAction={loadMine}
            />
          )}
          {!loadingMine && !errorMine && activeProjects.length === 0 && (
            <EmptyState
              title={COPY.designer.emptyActive}
              description={COPY.designer.emptyActiveHint}
            />
          )}
          {!loadingMine && !errorMine && activeProjects.length > 0 && (
            <div className="space-y-4">
              {renderSortBar(activeProjects)}
            <ul className="space-y-6">
              {filteredActiveProjects.map((p) => (
                <li key={p.id}>
                  <DesignerProjectCard
                    proposal={p}
                    busyKey={busyKey}
                    onDeliver={() =>
                      setConfirm({ type: "deliver", requestId: p.request })
                    }
                    onDispute={() => setDisputeFor(p.request)}
                  />
                </li>
              ))}
            </ul>
            </div>
          )}
        </>
      )}

      {tab === TAB_REJECTED && (
        <>
          {loadingMine && <LoadingState message={COPY.designer.loadingMine} />}
          {errorMine && !loadingMine && (
            <EmptyState
              icon="!"
              title={t("common.errorTitle")}
              description={errorMine}
              actionLabel={t("common.retry")}
              onAction={loadMine}
            />
          )}
          {!loadingMine && !errorMine && rejectedProjects.length === 0 && (
            <EmptyState
              title={COPY.designer.emptyRejected}
              description={COPY.designer.emptyRejectedHint}
            />
          )}
          {!loadingMine && !errorMine && rejectedProjects.length > 0 && (
            <ul className="space-y-6">
              {rejectedProjects.map((p) => (
                <li key={p.id}>
                  <DesignerProjectCard proposal={p} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === TAB_COMPLETED && (
        <>
          {loadingMine && <LoadingState message={COPY.designer.loadingMine} />}
          {errorMine && !loadingMine && (
            <EmptyState
              icon="!"
              title={t("common.errorTitle")}
              description={errorMine}
              actionLabel={t("common.retry")}
              onAction={loadMine}
            />
          )}
          {!loadingMine && !errorMine && completedProjects.length === 0 && (
            <EmptyState
              title={COPY.designer.emptyCompleted}
              description={COPY.designer.emptyCompletedHint}
            />
          )}
          {!loadingMine && !errorMine && completedProjects.length > 0 && (
            <ul className="space-y-6">
              {completedProjects.map((p) => (
                <li key={p.id}>
                  <DesignerProjectCard proposal={p} readOnly />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <SubmitOfferModal
        request={offerFor}
        price={price}
        expectedTime={expectedTime}
        message={message}
        contactPhone={contactPhone}
        contactEmail={contactEmail}
        formErrors={formErrors}
        formMessage={formMessage}
        submitting={submitting}
        onClose={closeOfferModal}
        onSubmit={handleSubmitOffer}
        onPriceChange={(v) => {
          setPrice(v);
          setFormErrors((p) => ({ ...p, price: undefined }));
        }}
        onExpectedTimeChange={(v) => {
          setExpectedTime(v);
          setFormErrors((p) => ({ ...p, expectedTime: undefined }));
        }}
        onMessageChange={(v) => {
          setMessage(v);
          setFormErrors((p) => ({ ...p, message: undefined }));
        }}
        onPhoneChange={(v) => {
          setContactPhone(v);
          setFormErrors((p) => ({ ...p, contactPhone: undefined }));
        }}
        onEmailChange={(v) => {
          setContactEmail(v);
          setFormErrors((p) => ({ ...p, contactEmail: undefined }));
        }}
      />

      <ConfirmModal
        open={Boolean(confirm)}
        title={COPY.confirm.deliver.title}
        body={COPY.confirm.deliver.body}
        confirmLabel={COPY.confirm.deliver.confirm}
        busy={Boolean(busyKey)}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      />

      <CelebrationModal
        open={celebration.open}
        title={celebration.title}
        message={celebration.message}
        onClose={celebration.dismiss}
      />

      <DisputeModal
        open={Boolean(disputeFor)}
        title={COPY.confirm.dispute.title}
        body={COPY.confirm.dispute.body}
        label={COPY.confirm.dispute.label}
        placeholder={COPY.confirm.dispute.placeholder}
        confirmLabel={COPY.confirm.dispute.confirm}
        busy={Boolean(busyKey)}
        onConfirm={submitDispute}
        onCancel={() => !busyKey && setDisputeFor(null)}
      />
    </div>
  );
}

export default DesignerDashboard;
