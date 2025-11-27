import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ClerkProvider } from "@clerk/clerk-react";

const rootEl = document.getElementById("root");
if (!rootEl) {
  console.error("No #root element found in client/index.html");
  throw new Error("Missing #root element");
}

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const root = createRoot(rootEl);

if (!clerkPublishableKey) {
  console.warn("VITE_CLERK_PUBLISHABLE_KEY is not set. Clerk UI will be disabled.");
  root.render(<App />);
} else {
  root.render(
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <App />
    </ClerkProvider>
  );
}
