import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import { getMyRequests } from "../api/requests";
import {
  acceptOffer,
  approveDesign,
  rejectDesign,
  raiseCustomerDispute,
} from "../api/offers";
import { useNotification } from "../context/NotificationContext";
import { resolveMediaUrl } from "../utils/mediaUrl";
import { partitionCustomerRequests } from "../utils/designStatus";
import {
  applyDesignFilters,
  DEFAULT_DESIGN_FILTERS,
  toAmount,
} from "../utils/designFilters";
import DesignTabBar from "../components/design/DesignTabBar";
import CustomerRequestCard from "../components/design/CustomerRequestCard";
import EmptyState from "../components/design/EmptyState";
import LoadingState from "../components/design/LoadingState";
import ConfirmModal from "../components/design/ConfirmModal";
import DisputeModal from "../components/design/DisputeModal";
import DesignListFilters from "../components/design/DesignListFilters";
import CelebrationModal from "../components/design/CelebrationModal";
import { useCelebration } from "../hooks/useCelebration";
import { useDesignCopy, friendlyDesignError } from "../components/design/copy";

const TAB_ACTIVE = "active";
const TAB_COMPLETED = "completed";

function CustomerDashboard() {
  const { t } = useTranslation();
  const COPY = useDesignCopy();
  const navigate = useNavigate();
  const { success, error: notifyError } = useNotification();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(TAB_ACTIVE);
  const [expandedId, setExpandedId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [disputeFor, setDisputeFor] = useState(null);
  const [listFilters, setListFilters] = useState(DEFAULT_DESIGN_FILTERS);

  const { active: activeRequests, completed: completedRequests } =
    partitionCustomerRequests(requests);
  const sourceRequests =
    tab === TAB_COMPLETED ? completedRequests : activeRequests;

  useEffect(() => {
    setListFilters(DEFAULT_DESIGN_FILTERS);
  }, [tab]);

  const celebration = useCelebration("first-offer", requests, loading);

  const visibleRequests = useMemo(
    () =>
      applyDesignFilters(
        sourceRequests,
        listFilters,
        (r) => toAmount(r.budget),
        (r) => r.created_at,
      ),
    [sourceRequests, listFilters],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await getMyRequests();
      const list = Array.isArray(data) ? data : (data?.results ?? []);
      setRequests(list);
    } catch (err) {
      const message = friendlyDesignError(err, COPY.customer.loadError);
      setError(message);
      notifyError(message);
    } finally {
      setLoading(false);
    }
  }, [notifyError]);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(key, fn, successMsg) {
    setBusyKey(key);
    try {
      await fn();
      success(successMsg);
      setConfirm(null);
      setDisputeFor(null);
      await load();
    } catch (err) {
      notifyError(friendlyDesignError(err));
    } finally {
      setBusyKey(null);
    }
  }

  function runConfirmed() {
    if (!confirm) return;
    const { type, proposalId, requestId } = confirm;
    if (type === "accept") {
      runAction(
        `accept-${proposalId}`,
        () => acceptOffer(proposalId),
        COPY.customer.acceptSuccess,
      );
    } else if (type === "approve") {
      runAction(
        `approve-${requestId}`,
        () => approveDesign(requestId),
        COPY.customer.approveSuccess,
      );
    } else if (type === "reject") {
      runAction(
        `reject-${requestId}`,
        () => rejectDesign(requestId),
        COPY.customer.rejectSuccess,
      );
    }
  }

  function submitDispute(message) {
    if (!disputeFor) return;
    runAction(
      `dispute-${disputeFor}`,
      () => raiseCustomerDispute(disputeFor, message),
      COPY.customer.disputeSuccess,
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-heritage">
            {COPY.customer.title}
          </h1>
          <p className="mt-2 text-sm text-ink-muted max-w-xl leading-relaxed">
            {COPY.customer.subtitle}
          </p>
        </div>
        <Link to="/make-my-design/request">
          <Button type="button">{COPY.customer.newRequest}</Button>
        </Link>
      </div>

      {loading && <LoadingState message={COPY.customer.loading} />}

      {error && !loading && (
        <EmptyState
          icon="!"
          title={t("common.errorTitle")}
          description={error}
          actionLabel={t("common.retry")}
          onAction={load}
        />
      )}

      {!loading && !error && requests.length > 0 && (
        <DesignTabBar
          active={tab}
          onChange={setTab}
          tabs={[
            {
              id: TAB_ACTIVE,
              label: t("design.tabs.activeCount", { count: activeRequests.length }),
            },
            {
              id: TAB_COMPLETED,
              label: t("design.tabs.completedCount", {
                count: completedRequests.length,
              }),
            },
          ]}
        />
      )}

      {!loading && !error && requests.length === 0 && (
        <EmptyState
          title={COPY.customer.emptyAll}
          description={t("design.emptyAllDesc")}
          actionLabel={COPY.customer.emptyAllCta}
          onAction={() => navigate("/make-my-design/request")}
        />
      )}

      {!loading &&
        !error &&
        sourceRequests.length === 0 &&
        requests.length > 0 && (
        <EmptyState
          title={
            tab === TAB_COMPLETED
              ? COPY.customer.emptyCompleted
              : COPY.customer.emptyActive
          }
          description={
            tab === TAB_COMPLETED
              ? COPY.customer.emptyCompletedHint
              : COPY.customer.emptyActiveHint
          }
        />
      )}

      {!loading && !error && sourceRequests.length > 0 && (
        <div className="space-y-4">
          <DesignListFilters filters={listFilters} onChange={setListFilters} />
        </div>
      )}

      {!loading && !error && visibleRequests.length > 0 && (
        <ul className="space-y-6">
          {visibleRequests.map((req) => (
            <li key={req.id}>
              <CustomerRequestCard
                request={req}
                imageUrl={resolveMediaUrl(req.sketch_image)}
                expanded={expandedId === req.id}
                onToggleExpand={() =>
                  setExpandedId(expandedId === req.id ? null : req.id)
                }
                isCompletedView={tab === TAB_COMPLETED}
                busyKey={busyKey}
                onAccept={(proposalId) =>
                  setConfirm({ type: "accept", proposalId, requestId: req.id })
                }
                onApprove={() => setConfirm({ type: "approve", requestId: req.id })}
                onReject={() => setConfirm({ type: "reject", requestId: req.id })}
                onDispute={() => setDisputeFor(req.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(confirm)}
        title={
          confirm?.type === "accept"
            ? COPY.confirm.accept.title
            : confirm?.type === "approve"
              ? COPY.confirm.approve.title
              : COPY.confirm.reject.title
        }
        body={
          confirm?.type === "accept"
            ? COPY.confirm.accept.body
            : confirm?.type === "approve"
              ? COPY.confirm.approve.body
              : COPY.confirm.reject.body
        }
        confirmLabel={
          confirm?.type === "accept"
            ? COPY.confirm.accept.confirm
            : confirm?.type === "approve"
              ? COPY.confirm.approve.confirm
              : COPY.confirm.reject.confirm
        }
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

export default CustomerDashboard;
