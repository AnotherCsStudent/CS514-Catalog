import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { handleAuthCallback } from "@netlify/identity";

import "./index.css";
import App from "./App.jsx";
import PlannerProvider from "./state/PlannerProvider.jsx";
import { loadSchedule } from "./data/load.js";

const root = createRoot(document.getElementById("root"));

async function startApp() {
  const authParams = new URLSearchParams(window.location.hash.slice(1));
  const returningFromLogin =
    authParams.has("access_token") || authParams.has("confirmation_token");

  if (returningFromLogin) {
    root.render(<p className="app-loading">Finishing sign-in…</p>);

    try {
      const result = await handleAuthCallback();

      if (!result) {
        throw new Error("Netlify could not finish this sign-in.");
      }
    } catch (error) {
      window.alert(error.message || "Sign-in failed. Please try again.");
    } finally {
      window.history.replaceState(null, "", "/account");
    }
  }

  root.render(<p className="app-loading">Loading class schedule…</p>);

  const { error, catalogError } = await loadSchedule();

  root.render(
    <StrictMode>
      <BrowserRouter>
        <PlannerProvider>
          <App loadError={error} catalogError={catalogError} />
        </PlannerProvider>
      </BrowserRouter>
    </StrictMode>
  );
}

startApp();