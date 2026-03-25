import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="text-xl font-semibold tracking-tight">
          ZAWAYA
        </Link>

        {/* Navigation */}
        <nav className="flex items-center gap-8 text-sm font-medium">
          <Link
            to="/"
            className="text-gray-500 hover:text-gray-900 transition-colors duration-200"
          >
            Home
          </Link>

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
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
