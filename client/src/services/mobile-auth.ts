import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export interface MobileAuthState {
  isAuthenticated: boolean;
  user: any;
  isLoading: boolean;
  canAccessOffline: boolean;
  guestAccessToken?: string;
}

// Mobile device detection
export const isMobileDevice = (): boolean => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
         (window.innerWidth <= 768 && window.innerHeight <= 1024);
};

// Check if user is accessing from mobile browser
export const isMobileBrowser = (): boolean => {
  return isMobileDevice() && !window.matchMedia('(display-mode: standalone)').matches;
};

// Hybrid authentication strategy: Works for all signup methods (Email, Google, Apple)
export const initiateHybridAuthentication = async (method: 'email' | 'google' | 'apple', credentials?: { email: string, password: string }): Promise<{ success: boolean; error?: string; needsOfflineSetup?: boolean }> => {
  try {
    let authResponse;
    
    if (method === 'email' && credentials) {
      // Email/password authentication
      const authData = await apiRequest('/api/auth/mobile-login', 'POST', credentials);
      authResponse = { ok: true, json: async () => authData };
    } else {
      // Google/Apple OAuth authentication
      const authData = await apiRequest('/api/auth/oauth-mobile', 'POST', { method });
      authResponse = { ok: true, json: async () => authData };
    }
    
    if (authResponse.ok) {
      const authData = await authResponse.json();
      
      // Store authentication data for offline use
      localStorage.setItem('mobile_auth_data', JSON.stringify(authData));
      localStorage.setItem('mobile_auth_timestamp', Date.now().toString());
      localStorage.setItem('mobile_auth_method', method);
      
      // For Google/Apple users, check if they need to set up offline credentials
      if (method !== 'email' && !(authData as any)?.hasOfflineCredentials) {
        return { success: true, needsOfflineSetup: true };
      }
      
      return { success: true };
    } else {
      const error = await authResponse.json();
      return { success: false, error: (error as any)?.message || 'Inloggning misslyckades' };
    }
  } catch (error) {
    // Offline fallback: Check for cached credentials
    return await handleOfflineFallback(method, credentials);
  }
};

// Offline-first authentication for remote hunting locations
export const initiateOfflineAuthentication = async (emailOrPhone: string, password: string): Promise<{ success: boolean; error?: string }> => {
  return await initiateHybridAuthentication('email', { email: emailOrPhone, password });
};

// Handle offline fallback for all authentication methods
const handleOfflineFallback = async (method: 'email' | 'google' | 'apple', credentials?: { email: string, password: string }): Promise<{ success: boolean; error?: string }> => {
  const cachedAuth = localStorage.getItem('mobile_auth_data');
  const cachedTimestamp = localStorage.getItem('mobile_auth_timestamp');
  const cachedMethod = localStorage.getItem('mobile_auth_method');
  
  if (cachedAuth && cachedTimestamp && cachedMethod) {
    const authData = JSON.parse(cachedAuth);
    const timestamp = parseInt(cachedTimestamp);
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    // Check if cached credentials are still valid
    if (timestamp > oneWeekAgo) {
      // For email authentication, verify email matches
      if (method === 'email' && credentials && authData.email === credentials.email) {
        return { success: true };
      }
      // For OAuth methods, user can access with cached session
      else if (method !== 'email' && cachedMethod === method) {
        return { success: true };
      }
    }
  }
  
  return { success: false, error: 'Ingen internetanslutning och inga cachade autentiseringsuppgifter' };
};

// Guest access with offline token validation
export const initiateGuestAccess = async (accessToken: string): Promise<{ success: boolean; huntData?: any; error?: string }> => {
  try {
    // Try online validation first
    const huntData = await apiRequest(`/api/guest-access/${accessToken}`, 'GET', {});
    
    // Cache hunt data for offline use
    localStorage.setItem('guest_hunt_data', JSON.stringify(huntData));
    localStorage.setItem('guest_access_token', accessToken);
    
    return { success: true, huntData };
  } catch (error) {
    // Fallback to cached guest data
    const cachedHuntData = localStorage.getItem('guest_hunt_data');
    const cachedToken = localStorage.getItem('guest_access_token');
    
    if (cachedHuntData && cachedToken === accessToken) {
      const huntData = JSON.parse(cachedHuntData);
      return { success: true, huntData };
    }
  }
  
  return { success: false, error: 'Ogiltigt åtkomsttoken och ingen cachad data' };
};

// Check if user is authenticated (online or offline)
export const isUserAuthenticated = (): boolean => {
  const cachedAuth = localStorage.getItem('mobile_auth_data');
  const cachedTimestamp = localStorage.getItem('mobile_auth_timestamp');
  
  if (!cachedAuth || !cachedTimestamp) return false;
  
  const timestamp = parseInt(cachedTimestamp);
  const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  
  // Additional check: verify the cached data is actually valid
  try {
    const authData = JSON.parse(cachedAuth);
    if (!authData || !authData.id) return false;
  } catch (e) {
    // Invalid cached data
    localStorage.removeItem('mobile_auth_data');
    localStorage.removeItem('mobile_auth_timestamp');
    return false;
  }
  
  return timestamp > oneWeekAgo;
};

// Get cached user data
export const getCachedUserData = (): any => {
  const cachedAuth = localStorage.getItem('mobile_auth_data');
  if (cachedAuth) {
    try {
      return JSON.parse(cachedAuth);
    } catch (e) {
      console.error('Failed to parse cached auth data:', e);
      return null;
    }
  }
  return null;
};

