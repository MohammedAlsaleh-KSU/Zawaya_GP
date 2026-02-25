// Import the main i18next translation engine.
// This is the core library that handles language switching and translation.
import i18n from "i18next";

// Import the React integration plugin.
// This connects i18next with React so components re-render when language changes.
import { initReactI18next } from "react-i18next";

// Translation resources object.
// This contains all supported languages and their translation keys.
const resources = {
  en: {
    translation: {
      brand: "ZAWAYA",
      nav_home: "Home",
      nav_login: "Login",
      home_title: "Home",
      login_title: "Login",
    },
  },
  ar: {
    translation: {
      brand: "زوايا",
      nav_home: "الرئيسية",
      nav_login: "تسجيل الدخول",
      home_title: "الرئيسية",
      login_title: "تسجيل الدخول",
    },
  },
};

// Connect i18next to React and initialize configuration
i18n
  .use(initReactI18next) // enables React re-render on language change
  .init({
    // Initialize the translation engine with configuration
    resources, // translation data
    lng: "en", // default language
    fallbackLng: "en", // fallback if key missing
    interpolation: {
      escapeValue: false, // React already escapes output
    },
  });

export default i18n;
