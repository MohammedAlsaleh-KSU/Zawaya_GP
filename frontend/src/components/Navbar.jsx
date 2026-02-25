// Import Link component from React Router.
// Link allows navigation between routes without reloading the page.
import { Link } from "react-router-dom";

// Import translation hook from react-i18next.
// This allows us to translate text dynamically.
import { useTranslation } from "react-i18next";

// Import our custom language hook from Context.
// This gives access to global language state and toggle function.
import { useLanguage } from "../context/LanguageContext";

function Navbar() {
  // useTranslation() provides:
  // - t() → function that translates text keys
  //   Example: t("brand") → "ZAWAYA" or "زوايا"
  const { t } = useTranslation();

  // useLanguage() provides:
  // - language → current active language ("en" or "ar")
  // - toggleLanguage → function to switch languages
  const { language, toggleLanguage } = useLanguage();

  return (
    // <nav> is just semantic HTML for navigation bar
    <nav>
      {/* Display the translated brand name */}
      <h2>{t("brand")}</h2>

      {/* Navigation link to Home page */}
      <Link to="/">{t("nav_home")}</Link>

      {" | "}

      {/* Navigation link to Login page */}
      <Link to="/login">{t("nav_login")}</Link>

      {" | "}

      {/* Language toggle button */}
      <button onClick={toggleLanguage}>
        {/* 
          If current language is English,
          show "AR" as the button label (meaning switch to Arabic).
          If current language is Arabic,
          show "EN" (meaning switch to English).
        */}
        {language === "en" ? "AR" : "EN"}
      </button>
    </nav>
  );
}

// Export component so it can be used in App.jsx
export default Navbar;
