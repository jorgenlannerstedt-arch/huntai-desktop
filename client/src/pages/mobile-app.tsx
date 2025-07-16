import React, { useState, useEffect } from 'react';
import { MobileWelcome } from '@/components/mobile/mobile-welcome';
import MobileWelcomeImproved from '@/components/mobile/mobile-welcome-improved';
import MobileCreateAccount from '@/components/mobile/mobile-create-account';
import MobileLogin from '@/components/mobile/mobile-login';
import { 
  useMobileAuth, 
  isMobileDevice, 
  initiateWebAuthentication, 
  handleAuthReturn,
  checkGuestAccess,
  enableOfflineMode,
  cacheEssentialData
} from '@/services/mobile-auth';

export default function MobileApp() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'guest' | 'authenticated' | 'loading'>('loading');
  const [guestHuntData, setGuestHuntData] = useState<any>(null);
  const { isAuthenticated, user, isLoading, canAccessOffline } = useMobileAuth();

  useEffect(() => {
    // Temporarily disable mobile device check for development
    // if (!isMobileDevice()) {
    //   window.location.href = '/';
    //   return;
    // }

    // Enable offline functionality
    enableOfflineMode();

    // Check if returning from authentication
    if (handleAuthReturn()) {
      setCurrentScreen('authenticated');
      return;
    }

    initializeApp();
  }, []);

  const initializeApp = async () => {
    // For development: Always show welcome screen to test prototypes
    // Remove this condition when ready for production
    if (true) {
      setCurrentScreen('welcome');
      return;
    }

    // Check if user is already authenticated
    if (isAuthenticated) {
      setCurrentScreen('authenticated');
      return;
    }

    // Check for guest access (invitation token)
    const guestAccess = await checkGuestAccess();
    if (guestAccess.canAccess) {
      setGuestHuntData(guestAccess.huntData);
      setCurrentScreen('guest');
      return;
    }

    // Show welcome screen for new users
    setCurrentScreen('welcome');
  };

  const handleCreateAccount = () => {
    setCurrentScreen('create-account');
  };

  const handleLogin = () => {
    setCurrentScreen('login');
  };

  const handleContinueEmail = () => {
    // This will be implemented when the email registration screen is imported
    console.log('Continue with Email clicked');
  };

  const handleContinueGoogle = () => {
    // Google OAuth authentication
    console.log('Continue with Google clicked');
    // TODO: Implement Google OAuth
  };

  const handleContinueApple = () => {
    // Apple Sign In authentication
    console.log('Continue with Apple clicked');
    // TODO: Implement Apple Sign In
  };

  const handleBackToWelcome = () => {
    setCurrentScreen('welcome');
  };

  const handleLoginBack = () => {
    setCurrentScreen('welcome');
  };

  const handleLoginEmail = () => {
    console.log('Login with Email clicked');
  };

  const handleLoginPassword = () => {
    console.log('Login with Password clicked');
  };

  const handleLoginOK = () => {
    // For now, simulate successful login
    initiateWebAuthentication();
  };

  const handleForgotPassword = () => {
    console.log('Forgot password clicked');
    // TODO: Implement password recovery
  };

  useEffect(() => {
    // Disable authentication override during development
    // Enable this when ready for production
    if (false && !isLoading && isAuthenticated && user) {
      cacheEssentialData(user);
      setCurrentScreen('authenticated');
    }
  }, [isAuthenticated, user, isLoading]);

  // Loading screen
  if (currentScreen === 'loading') {
    return (
      <div className="h-screen w-full bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar...</p>
        </div>
      </div>
    );
  }

  // Welcome screen for new users
  if (currentScreen === 'welcome') {
    return (
      <MobileWelcomeImproved 
        onCreateAccount={handleCreateAccount}
        onLogin={handleLogin}
      />
    );
  }

  // Create account screen with authentication options
  if (currentScreen === 'create-account') {
    return (
      <MobileCreateAccount
        onContinueEmail={handleContinueEmail}
        onContinueGoogle={handleContinueGoogle}
        onContinueApple={handleContinueApple}
        onBack={handleBackToWelcome}
      />
    );
  }

  // Login screen
  if (currentScreen === 'login') {
    return (
      <MobileLogin
        onBack={handleLoginBack}
        onContinueEmail={handleLoginEmail}
        onContinuePassword={handleLoginPassword}
        onLoginOK={handleLoginOK}
        onForgotPassword={handleForgotPassword}
      />
    );
  }

  // Guest access screen (for invited users at hunt location)
  if (currentScreen === 'guest') {
    return (
      <div className="h-screen w-full bg-gray-100 flex items-center justify-center">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Välkommen till jakten!</h1>
          {guestHuntData && (
            <div className="bg-white rounded-lg p-6 shadow-lg">
              <h2 className="text-xl font-semibold mb-2">{guestHuntData.huntName}</h2>
              <p className="text-gray-600 mb-4">{guestHuntData.propertyName}</p>
              <p className="text-sm text-gray-500 mb-6">
                {guestHuntData.huntDate} • {guestHuntData.huntTime}
              </p>
              {/* Map and pass assignment will be shown here */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">
                  Karta och passuppdrag kommer att visas här
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Authenticated user screen
  if (currentScreen === 'authenticated') {
    return (
      <div className="h-screen w-full bg-gray-100 flex items-center justify-center">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Inloggad!</h1>
          {user && (
            <div className="bg-white rounded-lg p-6 shadow-lg">
              <h2 className="text-xl font-semibold mb-2">Hej {user.firstName || 'Jägare'}!</h2>
              <p className="text-gray-600 mb-4">Du är nu inloggad i Huntbase Mobile</p>
              {canAccessOffline && (
                <p className="text-sm text-green-600 mb-4">
                  ✓ Offline-läge aktiverat
                </p>
              )}
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">
                  Mobila jaktfunktioner kommer att visas här
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}