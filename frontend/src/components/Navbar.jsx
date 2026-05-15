import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";

const navLink =
  "text-stone-300/90 hover:text-accent transition-colors duration-200 text-sm font-medium";

const navBtnPrimary =
  "px-4 py-2 rounded-sm bg-accent text-heritage font-semibold text-sm tracking-wide hover:bg-accent-hover transition-colors duration-200";

const accountGroup =
  "flex flex-wrap items-center gap-x-4 gap-y-2 sm:border-l sm:border-white/15 sm:pl-5";

function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const { info } = useNotification();

  function handleLogout() {
    logout();
    info("You have been logged out.");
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
          aria-label="Zawaya home"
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

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 justify-start sm:justify-end">
          {!isAuthenticated && (
            <Link to="/" className={navLink}>
              Home
            </Link>
          )}

          {isAuthenticated ? (
            <>
              {isCustomer && (
                <>
                  <Link to="/tile-matching" className={navLink}>
                    Tile matching
                  </Link>
                  <Link to="/furniture-suggestions" className={navLink}>
                    Room ideas
                  </Link>
                  <Link to="/make-my-design/customer" className={navLink}>
                    Customer dashboard
                  </Link>
                </>
              )}
              {isDesigner && (
                <Link to="/make-my-design/designer" className={navLink}>
                  Designer dashboard
                </Link>
              )}
              {isVendor && (
                <>
                  <Link to="/" className={navLink}>
                    Home
                  </Link>
                  <Link to="/vendor" className={navLink}>
                    Supplier hub
                  </Link>
                </>
              )}
              <div className={accountGroup}>
                <Link to="/profile" className={navLink}>
                  Profile
                </Link>
                <Link to="/contact" className={navLink}>
                  Need help?
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={navBtnPrimary}
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/contact" className={navLink}>
                Need help?
              </Link>
              <Link to="/login" className={navLink}>
                Login
              </Link>
              <Link to="/signup" className={navBtnPrimary}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
