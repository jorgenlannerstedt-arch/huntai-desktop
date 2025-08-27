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
      if (method !== 'email' && !authData.hasOfflineCredentials) {
        return { success: true, needsOfflineSetup: true };
      }
      
      return { success: true };
    } else {
      const error = await authResponse.json();
      return { success: false, error: error.message || 'Inloggning misslyckades' };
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

// Mobile authentication hook
export const useMobileAuth = (): MobileAuthState => {
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/auth/user'],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    enabled: false, // Disable server auth check for mobile app - we use offline auth
  });
  
  // Use mobile auth data instead of separate cached data
  const isAuthenticated = isUserAuthenticated();
  const mobileUser = getCachedUserData();
  
  // Force recheck of localStorage data on every render to catch changes after login
  const hasValidAuth = !!localStorage.getItem('mobile_auth_data') && 
                      !!localStorage.getItem('mobile_auth_timestamp') && 
                      isAuthenticated;
  
  // Prevent infinite loops on iPhone by limiting debug logging frequency
  const now = Date.now();
  const lastLog = parseInt(localStorage.getItem('last_auth_debug_log') || '0');
  if (now - lastLog > 1000) { // Only log once per second max
    localStorage.setItem('last_auth_debug_log', now.toString());
    console.log('🔍 MOBILE AUTH DEBUG:', {
      isAuthenticated,
      hasValidAuth,
      mobileUser: mobileUser ? { id: mobileUser.id, email: mobileUser.email } : null,
      hasStoredData: !!localStorage.getItem('mobile_auth_data'),
      timestamp: localStorage.getItem('mobile_auth_timestamp'),
      userAgent: navigator.userAgent.includes('iPhone') ? 'iPhone' : 'Other'
    });
  }
  
  return {
    isAuthenticated: hasValidAuth,
    user: mobileUser,
    isLoading: false, // Never loading since we don't fetch from server
    canAccessOffline: hasValidAuth,
    guestAccessToken: localStorage.getItem('guest_invitation_token') || undefined
  };
};