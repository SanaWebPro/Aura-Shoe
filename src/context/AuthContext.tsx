import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ClerkProvider, useAuth, useClerk, useUser } from '@clerk/react';
import { useStore } from './StoreContext';

export interface AppAuthContextValue {
  authConfigured: boolean;
  clerkServerConfigured: boolean;
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  userEmail: string | null;
  userFullName: string | null;
  userImageUrl: string | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const UNCONFIGURED_AUTH: AppAuthContextValue = {
  authConfigured: false,
  clerkServerConfigured: false,
  isLoaded: false,
  isSignedIn: false,
  userId: null,
  userEmail: null,
  userFullName: null,
  userImageUrl: null,
  getToken: async () => null,
  signOut: async () => {},
};

const AppAuthContext = createContext<AppAuthContextValue>(UNCONFIGURED_AUTH);

export const CLERK_COSMIC_APPEARANCE = {
  variables: {
    colorPrimary: '#7C3AED',
    colorBackground: '#161133',
    colorInput: '#0E0A22',
    colorInputForeground: '#F8F7FF',
    colorForeground: '#F8F7FF',
    colorMutedForeground: '#C8BFEF',
    colorDanger: '#FB7185',
    colorSuccess: '#34D399',
    colorNeutral: '#C8BFEF',
    borderRadius: '0.375rem',
    fontFamily: 'inherit',
  },
  elements: {
    cardBox: 'max-w-[calc(100vw-2rem)] shadow-2xl',
    card: 'bg-[#161133] border border-[#352A68] shadow-2xl max-w-full',
    modalBackdrop: 'overflow-y-auto p-4',
    modalContent: 'my-auto max-h-[calc(100vh-2rem)] overflow-y-auto',
    headerTitle: 'text-[#F8F7FF] font-bold',
    headerSubtitle: 'text-[#C8BFEF]',
    socialButtonsBlockButton:
      'bg-[#1C153E] border border-[#453880] text-[#F8F7FF] hover:bg-[#271E54]',
    socialButtonsBlockButtonText: 'text-[#F8F7FF] font-medium',
    dividerLine: 'bg-[#352A68]',
    dividerText: 'text-[#9E92CA]',
    formFieldLabel: 'text-[#F8F7FF] text-xs font-semibold',
    formFieldInput:
      'bg-[#0E0A22] border-[#453880] text-[#F8F7FF] placeholder:text-[#9E92CA] focus:border-[#A855F7]',
    formButtonPrimary:
      'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:opacity-95 text-white font-semibold border-0',
    footerActionText: 'text-[#C8BFEF]',
    footerActionLink: 'text-[#C084FC] hover:text-[#E879F9]',
    identityPreviewText: 'text-[#F8F7FF]',
    identityPreviewEditButton: 'text-[#C084FC]',
    userButtonPopoverCard: 'bg-[#161133] border border-[#352A68] text-[#F8F7FF]',
    userButtonPopoverActionButton: 'text-[#F8F7FF] hover:bg-[#271E54]',
    userButtonPopoverActionButtonText: 'text-[#F8F7FF]',
    userButtonPopoverActionButtonIcon: 'text-[#C8BFEF]',
    userPreviewMainIdentifier: 'text-[#F8F7FF]',
    userPreviewSecondaryIdentifier: 'text-[#C8BFEF]',
    alert: 'w-full max-w-full overflow-hidden',
    alertText: 'text-[#F8F7FF] min-w-0 break-words whitespace-normal',
  },
};

function readVitePublishableKey(): string | null {
  const raw = (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined) || '';
  const trimmed = raw.trim();
  return trimmed.startsWith('pk_') ? trimmed : null;
}

const ClerkAuthBridge: React.FC<{
  clerkServerConfigured: boolean;
  children: React.ReactNode;
}> = ({ clerkServerConfigured, children }) => {
  const { isLoaded: authLoaded, isSignedIn, userId, getToken } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const clerk = useClerk();

  const value = useMemo<AppAuthContextValue>(() => {
    const email =
      user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null;
    const fullName =
      user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || null;

    return {
      authConfigured: true,
      clerkServerConfigured,
      isLoaded: Boolean(authLoaded && userLoaded),
      isSignedIn: Boolean(isSignedIn),
      userId: userId || null,
      userEmail: email,
      userFullName: fullName,
      userImageUrl: user?.imageUrl || null,
      getToken: async () => {
        try {
          return await getToken();
        } catch {
          return null;
        }
      },
      signOut: async () => {
        await clerk.signOut();
      },
    };
  }, [authLoaded, userLoaded, isSignedIn, userId, user, clerkServerConfigured, getToken, clerk]);

  return <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>;
};

export const AppAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { navigate } = useStore();
  const [publishableKey, setPublishableKey] = useState<string | null>(() =>
    readVitePublishableKey()
  );
  const [clerkServerConfigured, setClerkServerConfigured] = useState(false);
  const [configChecked, setConfigChecked] = useState(false);

  // Fetch /api/config so runtime publishable key and server-verification status stay accurate
  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: {
          clerkPublishableKey?: string | null;
          clerkConfigured?: boolean;
          clerkServerConfigured?: boolean;
        } | null) => {
          const key =
            typeof data?.clerkPublishableKey === 'string' ? data.clerkPublishableKey.trim() : '';
          if (key.startsWith('pk_')) {
            setPublishableKey((prev) => prev || key);
          }
          setClerkServerConfigured(Boolean(data?.clerkServerConfigured ?? data?.clerkConfigured));
        }
      )
      .catch(() => {})
      .finally(() => setConfigChecked(true));
  }, []);

  if (!publishableKey) {
    return (
      <AppAuthContext.Provider value={{ ...UNCONFIGURED_AUTH, isLoaded: configChecked }}>
        {children}
      </AppAuthContext.Provider>
    );
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to)}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
      appearance={CLERK_COSMIC_APPEARANCE}
    >
      <ClerkAuthBridge clerkServerConfigured={clerkServerConfigured}>{children}</ClerkAuthBridge>
    </ClerkProvider>
  );
};

export function useAppAuth(): AppAuthContextValue {
  return useContext(AppAuthContext);
}
