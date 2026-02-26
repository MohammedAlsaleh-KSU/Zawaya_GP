import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav>
      {/* Brand / Logo */}
      <h2>ZAWAYA</h2>

      {/* Client-side navigation (no page reload) */}
      <Link to="/">Home</Link>
      {" | "}
      <Link to="/login">Login</Link>
    </nav>
  );
}

export default Navbar;