// Mobile logout function
export const mobileLogout = (): void => {
  // Clear all mobile auth data
  localStorage.removeItem('mobile_auth_data');
  localStorage.removeItem('mobile_auth_timestamp');
  localStorage.removeItem('mobile_auth_method');
  localStorage.removeItem('guest_hunt_data');
  localStorage.removeItem('guest_access_token');
  localStorage.removeItem('guest_invitation_token');
  localStorage.removeItem('selectedPass');
  
  // Redirect to mobile welcome screen instead of main website
  window.location.href = '/mobile-app';
};

// Guest access for invited users at hunt location
export const checkGuestAccess = async (invitationToken?: string): Promise<{ canAccess: boolean; huntData?: any }> => {
  try {
    // Check if user has invitation token in URL or localStorage
    const token = invitationToken || 
                  new URLSearchParams(window.location.search).get('token') ||
                  localStorage.getItem('guest_invitation_token');
    
    if (!token) {
      return { canAccess: false };
    }
    
    // Verify guest access and get hunt data
    const huntData = await apiRequest(`/api/guest-access/${token}`, 'GET', {});
    
    // Store for offline access
    localStorage.setItem('guest_hunt_data', JSON.stringify(huntData));
    localStorage.setItem('guest_invitation_token', token);
    
    return { canAccess: true, huntData };
  } catch (error) {
    console.error('Guest access check failed:', error);
    
    // Check if we have offline data
    const offlineData = localStorage.getItem('guest_hunt_data');
    if (offlineData) {
      try {
        const huntData = JSON.parse(offlineData);
        return { canAccess: true, huntData };
      } catch (e) {
        console.error('Failed to parse offline hunt data:', e);
      }
    }
    
    return { canAccess: false };
  }
};

// Setup offline credentials for Google/Apple users
export const setupOfflineCredentials = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
  try {
    await apiRequest('/api/auth/setup-offline', 'POST', { email, password });
    
    // Update cached auth data with offline credentials
    const cachedAuth = localStorage.getItem('mobile_auth_data');
    if (cachedAuth) {
      const updatedAuthData = { ...JSON.parse(cachedAuth), hasOfflineCredentials: true };
      localStorage.setItem('mobile_auth_data', JSON.stringify(updatedAuthData));
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: 'Anslutningsfel vid konfiguration av offline-åtkomst' };
  }
};

// Offline capability management
export const enableOfflineMode = (): void => {
  // Register service worker for offline functionality
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/mobile-sw.js')
      .then(registration => {
        console.log('Mobile service worker registered:', registration);
      })
      .catch(error => {
        console.error('Service worker registration failed:', error);
      });
  }
};

// Cache essential data for offline use
export const cacheEssentialData = async (userData: any, huntData?: any): Promise<void> => {
  try {
    // Cache user data
    localStorage.setItem('cached_user_data', JSON.stringify(userData));
    
    // Cache hunt data if available
    if (huntData) {
      localStorage.setItem('cached_hunt_data', JSON.stringify(huntData));
    }
    
    // Cache timestamp
    localStorage.setItem('cache_timestamp', new Date().toISOString());
  } catch (error) {
    console.error('Failed to cache essential data:', error);
  }
};

// Check if offline data is available and valid
export const getOfflineData = (): { user?: any; huntData?: any; isValid: boolean } => {
  try {
    const cachedUser = localStorage.getItem('cached_user_data');
    const cachedHunt = localStorage.getItem('cached_hunt_data');
    const cacheTimestamp = localStorage.getItem('cache_timestamp');
    
    if (!cacheTimestamp) {
      return { isValid: false };
    }
    
    // Check if cache is not too old (24 hours)
    const cacheAge = Date.now() - new Date(cacheTimestamp).getTime();
    const isValid = cacheAge < 24 * 60 * 60 * 1000;
    
    return {
      user: cachedUser ? JSON.parse(cachedUser) : undefined,
      huntData: cachedHunt ? JSON.parse(cachedHunt) : undefined,
      isValid
    };
  } catch (error) {
    console.error('Failed to get offline data:', error);
    return { isValid: false };
  }
};

// Mobile authentication hook - simplified for iPhone Safari compatibility
export const useMobileAuth = (): MobileAuthState => {
  // CRITICAL FIX: Enable server auth check for mobile app to get proper user data
  const { data: serverUser, isLoading: serverUserLoading } = useQuery({
    queryKey: ['/api/auth/user'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: true, // Enable server auth check to get user data
  });
  
  // Simplified authentication check for iPhone Safari compatibility  
  const authData = localStorage.getItem('mobile_auth_data');
  const authTimestamp = localStorage.getItem('mobile_auth_timestamp');
  const isAuthenticated = !!(authData && authTimestamp);
  const mobileUser = authData ? (() => {
    try {
      return JSON.parse(authData);
    } catch (e) {
      return null;
    }
  })() : null;
  
  // CRITICAL FIX: Use server user data when available, fallback to mobile cache
  const user = serverUser || mobileUser;
  
  // CRITICAL FIX: Smart loading logic - only loading if we have no user data at all
  const isLoading = serverUserLoading && !user;
  
  // Very limited debug logging to prevent iPhone performance issues
  const shouldLog = Date.now() % 3000 < 100; // Log roughly every 3 seconds
  if (shouldLog) {
    console.log('🔍 MOBILE AUTH DEBUG:', {
      hasAuth: !!authData,
      hasServerUser: !!serverUser,
      hasMobileUser: !!mobileUser,
      finalUser: !!user,
      userEmail: user?.email || 'none',
      isAuthenticated,
      serverUserLoading,
      finalIsLoading: isLoading
    });
  }
  
  return {
    isAuthenticated,
    user: user, // CRITICAL FIX: Return the combined user data
    isLoading: isLoading, // CRITICAL FIX: Smart loading - only if no user data
    canAccessOffline: isAuthenticated,
    guestAccessToken: localStorage.getItem('guest_invitation_token') || undefined
  };
};