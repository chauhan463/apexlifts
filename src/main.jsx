import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { moveOldStorage } from "./utils/moveOldStorage";

moveOldStorage();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
