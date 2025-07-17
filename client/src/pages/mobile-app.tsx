import React, { useState, useEffect } from 'react';
import { MobileWelcome } from '@/components/mobile/mobile-welcome';
import MobileWelcomeImproved from '@/components/mobile/mobile-welcome-improved';
import MobileCreateAccount from '@/components/mobile/mobile-create-account';
import MobileLoginForm from '@/components/mobile/mobile-login-form';
import MobilePasswordRecovery from '@/components/mobile/mobile-password-recovery';
import OfflineCredentialsSetup from '@/components/mobile/offline-credentials-setup';
import HuntVerificationDemo from '@/components/mobile/hunt-verification-demo';

import { 
  useMobileAuth, 
  isMobileDevice, 
  initiateOfflineAuthentication,
  initiateGuestAccess,
  isUserAuthenticated,
  getCachedUserData,
  checkGuestAccess,
  enableOfflineMode,
  cacheEssentialData
} from '@/services/mobile-auth';

export default function MobileApp() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'password-recovery' | 'auth-error' | 'guest' | 'authenticated' | 'loading' | 'offline-setup' | 'hunt-verification'>('loading');
  
  // Debug logging for screen changes
  useEffect(() => {
    console.log('Current screen changed to:', currentScreen);
  }, [currentScreen]);
  const [guestHuntData, setGuestHuntData] = useState<any>(null);
  const [authError, setAuthError] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [oauthMethod, setOauthMethod] = useState<'google' | 'apple' | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [passwordRecoveryLoading, setPasswordRecoveryLoading] = useState(false);
  const [passwordRecoveryError, setPasswordRecoveryError] = useState<string>('');
  const [passwordRecoverySuccess, setPasswordRecoverySuccess] = useState(false);
  const { isAuthenticated, user, isLoading, canAccessOffline } = useMobileAuth();

  useEffect(() => {
    // Temporarily disable mobile device check for development
    // if (!isMobileDevice()) {
    //   window.location.href = '/';
    //   return;
    // }

    // Enable offline functionality
    enableOfflineMode();

    // Check if user is already authenticated offline
    if (isUserAuthenticated()) {
      console.log('User already authenticated offline, showing authenticated screen');
      setCurrentScreen('authenticated');
      return;
    }

    console.log('Initializing app...');
    initializeApp();
  }, []);

  const initializeApp = async () => {
    console.log('initializeApp called');
    
    // Development mode: Check for ?dev=true in URL to show prototypes
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    
    console.log('isDevelopmentMode:', isDevelopmentMode);
    
    if (isDevelopmentMode) {
      console.log('Setting screen to welcome (development mode)');
      setCurrentScreen('welcome');
      return;
    }

    // Check if user is already authenticated
    if (isAuthenticated && user) {
      console.log('User already authenticated, caching data and setting authenticated screen');
      await cacheEssentialData(user);
      setCurrentScreen('authenticated');
      return;
    }

    // Check for guest access (invitation token)
    console.log('Checking guest access...');
    const guestAccess = await checkGuestAccess();
    if (guestAccess.canAccess) {
      console.log('Guest access granted, setting guest screen');
      setGuestHuntData(guestAccess.huntData);
      setCurrentScreen('guest');
      return;
    }

    // Show welcome screen for new users
    console.log('Setting screen to welcome (default)');
    setCurrentScreen('welcome');
  };

  const handleCreateAccount = () => {
    setCurrentScreen('create-account');
  };

  const handleLogin = () => {
    console.log('Login clicked - showing offline-first login form');
    setCurrentScreen('login');
    setAuthError('');
  };

  const handleOfflineLogin = async (email: string, password: string) => {
    setIsLoggingIn(true);
    setAuthError('');
    
    try {
      const result = await initiateOfflineAuthentication(email, password);
      if (result.success) {
        setCurrentScreen('authenticated');
        // Cache user data for offline use
        const userData = getCachedUserData();
        if (userData) {
          await cacheEssentialData(userData);
        }
      } else {
        setAuthError(result.error || 'Inloggning misslyckades');
      }
    } catch (error) {
      setAuthError('Ett oväntat fel inträffade. Försök igen.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleContinueEmail = () => {
    console.log('Create account with Email clicked - showing offline-first login form');
    setCurrentScreen('login');
    setAuthError('');
  };

  const handleContinueGoogle = async () => {
    try {
      setIsLoggingIn(true);
      setAuthError('');
      
      // Simulate Google authentication with offline credentials check
      const response = await fetch('/api/auth/oauth-mobile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'google' })
      });
      
      if (response.ok) {
        const authData = await response.json();
        setUserEmail(authData.email);
        setOauthMethod('google');
        
        // Check if user needs to set up offline credentials
        if (!authData.hasOfflineCredentials) {
          setCurrentScreen('offline-setup');
        } else {
          setCurrentScreen('authenticated');
        }
      } else {
        setAuthError('Google-inloggning misslyckades');
      }
    } catch (error) {
      setAuthError('Google-inloggning misslyckades');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleContinueApple = async () => {
    try {
      setIsLoggingIn(true);
      setAuthError('');
      
      // Simulate Apple authentication with offline credentials check
      const response = await fetch('/api/auth/oauth-mobile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: 'apple' })
      });
      
      if (response.ok) {
        const authData = await response.json();
        setUserEmail(authData.email);
        setOauthMethod('apple');
        
        // Check if user needs to set up offline credentials
        if (!authData.hasOfflineCredentials) {
          setCurrentScreen('offline-setup');
        } else {
          setCurrentScreen('authenticated');
        }
      } else {
        setAuthError('Apple-inloggning misslyckades');
      }
    } catch (error) {
      setAuthError('Apple-inloggning misslyckades');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleBackToWelcome = () => {
    setCurrentScreen('welcome');
  };

  const handleOfflineSetupComplete = () => {
    setCurrentScreen('authenticated');
  };

  const handleOfflineSetupBack = () => {
    setCurrentScreen('create-account');
  };

  const handlePasswordRecovery = () => {
    setCurrentScreen('password-recovery');
    setPasswordRecoveryError('');
    setPasswordRecoverySuccess(false);
  };

  const handleSendPasswordRecovery = async (email: string) => {
    setPasswordRecoveryLoading(true);
    setPasswordRecoveryError('');
    
    try {
      const response = await fetch('/api/auth/password-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      if (response.ok) {
        setPasswordRecoverySuccess(true);
      } else {
        const error = await response.json();
        setPasswordRecoveryError(error.message || 'Kunde inte skicka återställningslänk');
      }
    } catch (error) {
      setPasswordRecoveryError('Ett oväntat fel inträffade. Försök igen.');
    } finally {
      setPasswordRecoveryLoading(false);
    }
  };

  const handleAuthError = () => {
    console.log('Authentication error - showing fallback screen');
    setCurrentScreen('auth-error');
  };

  // Second useEffect to handle authentication state changes after initial load
  useEffect(() => {
    // Skip if we're still loading or in development mode
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    
    if (isDevelopmentMode || isLoading) {
      return;
    }

    // Handle authentication state changes
    if (isAuthenticated && user) {
      console.log('User authenticated via auth service, caching data');
      cacheEssentialData(user);
      setCurrentScreen('authenticated');
    } else if (!isAuthenticated && currentScreen === 'authenticated') {
      // User was logged out, return to welcome screen
      console.log('User logged out, returning to welcome screen');
      setCurrentScreen('welcome');
    }
  }, [isAuthenticated, user, isLoading, currentScreen]);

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

  // Login screen with offline-first authentication
  if (currentScreen === 'login') {
    return (
      <MobileLoginForm
        onBack={handleBackToWelcome}
        onLogin={handleOfflineLogin}
        onForgotPassword={handlePasswordRecovery}
        isLoading={isLoggingIn}
        error={authError}
      />
    );
  }

  // Password recovery screen
  if (currentScreen === 'password-recovery') {
    return (
      <MobilePasswordRecovery
        onBack={() => setCurrentScreen('login')}
        onSendRecovery={handleSendPasswordRecovery}
        isLoading={passwordRecoveryLoading}
        error={passwordRecoveryError}
        success={passwordRecoverySuccess}
      />
    );
  }

  // Offline credentials setup for Google/Apple users
  if (currentScreen === 'offline-setup') {
    return (
      <OfflineCredentialsSetup
        onBack={handleOfflineSetupBack}
        onComplete={handleOfflineSetupComplete}
        userEmail={userEmail}
        authMethod={oauthMethod!}
      />
    );
  }

  // Authentication error fallback screen
  if (currentScreen === 'auth-error') {
    return (
      <div className="fixed inset-0 bg-white overflow-hidden">
        <div className="absolute inset-0">
          <img 
            src={MobSplashBg} 
            alt="Huntbase Mobile Background" 
            className="w-full h-full object-cover min-h-screen"
          />
        </div>
        
        <div className="relative z-10 flex flex-col h-full justify-center items-center px-4">
          <div className="text-center max-w-sm">
            <h1 className="text-gray-700 mb-4"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Inloggning misslyckades
            </h1>
            
            <p className="text-gray-600 mb-8"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '14px',
                 lineHeight: '1.5'
               }}>
              Något gick fel med inloggningen. Försök igen eller kontakta support om problemet kvarstår.
            </p>
            
            <div className="space-y-4">
              <button
                onClick={() => initiateWebAuthentication()}
                className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px'
                }}
              >
                Försök igen
              </button>
              
              <button
                onClick={() => setCurrentScreen('welcome')}
                className="w-full bg-white text-black font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-50"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px',
                  border: '1px solid #e5e7eb'
                }}
              >
                Tillbaka till start
              </button>
            </div>
          </div>
        </div>
      </div>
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

  // Hunt verification demo screen
  if (currentScreen === 'hunt-verification') {
    const demoUser = {
      id: "43466662",
      email: "jorgen.lannerstedt@gmail.com",
      firstName: "Jörgen",
      lastName: "Lannerstedt"
    };

    return (
      <div className="h-screen w-full bg-gray-50 overflow-auto">
        <div className="sticky top-0 bg-white shadow-sm z-10 px-4 py-3">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => setCurrentScreen('authenticated')}
              className="text-blue-600 hover:text-blue-800"
            >
              ← Tillbaka
            </button>
            <h1 className="text-lg font-semibold text-black">Jaktverifiering</h1>
            <div className="w-16"></div>
          </div>
        </div>
        
        <HuntVerificationDemo user={demoUser} />
      </div>
    );
  }

  // Authenticated user screen
  if (currentScreen === 'authenticated') {
    console.log('Rendering authenticated screen, current screen:', currentScreen);
    return (
      <div className="h-screen w-full bg-gray-100 flex items-center justify-center">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Välkommen tillbaka!</h1>
          {user && (
            <div className="bg-white rounded-lg p-6 shadow-lg">
              <h2 className="text-xl font-semibold mb-2">Hej {user.firstName || 'Jägare'}!</h2>
              <p className="text-gray-600 mb-4">Du är inloggad och redo för jakt</p>
              {canAccessOffline && (
                <p className="text-sm text-green-600 mb-4">
                  ✓ Offline-läge aktiverat
                </p>
              )}
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <p className="text-sm text-gray-600">
                  Mobila jaktfunktioner kommer att visas här
                </p>
              </div>
              
              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => {
                    console.log('Clicking hunt verification button');
                    setCurrentScreen('hunt-verification');
                  }}
                  className="bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 transition-colors mb-2"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    fontWeight: 'normal',
                    paddingTop: '16px',
                    paddingBottom: '12px'
                  }}
                >
                  Testa jaktverifiering
                </button>
                
                <button
                  onClick={() => {
                    console.log('Clicking development button');
                    window.location.href = '/mobile?dev=true';
                  }}
                  className="text-blue-600 hover:text-blue-800 transition-colors text-sm"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '12px',
                    fontWeight: 'normal',
                    textDecoration: 'underline'
                  }}
                >
                  Visa prototyper (utveckling)
                </button>
                
                <button
                  onClick={() => window.location.href = '/api/logout'}
                  className="text-red-600 hover:text-red-800 transition-colors text-sm"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '12px',
                    fontWeight: 'normal',
                    textDecoration: 'underline'
                  }}
                >
                  Logga ut
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}