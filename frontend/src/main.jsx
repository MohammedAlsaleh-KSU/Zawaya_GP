import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./i18n";
import "./index.css";
import App from "./App.jsx";

// Find the <div id="root"></div> in index.html
// and mount the entire React app inside it.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Enables routing across the whole app */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
