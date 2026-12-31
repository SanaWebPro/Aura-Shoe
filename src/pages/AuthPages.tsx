import React, { useEffect } from 'react';
import { AuthenticateWithRedirectCallback, SignIn, SignUp } from '@clerk/react';
import { ArrowLeft, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAppAuth, CLERK_COSMIC_APPEARANCE } from '../context/AuthContext';
import { buildAuthPath, getRedirectFromSearch } from '../utils/authRedirect';

const MissingClerkConfigNotice: React.FC<{
  mode: 'sign-in' | 'sign-up';
  redirectTarget: string;
}> = ({ mode, redirectTarget }) => {
  const { navigate } = useStore();
  const isCheckoutRedirect = redirectTarget.startsWith('/checkout');

  return (
    <div className="max-w-lg mx-auto bg-[#161133] border border-[#352A68] rounded-sm p-7 sm:p-8 shadow-2xl">
      <div className="h-1 -mx-7 -mt-7 sm:-mx-8 sm:-mt-8 mb-6 bg-rainbow-animated" aria-hidden="true" />
      <div className="w-11 h-11 rounded-sm bg-[#271E54] border border-[#453880] flex items-center justify-center text-[#C084FC] mb-4">
        <KeyRound className="w-5 h-5" />
      </div>
      <h1 className="font-display text-2xl font-bold text-[#F8F7FF]">
        Clerk {mode === 'sign-in' ? 'Sign In' : 'Sign Up'} Not Configured
      </h1>
      <p className="text-sm text-[#C8BFEF] mt-2 leading-relaxed">
        Add your real Clerk Publishable Key (<code>VITE_CLERK_PUBLISHABLE_KEY</code>) to{' '}
        <code>.env</code> or Secrets and restart the server.
      </p>
      <div className="mt-6">
        <button
          type="button"
          onClick={() => navigate(isCheckoutRedirect ? '/cart' : '/shop')}
          className="h-10 px-5 bg-blue-purple hover:bg-[#7C3AED] text-white text-sm font-semibold rounded-sm transition-colors cursor-pointer"
        >
          {isCheckoutRedirect ? 'Back to Cart' : 'Continue Shopping'}
        </button>
      </div>
    </div>
  );
};

export const SignInPage: React.FC = () => {
  const { currentSearch, navigate, cartTotals } = useStore();
  const { authConfigured, isLoaded, isSignedIn } = useAppAuth();
  const redirectTarget = getRedirectFromSearch(currentSearch, '/');
  const isCheckoutRedirect = redirectTarget.startsWith('/checkout');

  useEffect(() => {
    if (authConfigured && isLoaded && isSignedIn) {
      navigate(redirectTarget);
    }
  }, [authConfigured, isLoaded, isSignedIn, navigate, redirectTarget]);

  const signUpHref = buildAuthPath('/sign-up', redirectTarget);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-20">
      <button
        type="button"
        onClick={() => navigate(isCheckoutRedirect ? '/cart' : '/')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8BFEF] hover:text-white mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {isCheckoutRedirect ? 'Back to Shopping Cart' : 'Back to Store'}
      </button>

      {isCheckoutRedirect && authConfigured && (
        <div className="max-w-md mx-auto mb-6 p-4 rounded-sm bg-[#1C153E] border border-[#453880] flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[#F8F7FF]">Sign in to complete your order</p>
            <p className="text-xs text-[#C8BFEF] mt-0.5">
              {cartTotals.itemCount > 0
                ? `Your ${cartTotals.itemCount} selected ${cartTotals.itemCount === 1 ? 'pair is' : 'pairs are'} saved in your cart. After signing in, you will return directly to checkout.`
                : 'After signing in, you will return directly to checkout.'}
            </p>
          </div>
        </div>
      )}

      {!authConfigured && !isLoaded ? (
        <div className="py-20 flex flex-col items-center gap-3 text-[#C8BFEF]">
          <Loader2 className="w-7 h-7 animate-spin text-[#C084FC]" />
          <p className="text-sm">Loading Clerk authentication...</p>
        </div>
      ) : authConfigured ? (
        <div className="flex justify-center">
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl={signUpHref}
            forceRedirectUrl={redirectTarget}
            fallbackRedirectUrl={redirectTarget}
            appearance={CLERK_COSMIC_APPEARANCE}
          />
        </div>
      ) : (
        <MissingClerkConfigNotice mode="sign-in" redirectTarget={redirectTarget} />
      )}
    </section>
  );
};

export const SignUpPage: React.FC = () => {
  const { currentSearch, navigate, cartTotals } = useStore();
  const { authConfigured, isLoaded, isSignedIn } = useAppAuth();
  const redirectTarget = getRedirectFromSearch(currentSearch, '/');
  const isCheckoutRedirect = redirectTarget.startsWith('/checkout');

  useEffect(() => {
    if (authConfigured && isLoaded && isSignedIn) {
      navigate(redirectTarget);
    }
  }, [authConfigured, isLoaded, isSignedIn, navigate, redirectTarget]);

  const signInHref = buildAuthPath('/sign-in', redirectTarget);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-10 pb-20">
      <button
        type="button"
        onClick={() => navigate(isCheckoutRedirect ? '/cart' : '/')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8BFEF] hover:text-white mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {isCheckoutRedirect ? 'Back to Shopping Cart' : 'Back to Store'}
      </button>

      {isCheckoutRedirect && authConfigured && (
        <div className="max-w-md mx-auto mb-6 p-4 rounded-sm bg-[#1C153E] border border-[#453880] flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#34D399] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[#F8F7FF]">Create an account to continue checkout</p>
            <p className="text-xs text-[#C8BFEF] mt-0.5">
              {cartTotals.itemCount > 0
                ? `Your ${cartTotals.itemCount} selected ${cartTotals.itemCount === 1 ? 'pair is' : 'pairs are'} safely saved. Once you sign up, we will take you straight to checkout.`
                : 'Once you sign up, we will take you straight to checkout.'}
            </p>
          </div>
        </div>
      )}

      {!authConfigured && !isLoaded ? (
        <div className="py-20 flex flex-col items-center gap-3 text-[#C8BFEF]">
          <Loader2 className="w-7 h-7 animate-spin text-[#C084FC]" />
          <p className="text-sm">Loading Clerk authentication...</p>
        </div>
      ) : authConfigured ? (
        <div className="flex justify-center">
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl={signInHref}
            forceRedirectUrl={redirectTarget}
            fallbackRedirectUrl={redirectTarget}
            appearance={CLERK_COSMIC_APPEARANCE}
          />
        </div>
      ) : (
        <MissingClerkConfigNotice mode="sign-up" redirectTarget={redirectTarget} />
      )}
    </section>
  );
};

export const SSOCallbackPage: React.FC = () => {
  const { authConfigured } = useAppAuth();
  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-24 flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-7 h-7 animate-spin text-[#C084FC]" />
      <p className="text-sm text-[#C8BFEF]">Completing sign-in...</p>
      {authConfigured && (
        <AuthenticateWithRedirectCallback
          signInForceRedirectUrl="/"
          signUpForceRedirectUrl="/"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        />
      )}
    </section>
  );
};
