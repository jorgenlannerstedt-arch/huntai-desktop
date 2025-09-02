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
import HuntSelection from '@/components/mobile/hunt-selection';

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
import callingBackgroundImage from "@assets/Figma/ Web Save date/images/calling.jpg";

export default function MobileApp() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'password-recovery' | 'auth-error' | 'guest' | 'loading' | 'hunt-connect-prompt' | 'property-selection' | 'hunt-selection' | 'navigate-to-stand' | 'authenticated' | 'offline-setup' | 'hunt-verification' | 'hunt-navigation'>('loading');
  
  // State for startup logic scenarios
  const [startupData, setStartupData] = useState<any>(null);
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [huntToConnect, setHuntToConnect] = useState<any>(null);
  const [availableHunts, setAvailableHunts] = useState<any[]>([]);
  const [hasConnectedToHunt, setHasConnectedToHunt] = useState(false); // Track if user connected
  
  const [guestHuntData, setGuestHuntData] = useState<any>(null);
  const [authError, setAuthError] = useState<string>('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [oauthMethod, setOauthMethod] = useState<'google' | 'apple' | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [passwordRecoveryLoading, setPasswordRecoveryLoading] = useState(false);
  const [passwordRecoveryError, setPasswordRecoveryError] = useState<string>('');
  const [passwordRecoverySuccess, setPasswordRecoverySuccess] = useState(false);
  const { isAuthenticated, user, isLoading, canAccessOffline } = useMobileAuth();

  // Re-enable startup check with proper safeguards for intelligent hunt detection
  const { data: startupCheck, isLoading: startupLoading, refetch: refetchStartup } = useQuery({
    queryKey: ['/api/mobile-startup-check'],
    enabled: !!isAuthenticated && !!user,
    staleTime: 30000, // Cache for 30 seconds to prevent excessive calls
    retry: 1, // Only retry once to prevent loops
    refetchOnWindowFocus: false,
    refetchOnMount: true
  });

  // Mobile app state management

  useEffect(() => {
    // Temporarily disable mobile device check for development
    // if (!isMobileDevice()) {
    //   window.location.href = '/';
    //   return;
    // }

    // Enable offline functionality
    enableOfflineMode();

    // Only clear stale mobile auth data if loading is complete and we're definitely not authenticated
    // This prevents clearing data during app startup before auth check completes
    if (!isLoading && !isAuthenticated) {
      const authTimestamp = localStorage.getItem('mobile_auth_timestamp');
      const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      // Only clear if auth data is actually expired (older than 1 week)
      if (authTimestamp && parseInt(authTimestamp) < oneWeekAgo) {
        localStorage.removeItem('mobile_auth_data');
        localStorage.removeItem('mobile_auth_timestamp');
        localStorage.removeItem('mobile_auth_method');
      }
    }

    // Check URL for direct access to NavigateToStand for iPhone testing - ONLY for development
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('test') === 'navigate' && process.env.NODE_ENV === 'development') {
      setCurrentScreen('navigate-to-stand');
      return;
    }

    // REMOVED: Don't immediately set screen to 'authenticated' 
    // Let the startup logic useEffect handle all screen transitions
    // This prevents bypassing the 5-scenario system

    initializeApp();
  }, []);

  // Helper function to load hunt and property data
  const loadHuntAndProperty = async (hunt: any) => {
    console.log('🎯 LOADING HUNT:', hunt.title, 'Property ID:', hunt.propertyId);
    
    // Load property data for the hunt
    const propertyResponse = await fetch(`/api/properties/${hunt.propertyId}`);
    if (propertyResponse.ok) {
      const propertyData = await propertyResponse.json();
      console.log('🏠 PROPERTY LOADED:', propertyData.name, 'Boundaries:', propertyData.boundaryCoordinates?.length);
      setSelectedProperty(propertyData);
      setHuntToConnect(hunt);
    }
  };

  const initializeApp = async () => {
    // Development mode: Check for ?dev=true in URL to show prototypes
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    const showLogin = urlParams.get('login') === 'true';
    
    if (isDevelopmentMode || showLogin) {
      // Clear authentication to show login screens
      localStorage.removeItem('mobile_auth_data');
      localStorage.removeItem('mobile_auth_timestamp');
      localStorage.removeItem('mobile_auth_method');
      localStorage.removeItem('guest_access_token');
      localStorage.removeItem('guest_hunt_data');
      setCurrentScreen('welcome');
      return;
    }

    // Check if user is already authenticated
    if (isAuthenticated && user) {
      await cacheEssentialData(user);
      
      // ENHANCED: Load active hunts and handle multiple hunt selection
      try {
        const activeHuntsResponse = await fetch('/api/my-active-hunts');
        if (activeHuntsResponse.ok) {
          const activeHuntsData = await activeHuntsResponse.json();
          if (activeHuntsData && activeHuntsData.hasActiveHunts && activeHuntsData.hunts?.length > 0) {
            const hunts = activeHuntsData.hunts;
            console.log('🎯 ACTIVE HUNTS DETECTED:', hunts.length, 'hunts available');
            
            // Check if user has already selected a hunt
            const savedHuntSelection = localStorage.getItem('selectedHuntId');
            const savedHuntTimestamp = localStorage.getItem('selectedHuntTimestamp');
            
            // Clear saved selection if it's older than 24 hours or hunt not found
            const isSelectionExpired = savedHuntTimestamp && (Date.now() - parseInt(savedHuntTimestamp)) > (24 * 60 * 60 * 1000);
            const savedHunt = savedHuntSelection && !isSelectionExpired ? hunts.find((h: any) => h.id.toString() === savedHuntSelection) : null;
            
            if (isSelectionExpired || (savedHuntSelection && !savedHunt)) {
              console.log('🗑️ CLEARING EXPIRED/INVALID HUNT SELECTION');
              localStorage.removeItem('selectedHuntId');
              localStorage.removeItem('selectedHuntTimestamp');
            }
            
            if (hunts.length === 1) {
              // Single hunt - proceed directly
              const activeHunt = hunts[0];
              await loadHuntAndProperty(activeHunt);
              setCurrentScreen('navigate-to-stand');
            } else if (hunts.length > 1 && savedHunt) {
              // Multiple hunts but user has a valid saved selection
              console.log('🎯 USING SAVED HUNT SELECTION:', savedHunt.title);
              await loadHuntAndProperty(savedHunt);
              setCurrentScreen('navigate-to-stand');
            } else if (hunts.length > 1) {
              // Multiple hunts - show selection screen
              console.log('🎯 MULTIPLE HUNTS DETECTED - SHOWING SELECTION');
              setAvailableHunts(hunts);
              setCurrentScreen('hunt-selection');
            } else {
              // No valid hunts
              setCurrentScreen('navigate-to-stand');
            }
            return;
          }
        }
      } catch (error) {
        console.log('🔴 Error loading active hunt context:', error);
      }
      
      setCurrentScreen('navigate-to-stand');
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
        console.log('🎯 SCENARIO B: Login successful - will trigger startup check');
        // Cache user data for offline use
        const userData = getCachedUserData();
        if (userData) {
          await cacheEssentialData(userData);
        }
        
        console.log('🔍 LOGIN DEBUG: Stored auth data:', {
          hasAuthData: !!localStorage.getItem('mobile_auth_data'),
          userData: userData,
          timestamp: localStorage.getItem('mobile_auth_timestamp')
        });
        
        // Clear any existing auth error and set loading to false
        setAuthError('');
        setIsLoggingIn(false);
        
        // For iPhone Safari, just refresh the page to ensure clean state
        console.log('🔍 LOGIN SUCCESS: Refreshing page for clean auth state');
        window.location.href = '/mobile-app';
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
        const authData = await apiRequest('/api/auth/oauth-mobile', 'POST', { provider: 'google' }) as any;
        setUserEmail(authData.email || '');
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
        const authData = await apiRequest('/api/auth/oauth-mobile', 'POST', { provider: 'apple' }) as any;
        setUserEmail(authData.email || '');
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
    clearHuntSelection(); // Clear hunt selection when going back to welcome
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

  // Handle hunt selection
  const handleHuntSelect = async (selectedHunt: any) => {
    console.log('🎯 USER SELECTED HUNT:', selectedHunt.title);
    
    try {
      // Save user's selection with timestamp
      localStorage.setItem('selectedHuntId', selectedHunt.id.toString());
      localStorage.setItem('selectedHuntTimestamp', Date.now().toString());
      localStorage.setItem('selectedHuntName', selectedHunt.title);
      
      // Load hunt and property data
      await loadHuntAndProperty(selectedHunt);
      
      // Navigate to hunt screen
      setCurrentScreen('navigate-to-stand');
    } catch (error) {
      console.error('🔴 Error selecting hunt:', error);
      setAuthError('Kunde inte ansluta till vald jakt. Försök igen.');
    }
  };

  const handleHuntSelectionBack = () => {
    // Clear any saved selection and go back to welcome
    localStorage.removeItem('selectedHuntId');
    localStorage.removeItem('selectedHuntTimestamp');
    localStorage.removeItem('selectedHuntName');
    setAvailableHunts([]);
    setCurrentScreen('welcome');
  };

  // Clear hunt selection when logging out or switching users
  const clearHuntSelection = () => {
    localStorage.removeItem('selectedHuntId');
    localStorage.removeItem('selectedHuntTimestamp');
    localStorage.removeItem('selectedHuntName');
    setAvailableHunts([]);
    setHuntToConnect(null);
    setSelectedProperty(null);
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

  // Main startup logic - determine which scenario applies
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const isDevelopmentMode = urlParams.get('dev') === 'true';
    
    console.log('🔍 STARTUP USEEFFECT DEBUG:', {
      isDevelopmentMode,
      isLoading,
      startupLoading,
      isAuthenticated,
      hasUser: !!user,
      hasStartupCheck: !!startupCheck,
      startupCheckData: startupCheck,
      currentScreen
    });
    
    if (isDevelopmentMode) {
      console.log('🔍 STARTUP: Skipping due to dev mode');
      setCurrentScreen('welcome'); // Ensure we don't stay stuck on loading
      return;
    }
    
    // CRITICAL FIX: Don't wait for loading forever - add timeout fallback
    if (isLoading || startupLoading) {
      console.log('🔍 STARTUP: Skipping due to loading state', { isLoading, startupLoading });
      // If we've been loading for more than 5 seconds, force move to welcome screen
      setTimeout(() => {
        if (currentScreen === 'loading') {
          console.log('🚨 TIMEOUT: Forcing move from loading to welcome screen');
          setCurrentScreen('welcome');
        }
      }, 5000);
      return;
    }

    // If not authenticated, ensure we're on welcome screen (with delay to prevent iPhone Safari race conditions)
    if (!isAuthenticated) {
      if (currentScreen !== 'welcome' && currentScreen !== 'create-account' && currentScreen !== 'login' && currentScreen !== 'password-recovery') {
        // Add delay for iPhone Safari to properly detect localStorage changes
        const hasRecentAuth = localStorage.getItem('mobile_auth_timestamp');
        const recentLogin = hasRecentAuth && (Date.now() - parseInt(hasRecentAuth)) < 5000; // 5 second window
        
        if (!recentLogin) {
          console.log('🎯 Not authenticated - redirecting to welcome screen');
          setCurrentScreen('welcome');
          return;
        }
      }
      // CRITICAL: If not authenticated and still on loading, force to welcome
      if (currentScreen === 'loading') {
        console.log('🚨 CRITICAL FIX: Not authenticated but stuck on loading - forcing to welcome');
        setCurrentScreen('welcome');
        return;
      }
    }

    // Handle authentication state changes and startup scenarios
    if (isAuthenticated && user && startupCheck) {
      console.log('🎯 STARTUP: Processing scenarios with data:', startupCheck);
      const startupData = startupCheck as any;
      console.log('🎯 STARTUP DEBUG: hasTodayHunts =', startupData.hasTodayHunts);
      console.log('🎯 STARTUP DEBUG: todayHunts =', startupData.todayHunts);
      console.log('🎯 STARTUP DEBUG: hasProperties =', startupData.hasProperties);
      cacheEssentialData(user);
      setStartupData(startupData);
      
      // Implement the 5 scenarios
      if (startupData.hasTodayHunts && !hasConnectedToHunt) {
        // Scenario A: User has hunt invitation for TODAY (only if not already connected)
        console.log('🎯 SCENARIO A: User has today hunt invitation');
        setHuntToConnect(startupData.todayHunts[0]); // Take first hunt for today
        setCurrentScreen('hunt-connect-prompt');
      } else if (hasConnectedToHunt) {
        // User has already connected to hunt - stay connected and on hunt screen
        console.log('🎯 ALREADY CONNECTED: User already connected to hunt, staying on hunt screen');
        // Don't change anything - keep existing hunt connection and screen
      } else if (startupData.hasProperties) {
        if (startupData.multipleProperties) {
          // Scenario E: Multiple properties - show selection dialog
          console.log('🎯 SCENARIO E: User has multiple properties');
          setCurrentScreen('property-selection');
        } else {
          // Scenario C: Single property - show jaktmark without hunt menu
          console.log('🎯 SCENARIO C: User has single property, no active hunt');
          setSelectedProperty(startupData.properties[0]);
          setCurrentScreen('navigate-to-stand');
        }
      } else {
        // Scenario D: No properties - show map at user location
        console.log('🎯 SCENARIO D: User has no properties');
        setCurrentScreen('navigate-to-stand');
      }
    } else if (!isAuthenticated && (currentScreen === 'navigate-to-stand' || currentScreen === 'hunt-connect-prompt' || currentScreen === 'property-selection')) {
      // User was logged out, return to welcome screen
      console.log('🎯 User logged out, returning to welcome screen');
      setCurrentScreen('welcome');
    }
  }, [isAuthenticated, user, isLoading, startupCheck, startupLoading, currentScreen, hasConnectedToHunt]);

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

  // Hunt Connection Prompt - Scenario A & B
  if (currentScreen === 'hunt-connect-prompt') {
    return (
      <div 
        className="w-full h-screen overflow-hidden flex items-center justify-center"
        style={{
          backgroundImage: `url(${callingBackgroundImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="bg-white rounded-lg p-6 m-4 max-w-lg w-full mx-4 -mt-12">
          <h2 className="text-xl font-bold mb-4 text-center">Jakt idag!</h2>
          <p className="text-xl font-bold mb-4 text-center">
            {huntToConnect?.title}
          </p>
          <p className="text-gray-600 mb-6 text-center text-base">
            Vill du ansluta till jakten?
          </p>
          <div className="flex gap-3">
            <button
              onClick={(e) => {
                console.log('🔴 ANSLUT BUTTON CLICKED!!! Event:', e);
                console.log('🔴 huntToConnect:', huntToConnect);
                console.log('🔴 currentScreen before:', currentScreen);
                
                try {
                  // Connect to hunt - go to hunt interface with active hunt
                  console.log('🎯 User connecting to hunt:', huntToConnect?.id);
                  setHasConnectedToHunt(true); // Mark as connected
                  console.log('🔴 About to set navigate-to-stand screen...');
                  setCurrentScreen('navigate-to-stand');
                  console.log('🔴 Screen changed successfully!');
                } catch (error) {
                  console.error('🔴 ERROR in Anslut click handler:', error);
                }
              }}
              className="flex-1 bg-green-600 text-white py-4 px-4 rounded-lg font-bold hover:bg-green-700 mt-1"
            >
              Anslut
            </button>
            <button
              onClick={() => {
                // Decline - proceed with normal scenarios (C, D, or E)
                console.log('🎯 User declined hunt connection, checking property scenarios');
                setHuntToConnect(null);
                
                if (startupData?.hasProperties) {
                  if (startupData.multipleProperties) {
                    setCurrentScreen('property-selection');
                  } else {
                    setSelectedProperty(startupData.properties[0]);
                    setCurrentScreen('navigate-to-stand');
                  }
                } else {
                  setCurrentScreen('navigate-to-stand');
                }
              }}
              className="flex-1 bg-gray-300 text-gray-700 py-4 px-4 rounded-lg font-medium hover:bg-gray-400 mt-1"
            >
              Hoppa över
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Hunt Selection - Multiple hunts available
  if (currentScreen === 'hunt-selection') {
    return (
      <HuntSelection
        availableHunts={availableHunts}
        onHuntSelect={handleHuntSelect}
        onBack={handleHuntSelectionBack}
        isLoading={isLoggingIn}
      />
    );
  }

  // Property Selection - Scenario E
  if (currentScreen === 'property-selection') {
    return (
      <div className="w-full h-screen overflow-hidden bg-gray-900 flex items-center justify-center">
        <div className="bg-white rounded-lg p-6 m-4 max-w-sm">
          <h2 className="text-xl font-bold mb-4 text-center">Välj Jaktmark</h2>
          <p className="text-gray-600 mb-6 text-center text-sm">
            Du har tillgång till flera jaktmarker. Vilken vill du visa?
          </p>
          <div className="space-y-3">
            {startupData?.properties?.map((property: any) => (
              <button
                key={property.id}
                onClick={() => {
                  console.log('🎯 User selected property:', property.name);
                  setSelectedProperty(property);
                  setCurrentScreen('navigate-to-stand');
                }}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-green-700 text-left"
              >
                {property.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Navigate to Stand screen - All scenarios end here
  if (currentScreen === 'navigate-to-stand') {
    // Determine if we have an active hunt (user connected to today's hunt)
    const hasActiveHunt = !!huntToConnect;
    const selectedPropertyData = selectedProperty || (startupData?.properties?.[0]);
    
    console.log('🎯 NavigateToStand - hasActiveHunt:', hasActiveHunt, 'selectedProperty:', selectedPropertyData?.name);
    
    return (
      <div className="w-full h-screen overflow-hidden">
        <NavigateToStand 
          hasActiveHunt={hasActiveHunt} 
          user={user}
          selectedProperty={selectedPropertyData}
          huntData={huntToConnect}
        />
      </div>
    );
  }


  // REMOVED: No more 'authenticated' screen redirect
  // The startup logic useEffect is now the single source of truth for screen transitions

  return null;
}