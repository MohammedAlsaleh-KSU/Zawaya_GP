import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotification } from "../context/NotificationContext";
import { ROLES } from "../utils/roles";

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

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="text-xl font-semibold tracking-tight">
          ZAWAYA
        </Link>

        <nav className="flex items-center gap-8 text-sm font-medium">
          <Link
            to="/"
            className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
          >
            Home
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/tile-matching"
                className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Tile matching
              </Link>
              <Link
                to="/furniture-suggestions"
                className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Room ideas
              </Link>
              <Link
                to="/profile"
                className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Profile
              </Link>
              {isCustomer && (
                <Link
                  to="/make-my-design/customer"
                  className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
                >
                  Customer Dashboard
                </Link>
              )}
              {isDesigner && (
                <Link
                  to="/make-my-design/designer"
                  className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
                >
                  Designer Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 rounded-md bg-black text-white hover:bg-gray-900 transition-colors duration-200"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="px-4 py-2 rounded-md bg-black text-white hover:bg-gray-900 transition-colors duration-200"
              >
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
