import { useQuery } from '@tanstack/react-query';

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

// Offline-first authentication for remote hunting locations
export const initiateOfflineAuthentication = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
  try {
    // Try online authentication first if connectivity is available
    const response = await fetch('/api/auth/mobile-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(5000) // 5 second timeout
    });
    
    if (response.ok) {
      const authData = await response.json();
      // Store authentication data for offline use
      localStorage.setItem('mobile_auth_data', JSON.stringify(authData));
      localStorage.setItem('mobile_auth_timestamp', Date.now().toString());
      return { success: true };
    } else {
      const error = await response.json();
      return { success: false, error: error.message || 'Inloggning misslyckades' };
    }
  } catch (error) {
    // If online auth fails, check for cached credentials
    const cachedAuth = localStorage.getItem('mobile_auth_data');
    const cachedTimestamp = localStorage.getItem('mobile_auth_timestamp');
    
    if (cachedAuth && cachedTimestamp) {
      const authData = JSON.parse(cachedAuth);
      const timestamp = parseInt(cachedTimestamp);
      const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      // Check if credentials match cached data and are still valid
      if (authData.email === email && timestamp > oneWeekAgo) {
        return { success: true };
      }
    }
    
    return { success: false, error: 'Ingen internetanslutning och inga cachade autentiseringsuppgifter' };
  }
};

// Guest access with offline token validation
export const initiateGuestAccess = async (accessToken: string): Promise<{ success: boolean; huntData?: any; error?: string }> => {
  try {
    // Try online validation first
    const response = await fetch(`/api/guest-access/${accessToken}`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000)
    });
    
    if (response.ok) {
      const huntData = await response.json();
      // Cache hunt data for offline use
      localStorage.setItem('guest_hunt_data', JSON.stringify(huntData));
      localStorage.setItem('guest_access_token', accessToken);
      return { success: true, huntData };
    }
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
  
  return timestamp > oneWeekAgo;
};

// Get cached user data
export const getCachedUserData = (): any => {
  const cachedAuth = localStorage.getItem('mobile_auth_data');
  if (cachedAuth) {
    return JSON.parse(cachedAuth);
  }
  return null;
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
    const response = await fetch(`/api/guest-access/${token}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (response.ok) {
      const huntData = await response.json();
      // Store for offline access
      localStorage.setItem('guest_hunt_data', JSON.stringify(huntData));
      localStorage.setItem('guest_invitation_token', token);
      
      return { canAccess: true, huntData };
    }
    
    return { canAccess: false };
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
    enabled: !isMobileBrowser(), // Only check if not in mobile browser mode
  });
  
  const offlineData = getOfflineData();
  
  return {
    isAuthenticated: !!user || offlineData.isValid,
    user: user || offlineData.user,
    isLoading,
    canAccessOffline: offlineData.isValid,
    guestAccessToken: localStorage.getItem('guest_invitation_token') || undefined
  };
};