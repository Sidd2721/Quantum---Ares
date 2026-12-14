
  import { createRoot } from "react-dom/client";
  import { ClerkProvider } from '@clerk/react';
  import App from "./app/App";
  import "./styles/index.css";

  const clerkPublishableKey = String(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '').trim();
  const app = clerkPublishableKey ? <ClerkProvider publishableKey={clerkPublishableKey}><App /></ClerkProvider> : <App />;

  createRoot(document.getElementById("root")!).render(app);
  
