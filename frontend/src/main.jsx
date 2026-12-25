import React from "react";
import ReactDOM from "react-dom/client";
import { LIVE } from "./live/mode.js";

// The published site first restores the session and the competition state, so
// that every screen starts with real data.
async function start() {
  if (LIVE) await (await import("./live/client.js")).boot();
  const { default: App } = await import("./App.jsx");
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
start();
