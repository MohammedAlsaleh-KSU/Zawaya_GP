import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";
import LanguageSwitcher from "./LanguageSwitcher";

const navLink =
  "text-stone-300/90 hover:text-accent transition-colors duration-200 text-sm font-medium";

const navBtnPrimary =
  "px-4 py-2 rounded-sm bg-accent text-heritage font-semibold text-sm tracking-wide hover:bg-accent-hover transition-colors duration-200";

const accountGroup =
  "flex flex-wrap items-center gap-x-4 gap-y-2 sm:border-s sm:border-white/15 sm:ps-5";

function Navbar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const { info } = useNotification();

  function handleLogout() {
    logout();
    info(t("nav.loggedOut"));
    navigate("/login", { replace: true });
  }

  const isCustomer = user?.role === ROLES.CUSTOMER;
  const isDesigner = user?.role === ROLES.DESIGNER;
  const isVendor = user?.role === ROLES.VENDOR;

  return (
    <header className="sticky top-0 z-50 bg-heritage/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/"
          className="flex items-center shrink-0 gap-3"
          aria-label={t("nav.zawayaHome")}
        >
          <img
            src="/zawaya-logo.png"
            alt=""
            width={48}
            height={48}
            className="h-11 w-11 sm:h-12 sm:w-12 shrink-0 object-contain"
            decoding="async"
          />
          <span className="font-display text-lg text-parchment/95 tracking-wide hidden sm:inline">
            Zawaya
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 justify-start sm:justify-end">
          <LanguageSwitcher />

          {!isAuthenticated && (
            <Link to="/" className={navLink}>
              {t("nav.home")}
            </Link>
          )}

          {isAuthenticated ? (
            <>
              {isCustomer && (
                <>
                  <Link to="/tile-matching" className={navLink}>
                    {t("nav.tileMatching")}
                  </Link>
                  <Link to="/furniture-suggestions" className={navLink}>
                    {t("nav.roomIdeas")}
                  </Link>
                  <Link to="/make-my-design/customer" className={navLink}>
                    {t("nav.customerDashboard")}
                  </Link>
                </>
              )}
              {isDesigner && (
                <Link to="/make-my-design/designer" className={navLink}>
                  {t("nav.designerDashboard")}
                </Link>
              )}
              {isVendor && (
                <>
                  <Link to="/" className={navLink}>
                    {t("nav.home")}
                  </Link>
                  <Link to="/vendor" className={navLink}>
                    {t("nav.supplierHub")}
                  </Link>
                </>
              )}
              <div className={accountGroup}>
                <Link to="/profile" className={navLink}>
                  {t("nav.profile")}
                </Link>
                <Link to="/contact" className={navLink}>
                  {t("nav.needHelp")}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={navBtnPrimary}
                >
                  {t("nav.logout")}
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/contact" className={navLink}>
                {t("nav.needHelp")}
              </Link>
              <Link to="/login" className={navLink}>
                {t("nav.login")}
              </Link>
              <Link to="/signup" className={navBtnPrimary}>
                {t("nav.signUp")}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
