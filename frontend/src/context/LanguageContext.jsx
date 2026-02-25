// Import React tools:
// - createContext → creates a shared global container
// - useContext → allows components to read data from that container
// - useState → creates reactive state (triggers re-render when updated)
import { createContext, useContext, useState } from "react";

// Import the i18n translation engine
// This is what actually handles language switching internally
import i18n from "../i18n/i18n";

// Create a Context object.
// Think of this as creating a global communication channel.
// It does not store data yet.
const LanguageContext = createContext();

// LanguageProvider is a React component.
// It wraps parts of the app and provides shared language state to them.
export function LanguageProvider({ children }) {
  // Create a piece of React state called "language".
  // Initial value comes from i18n's current language.
  // setLanguage() updates the state and causes re-render.
  const [language, setLanguage] = useState(i18n.language);

  // Function to switch between English and Arabic.
  // This will:
  // 1. Decide the new language.
  // 2. Tell i18n to change language.
  // 3. Update React state so components re-render.
  const toggleLanguage = () => {
    const newLang = language === "en" ? "ar" : "en";

    // Update translation engine
    i18n.changeLanguage(newLang);

    // Update React state (this triggers re-render)
    setLanguage(newLang);
  };

  // The Provider makes data available to all components inside it.
  // We expose:
  // - language → current active language
  // - toggleLanguage → function to switch languages
  return (
    <LanguageContext.Provider value={{ language, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

// Custom hook for easier usage.
// Instead of writing useContext(LanguageContext) everywhere,
// components can just call useLanguage().
export function useLanguage() {
  return useContext(LanguageContext);
}
