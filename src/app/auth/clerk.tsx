import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/react';

export type ClerkBridge = {
  enabled: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  email?: string;
  name?: string;
};

const disabledBridge: ClerkBridge = {
  enabled: false,
  isLoaded: true,
  isSignedIn: false,
  getToken: async () => null,
  signOut: async () => undefined,
};

const ClerkBridgeContext = createContext<ClerkBridge>(disabledBridge);

function EnabledClerkBridge({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useClerkAuth();
  const { user } = useClerkUser();
  const value = useMemo<ClerkBridge>(() => ({
    enabled: true,
    isLoaded: Boolean(isLoaded),
    isSignedIn: Boolean(isSignedIn),
    getToken,
    signOut,
    email: user?.primaryEmailAddress?.emailAddress,
    name: [user?.firstName, user?.lastName].filter(Boolean).join(' ') || undefined,
  }), [getToken, isLoaded, isSignedIn, signOut, user?.firstName, user?.lastName, user?.primaryEmailAddress?.emailAddress]);

  return <ClerkBridgeContext.Provider value={value}>{children}</ClerkBridgeContext.Provider>;
}

export function ClerkBridgeProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  if (!enabled) return <ClerkBridgeContext.Provider value={disabledBridge}>{children}</ClerkBridgeContext.Provider>;
  return <EnabledClerkBridge>{children}</EnabledClerkBridge>;
}

export function useClerkBridge() {
  return useContext(ClerkBridgeContext);
}
