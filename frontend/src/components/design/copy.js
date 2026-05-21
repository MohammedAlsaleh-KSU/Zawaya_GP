/** Friendly copy for Make My Design — i18n via useDesignCopy() */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../../i18n";

export function useDesignCopy() {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      customer: {
        title: t("design.customer.title"),
        subtitle: t("design.customer.subtitle"),
        newRequest: t("design.customer.newRequest"),
        loading: t("design.customer.loading"),
        loadError: t("design.customer.loadError"),
        emptyAll: t("design.customer.emptyAll"),
        emptyAllCta: t("design.customer.emptyAllCta"),
        emptyActive: t("design.customer.emptyActive"),
        emptyActiveHint: t("design.customer.emptyActiveHint"),
        emptyCompleted: t("design.customer.emptyCompleted"),
        emptyCompletedHint: t("design.customer.emptyCompletedHint"),
        noOffers: t("design.customer.noOffers"),
        deliveredBanner: t("design.customer.deliveredBanner"),
        completedBanner: t("design.customer.completedBanner"),
        acceptSuccess: t("design.customer.acceptSuccess"),
        approveSuccess: t("design.customer.approveSuccess"),
        rejectSuccess: t("design.customer.rejectSuccess"),
        disputeSuccess: t("design.customer.disputeSuccess"),
        disputedBanner: t("design.customer.disputedBanner"),
        emptyFiltered: t("design.customer.emptyFiltered"),
        emptyFilteredHint: t("design.customer.emptyFilteredHint"),
        emptyOffersFiltered: t("design.customer.emptyOffersFiltered"),
        emptyOffersFilteredHint: t("design.customer.emptyOffersFilteredHint"),
      },
      designer: {
        title: t("design.designer.title"),
        subtitle: t("design.designer.subtitle"),
        loadingOpen: t("design.designer.loadingOpen"),
        loadingMine: t("design.designer.loadingMine"),
        loadOpenError: t("design.designer.loadOpenError"),
        loadMineError: t("design.designer.loadMineError"),
        emptyOpen: t("design.designer.emptyOpen"),
        emptyOpenHint: t("design.designer.emptyOpenHint"),
        emptyActive: t("design.designer.emptyActive"),
        emptyActiveHint: t("design.designer.emptyActiveHint"),
        emptyCompleted: t("design.designer.emptyCompleted"),
        emptyCompletedHint: t("design.designer.emptyCompletedHint"),
        offerSuccess: t("design.designer.offerSuccess"),
        deliverSuccess: t("design.designer.deliverSuccess"),
        disputeSuccess: t("design.designer.disputeSuccess"),
        waitingReview: t("design.designer.waitingReview"),
        completedBanner: t("design.designer.completedBanner"),
        emptyRejected: t("design.designer.emptyRejected"),
        emptyRejectedHint: t("design.designer.emptyRejectedHint"),
        emptyFiltered: t("design.designer.emptyFiltered"),
        emptyFilteredHint: t("design.designer.emptyFilteredHint"),
      },
      create: {
        title: t("design.create.title"),
        subtitle: t("design.create.subtitle"),
        submit: t("design.create.submit"),
        submitting: t("design.create.submitting"),
        success: t("design.create.success"),
        validation: t("design.create.validation"),
        sketchLabel: t("design.create.sketchLabel"),
        sketchHint: t("design.create.sketchHint"),
        descriptionLabel: t("design.create.descriptionLabel"),
        descriptionPlaceholder: t("design.create.descriptionPlaceholder"),
        budgetLabel: t("design.create.budgetLabel"),
        budgetPlaceholder: t("design.create.budgetPlaceholder"),
      },
      confirm: {
        accept: {
          title: t("design.confirm.acceptTitle"),
          body: t("design.confirm.acceptBody"),
          confirm: t("design.confirm.acceptConfirm"),
        },
        approve: {
          title: t("design.confirm.approveTitle"),
          body: t("design.confirm.approveBody"),
          confirm: t("design.confirm.approveConfirm"),
        },
        reject: {
          title: t("design.confirm.rejectTitle"),
          body: t("design.confirm.rejectBody"),
          confirm: t("design.confirm.rejectConfirm"),
        },
        dispute: {
          title: t("design.confirm.disputeTitle"),
          body: t("design.confirm.disputeBody"),
          confirm: t("design.confirm.disputeConfirm"),
          label: t("design.confirm.disputeLabel"),
          placeholder: t("design.confirm.disputePlaceholder"),
        },
        deliver: {
          title: t("design.confirm.deliverTitle"),
          body: t("design.confirm.deliverBody"),
          confirm: t("design.confirm.deliverConfirm"),
        },
      },
    }),
    [t],
  );
}

export function friendlyDesignError(
  err,
  fallback = null,
) {
  const fb = fallback ?? i18n.t("common.somethingWrong");
  const data = err?.response?.data;
  const fieldMsg = data?.message;
  const raw =
    data?.error ||
    data?.detail ||
    (Array.isArray(fieldMsg) ? fieldMsg[0] : fieldMsg) ||
    (typeof fieldMsg === "string" ? fieldMsg : "") ||
    "";
  const s = String(raw).toLowerCase();
  if (s.includes("unauthorized") || s.includes("not authorized")) {
    return i18n.t("common.noPermission");
  }
  if (s.includes("not found")) {
    return i18n.t("common.notFound");
  }
  if (s.includes("no longer open")) {
    return i18n.t("common.noLongerOpen");
  }
  if (s.includes("delivered")) {
    return raw || fb;
  }
  return raw || fb;
}
