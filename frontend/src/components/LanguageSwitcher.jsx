import { useTranslation } from "react-i18next";

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  function setLang(code) {
    i18n.changeLanguage(code);
  }

  const isAr = i18n.language?.startsWith("ar");

  return (
    <div
      className="flex items-center rounded-sm border border-white/20 overflow-hidden text-xs font-semibold"
      role="group"
      aria-label={t("nav.language")}
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`px-2.5 py-1.5 transition-colors ${
          !isAr
            ? "bg-accent text-heritage"
            : "text-stone-300/90 hover:text-parchment"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("ar")}
        className={`px-2.5 py-1.5 transition-colors ${
          isAr
            ? "bg-accent text-heritage"
            : "text-stone-300/90 hover:text-parchment"
        }`}
      >
        عربي
      </button>
    </div>
  );
}

export default LanguageSwitcher;
