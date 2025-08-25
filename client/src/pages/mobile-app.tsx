import React, { useState, useEffect } from 'react';
import { MobileWelcome } from '@/components/mobile/mobile-welcome';
import MobileWelcomeImproved from '@/components/mobile/mobile-welcome-improved';
import MobileCreateAccount from '@/components/mobile/mobile-create-account';
import MobileLoginForm from '@/components/mobile/mobile-login-form';
import MobilePasswordRecovery from '@/components/mobile/mobile-password-recovery';
import OfflineCredentialsSetup from '@/components/mobile/offline-credentials-setup';
import HuntVerification from '@/components/mobile/hunt-verification';
import MapboxHuntNavigation from '@/components/mobile/MapboxHuntNavigation';
import HuntNavigationSimple from '@/components/mobile/hunt-navigation-simple';
import NavigateToStand from '@/components/mobile/NavigateToStand';
import NoActiveHuntMap from '@/components/mobile/NoActiveHuntMap';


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
import { apiRequest } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';

export default function MobileApp() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'password-recovery' | 'auth-error' | 'guest' | 'authenticated' | 'no-active-hunt' | 'loading' | 'offline-setup' | 'hunt-verification' | 'hunt-navigation' | 'navigate-to-stand'>('loading');
  const [manualNavigation, setManualNavigation] = useState(false);
  

  const [guestHuntData, setGuestHuntData] = useState<any>(null);
  const [authError, setAuthError] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [oauthMethod, setOauthMethod] = useState<'google' | 'apple' | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [passwordRecoveryLoading, setPasswordRecoveryLoading] = useState(false);
  const [passwordRecoveryError, setPasswordRecoveryError] = useState<string>('');
  const [passwordRecoverySuccess, setPasswordRecoverySuccess] = useState(false);
  const { isAuthenticated, user, isLoading, canAccessOffline } = useMobileAuth();

  // Check for active hunts when user is authenticated
  const { data: activeHunts, isLoading: huntsLoading } = useQuery({
    queryKey: ['/api/my-active-hunts'],
    enabled: !!isAuthenticated && !!user,
    retry: false
  });

  useEffect(() => {
    // Temporarily disable mobile device check for development
    // if (!isMobileDevice()) {
    //   window.location.href = '/';
    //   return;
    // }

    // Enable offline functionality
    enableOfflineMode();

    // Check URL for direct access to NavigateToStand for iPhone testing (disabled for now)
    // const urlParams = new URLSearchParams(window.location.search);
    // if (urlParams.get('test') === 'navigate') {
    //   setCurrentScreen('navigate-to-stand');
    //   return;
    // }

    // Check if user is already authenticated offline
    if (isUserAuthenticated()) {
      setCurrentScreen('authenticated');
      return;
    }

    initializeApp();
  }, []);

  const initializeApp = async () => {
    // Development mode: Check for ?dev=true in URL to show prototypes
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    
    if (isDevelopmentMode) {
      setCurrentScreen('welcome');
      return;
    }

    // Check if user is already authenticated
    if (isAuthenticated && user) {
      await cacheEssentialData(user);
      // Don't set screen here - let the effect handle hunt checking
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

  const handleAccountCreation = async (userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    setIsLoggingIn(true);
    setAuthError('');
    
    try {
      try {
        const authData = await apiRequest('/api/auth/mobile-signup', 'POST', userData);
        
        // Store authentication data for offline use
        localStorage.setItem('mobile_auth_data', JSON.stringify(authData));
        localStorage.setItem('mobile_auth_timestamp', Date.now().toString());
        localStorage.setItem('mobile_auth_method', 'email');
        
        // Cache user data for offline use
        await cacheEssentialData(authData);
        
        setCurrentScreen('authenticated');
      } catch (apiError: any) {
        setAuthError(apiError.message || 'Registrering misslyckades');
      }
    } catch (error) {
      setAuthError('Ett oväntat fel inträffade. Kontrollera din internetanslutning och försök igen.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogin = () => {
    setCurrentScreen('login');
    setAuthError('');
  };

  const handleOfflineLogin = async (emailOrPhone: string, password: string) => {
    setIsLoggingIn(true);
    setAuthError('');
    
    try {
      const result = await initiateOfflineAuthentication(emailOrPhone, password);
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
    setCurrentScreen('login');
    setAuthError('');
  };

  const handleContinueGoogle = async () => {
    try {
      setIsLoggingIn(true);
      setAuthError('');
      
      // Simulate Google authentication with offline credentials check
      try {
        const authData = await apiRequest('/api/auth/oauth-mobile', 'POST', { provider: 'google' });
        setUserEmail(authData.email);
        setOauthMethod('google');
        
        // Check if user needs to set up offline credentials
        if (!authData.hasOfflineCredentials) {
          setCurrentScreen('offline-setup');
        } else {
          setCurrentScreen('authenticated');
        }
      } catch (apiError) {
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
      try {
        const authData = await apiRequest('/api/auth/oauth-mobile', 'POST', { provider: 'apple' });
        setUserEmail(authData.email);
        setOauthMethod('apple');
        
        // Check if user needs to set up offline credentials
        if (!authData.hasOfflineCredentials) {
          setCurrentScreen('offline-setup');
        } else {
          setCurrentScreen('authenticated');
        }
      } catch (apiError) {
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
      try {
        await apiRequest('/api/auth/password-recovery', 'POST', { email });
        setPasswordRecoverySuccess(true);
      } catch (apiError: any) {
        setPasswordRecoveryError(apiError.message || 'Kunde inte skicka återställningslänk');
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

  const handleDevActiveHunt = () => {
    console.log('DEV: Jumping directly to hunt verification');
    setCurrentScreen('hunt-verification');
  };

  const handleDevNavigate = () => {
    console.log('DEV: Jumping directly to NavigateToStand (Navigera till S1)');
    setCurrentScreen('navigate-to-stand');
  };

  // Second useEffect to handle authentication state changes after initial load
  // Handle authentication and hunt checking
  useEffect(() => {
    // Skip if we're still loading or in development mode
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    
    if (isDevelopmentMode || isLoading) {
      return;
    }

    // Handle authentication state changes
    if (isAuthenticated && user && !manualNavigation) {
      console.log('User authenticated via auth service, caching data');
      cacheEssentialData(user);
      
      // Wait for hunt data if still loading, otherwise check for hunts
      if (!huntsLoading && activeHunts) {
        if (activeHunts.hasActiveHunts && activeHunts.activeHunts.length > 0) {
          console.log('User has active hunts, showing authenticated screen');
          setCurrentScreen('authenticated');
        } else {
          console.log('User has no active hunts, showing map screen');
          setCurrentScreen('no-active-hunt');
        }
      }
    } else if (!isAuthenticated && (currentScreen === 'authenticated' || currentScreen === 'no-active-hunt')) {
      // User was logged out, return to welcome screen
      console.log('User logged out, returning to welcome screen');
      setCurrentScreen('welcome');
    }
  }, [isAuthenticated, user, isLoading, currentScreen, activeHunts, huntsLoading]);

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
        onDevActiveHunt={handleDevActiveHunt}
        onDevNavigate={handleDevNavigate}
      />
    );
  }

  // Create account screen with authentication options
  if (currentScreen === 'create-account') {
    return (
      <MobileCreateAccount
        onContinueEmail={handleContinueEmail}
        onBack={handleBackToWelcome}
        onCreateAccount={handleAccountCreation}
        isLoading={isLoggingIn}
        error={authError}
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



  // Authentication error fallback screen
  if (currentScreen === 'auth-error') {
    return (
      <div className="fixed inset-0 bg-white overflow-hidden">
        <div className="absolute inset-0">
          <div className="w-full h-full bg-gradient-to-br from-orange-100 to-orange-200"></div>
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
                onClick={() => setCurrentScreen('welcome')}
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

  // No active hunt screen - show map centered on user position
  if (currentScreen === 'no-active-hunt') {
    return (
      <div className="w-full h-screen overflow-hidden">
        <NoActiveHuntMap
          onEnterApp={() => {
            // Stay in mobile app, go to authenticated state
            setManualNavigation(true);
            setCurrentScreen('authenticated');
          }} 
          onLocationUpdate={(location) => {
            console.log('User location updated:', location);
          }}
        />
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
        
        <HuntVerification user={demoUser} />
      </div>
    );
  }

  // Hunt navigation screen
  if (currentScreen === 'hunt-navigation') {
    console.log('Rendering hunt-navigation screen');
    
    const demoUser = {
      firstName: "Jörgen",
      lastName: "Lannerstedt"
    };

    // Demo hunt data - in production this would come from API
    const demoHuntData = {
      title: 'Morgonjakten vid Bergvik',
      assignedPass: 'Jaktpass S12',
      currentSat: 1,
      totalSats: 2,
      location: {
        latitude: 59.3293,
        longitude: 18.0686
      },
      huntingStands: [
        {
          id: '1',
          name: 'S12 - Björkpasset',
          latitude: 59.3303,
          longitude: 18.0696
        },
        {
          id: '2',
          name: 'S13 - Granpasset',
          latitude: 59.3283,
          longitude: 18.0676
        }
      ]
    };

    try {
      return (
        <HuntNavigationSimple
          user={demoUser}
          huntData={demoHuntData}
        />
      );
    } catch (error) {
      console.error('Error rendering HuntNavigation:', error);
      return (
        <div className="fixed inset-0 bg-red-100 flex items-center justify-center">
          <div className="text-center text-red-800">
            <p className="text-lg font-bold">Navigation Error</p>
            <p className="text-sm">{error instanceof Error ? error.message : 'Unknown error'}</p>
            <button 
              onClick={() => setCurrentScreen('authenticated')}
              className="mt-4 px-4 py-2 bg-white text-red-800 rounded"
            >
              Go Back
            </button>
          </div>
        </div>
      );
    }
  }

  // Navigate to Stand screen (Navigera till S1) - only if there are active hunts
  if (currentScreen === 'navigate-to-stand') {
    // Check if user has active hunts before allowing access to navigation
    if (!activeHunts?.hasActiveHunts || !activeHunts.activeHunts.length) {
      // Redirect to no-active-hunt screen if no hunts
      setCurrentScreen('no-active-hunt');
      return null;
    }
    
    return (
      <div className="w-full h-screen overflow-hidden">
        <NavigateToStand />
      </div>
    );
  }

  // Authenticated user screen - full mobile app interface without active hunts
  if (currentScreen === 'authenticated') {
    return (
      <div className="h-screen w-full bg-gray-50 overflow-auto">
        {/* Header */}
        <div className="bg-white shadow-sm px-4 py-3 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold text-black">HuntAi</h1>
            <button 
              onClick={() => window.location.href = '/api/logout'}
              className="text-gray-600 hover:text-gray-800 text-sm"
            >
              Logga ut
            </button>
          </div>
        </div>

        {/* Main content */}
        <div className="p-4 space-y-6">
          {/* No active hunts message */}
          <div className="bg-white rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Inga aktiva jakter</h2>
            <p className="text-gray-600 mb-4">
              Du har för närvarande inga aktiva jakter. Jakter blir synliga dagen före de börjar.
            </p>
          </div>

          {/* App features preview */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-800">Upptäck HuntAi</h3>
            
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-gray-800 mb-2">🗺️ Navigering & Kartor</h4>
              <p className="text-gray-600 text-sm">
                GPS-navigation till jaktpass, detaljerade kartor och realtidsposition
              </p>
            </div>

            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-gray-800 mb-2">🦌 Viltregistrering</h4>
              <p className="text-gray-600 text-sm">
                Röstregistrering av skott och viltobservationer med AI-assistans
              </p>
            </div>

            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-gray-800 mb-2">🐕 Hundspårning</h4>
              <p className="text-gray-600 text-sm">
                Realtidsposition för hundar och säkerhetsvarningar
              </p>
            </div>

            <div className="bg-white rounded-lg p-4 shadow-sm">
              <h4 className="font-medium text-gray-800 mb-2">👥 Social jakt</h4>
              <p className="text-gray-600 text-sm">
                Chatta med andra jägare och dela jaktminnen
              </p>
            </div>
          </div>

          {/* Contact info */}
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h4 className="font-medium text-gray-800 mb-2">Väntar på en jaktinbjudan?</h4>
            <p className="text-gray-600 text-sm">
              Kontakta din jaktledare eller begär tillgång till en jakt via QR-kod eller länk.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}