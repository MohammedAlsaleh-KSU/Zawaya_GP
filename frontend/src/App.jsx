import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";

import MakeMyDesignRequest from "./pages/MakeMyDesignRequest";
import CustomerDashboard from "./pages/CustomerDashboard";
import DesignerDashboard from "./pages/DesignerDashboard";

import TileMatching from "./pages/TileMatching";
import FurnitureSuggestions from "./pages/FurnitureSuggestions";

function App() {
  return (
    <Layout>
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/profile" element={<Profile />} />

          <Route
            path="/make-my-design/request"
            element={<MakeMyDesignRequest />}
          />
          <Route
            path="/make-my-design/customer"
            element={<CustomerDashboard />}
          />
          <Route
            path="/make-my-design/designer"
            element={<DesignerDashboard />}
          />

          <Route path="/tile-matching" element={<TileMatching />} />
          <Route
            path="/furniture-suggestions"
            element={<FurnitureSuggestions />}
          />
        </Routes>
      </div>
    </Layout>
  );
}

export default App;
