import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./locales/en.json";
import ar from "./locales/ar.json";

export function applyDocumentLanguage(lng) {
  const code = (lng || "en").split("-")[0];
  const isRtl = code === "ar";
  document.documentElement.lang = isRtl ? "ar" : "en";
  document.documentElement.dir = isRtl ? "rtl" : "ltr";
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    fallbackLng: "ar",
    supportedLngs: ["en", "ar"],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage"],
      caches: ["localStorage"],
      lookupLocalStorage: "zawaya_lang",
    },
  });

function syncDocument(lng) {
  applyDocumentLanguage(lng);
  document.title = i18n.t("appTitle");
}

syncDocument(i18n.language);
i18n.on("languageChanged", syncDocument);

export default i18n;
