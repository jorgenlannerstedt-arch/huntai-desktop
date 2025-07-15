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

// Browser-based authentication (similar to Figma)
export const initiateWebAuthentication = (): void => {
  // Store current URL for return after auth
  const returnUrl = window.location.href;
  localStorage.setItem('mobile_return_url', returnUrl);
  
  // Redirect to main web app for authentication
  const authUrl = `${window.location.origin}/api/login?mobile=true&return_url=${encodeURIComponent(returnUrl)}`;
  window.location.href = authUrl;
};

// Handle return from web authentication
export const handleAuthReturn = (): boolean => {
  const urlParams = new URLSearchParams(window.location.search);
  const authSuccess = urlParams.get('auth') === 'success';
  const returnUrl = localStorage.getItem('mobile_return_url');
  
  if (authSuccess && returnUrl) {
    localStorage.removeItem('mobile_return_url');
    return true;
  }
  
  return false;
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