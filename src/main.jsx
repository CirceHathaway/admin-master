import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { PorteroPortal } from "./components/PorteroPortal.jsx";

const isPorteroMode =
  new URLSearchParams(window.location.search).get("modo") === "checkin";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {isPorteroMode ? <PorteroPortal /> : <App />}
  </StrictMode>
);