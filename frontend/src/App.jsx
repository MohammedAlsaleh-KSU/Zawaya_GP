import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import NotificationCenter from "./components/NotificationCenter";
import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ROLES } from "./utils/roles";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";

import MakeMyDesignRequest from "./pages/MakeMyDesignRequest";
import CustomerDashboard from "./pages/CustomerDashboard";
import DesignerDashboard from "./pages/DesignerDashboard";
import VendorDashboard from "./pages/VendorDashboard";

import TileMatching from "./pages/TileMatching";
import FurnitureSuggestions from "./pages/FurnitureSuggestions";
import ContactUs from "./pages/ContactUs";

function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <Layout>
          <Navbar />
          <NotificationCenter />

          <div className="max-w-6xl mx-auto px-6 py-10">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/contact" element={<ContactUs />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/profile" element={<Profile />} />

                <Route
                  element={<RoleRoute allow={[ROLES.CUSTOMER, ROLES.DESIGNER]} />}
                >
                  <Route path="/tile-matching" element={<TileMatching />} />
                  <Route
                    path="/furniture-suggestions"
                    element={<FurnitureSuggestions />}
                  />
                </Route>

                <Route element={<RoleRoute allow={[ROLES.CUSTOMER]} />}>
                  <Route
                    path="/make-my-design/customer"
                    element={<CustomerDashboard />}
                  />
                  <Route
                    path="/make-my-design/request"
                    element={<MakeMyDesignRequest />}
                  />
                </Route>

                <Route element={<RoleRoute allow={[ROLES.DESIGNER]} />}>
                  <Route
                    path="/make-my-design/designer"
                    element={<DesignerDashboard />}
                  />
                </Route>

                <Route element={<RoleRoute allow={[ROLES.VENDOR]} />}>
                  <Route path="/vendor" element={<VendorDashboard />} />
                </Route>
              </Route>
            </Routes>
          </div>
        </Layout>
      </AuthProvider>
    </NotificationProvider>
  );
}

export default App;
