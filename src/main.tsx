import "./lib/ist-locale";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.css";
import App from "./App";
import AppUpdater from "./components/AppUpdater/AppUpdater";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

// dayjs is IST app-wide via the alias in vite.config.ts (src/lib/dayjs-ist.js)

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      {/* reloads the app when a new build is deployed */}
      <AppUpdater />
    </BrowserRouter>
  </StrictMode>
);
