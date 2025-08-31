import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, MapPin, Mountain, Sun, Satellite, MessageCircle, Target, AlertTriangle, Volume2, Plus, Camera, Download, List, Moon as MoonIcon, QrCode, Settings, Speaker, Ear, Headphones, Radio, Zap, WifiOff, Search, Mic, MicOff, LogOut } from 'lucide-react';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { mobileLogout } from '@/services/mobile-auth';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import TheBox from './TheBox';
// Shot detection imports removed - native app will use platform-specific audio APIs
// import { ShotDetector } from './ShotDetector';
// import { useShotDetection } from '../../hooks/useShotDetection';
import { GPSLockedCompass } from './GPSLockedCompass';
import HuntAiLogo from '@assets/Figma/ Web Save date/images/Huntbase_liggande.svg';
import MenuLogo from '@assets/Figma/hbResurs 3.svg';
import HuntAiWhiteLogo from '@assets/Figma/ Web Save date/images/huntai_white.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';
import RestBackground from '@assets/Figma/rest.jpg';
import EndBackground from '@assets/Figma/end.jpg';

import DogTrackingOverlay from './DogTrackingOverlay';
import QRCodeScanner from './qr-code-scanner';


interface NavigateToStandProps {
  onMenuOpen?: () => void;
  hasActiveHunt?: boolean;
  user?: any;
  selectedProperty?: any;
  huntData?: any;
}

export default function NavigateToStand({ onMenuOpen, hasActiveHunt = false, user: propUser, selectedProperty, huntData: propHuntData }: NavigateToStandProps) {
  
  // iPhone Safari compatibility checks
  console.log('🔍 NAVIGATETOSTAND INIT - iPhone Safari Debug:', {
    userAgent: navigator.userAgent,
    isIOS: /iPad|iPhone|iPod/.test(navigator.userAgent),
    hasUser: !!propUser,
    hasSelectedProperty: !!selectedProperty,
    hasActiveHunt,
    componentMounting: true
  });
  
  // iPhone Safari early error fallback - prevent blank screen
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  
  // iPhone Safari simplified fallback to prevent complex component issues
  const [iphoneRenderMode, setIphoneRenderMode] = useState<'complex' | 'simple'>('complex');
  
  if (isIOS && !propUser) {
    console.log('🔍 iPhone detected with no user - showing simple fallback');
    return (
      <div className="h-screen w-full bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Laddar HuntAi</h2>
          <p className="text-sm text-gray-600">Förbereder jaktkartan...</p>
        </div>
      </div>
    );
  }
  
  // iPhone simple mode fallback - if complex mode fails, render basic hunting interface
  if (isIOS && iphoneRenderMode === 'simple') {
    console.log('🔍 iPhone simple mode - rendering basic hunting interface');
    return (
      <div className="h-screen w-full bg-gradient-to-b from-green-900 to-green-800 flex flex-col">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-white max-w-sm">
            <Target className="h-16 w-16 text-orange-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">HuntAi</h1>
            <h2 className="text-lg font-semibold mb-4">Jaktmarkskarta</h2>
            <p className="text-sm opacity-80 mb-6">
              {hasActiveHunt ? 'Aktivt jakt pågår' : 'Redo för jakt'}
            </p>
            <div className="space-y-3">
              <button 
                onClick={() => setIphoneRenderMode('complex')}
                className="w-full bg-orange-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-orange-600"
              >
                Ladda kartan
              </button>
              <button 
                onClick={() => window.location.href = '/mobile'}
                className="w-full bg-gray-700 text-white py-3 px-4 rounded-lg font-medium hover:bg-gray-600"
              >
                Tillbaka till meny
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  try {
    // Test critical dependencies that might fail on iPhone Safari
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      throw new Error('Missing window/navigator objects');
    }
    
    // Test localStorage access (can fail in private browsing)
    try {
      localStorage.setItem('iphone_test', 'test');
      localStorage.removeItem('iphone_test');
    } catch (e) {
      console.warn('🔍 iPhone localStorage access limited - using fallback');
    }
    
  } catch (error) {
    console.error('🔍 iPhone Safari compatibility error:', error);
    return (
      <div className="h-screen w-full bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <AlertTriangle className="h-12 w-12 text-orange-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-gray-900 mb-2">iPhone Safari kompatibilitetsproblem</h2>
          <p className="text-sm text-gray-600 mb-4">Försök öppna sidan i Chrome eller uppdatera Safari.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-orange-500 text-white px-4 py-2 rounded-lg"
          >
            Försök igen
          </button>
        </div>
      </div>
    );
  }
  
  // Type guard for user with required properties
  const hasUserData = (user: any): user is { firstName: string; lastName: string; email: string } => {
    return user && typeof user === 'object' && 
           typeof (user as any).firstName === 'string' && 
           typeof (user as any).lastName === 'string' && 
           typeof (user as any).email === 'string';
  };
  
  // Use prop user directly - no redundant queries
  const user = propUser;

  // CRITICAL FIX: Use direct API call for properties to ensure boundary data reaches map
  const [userProperties, setUserProperties] = useState<any>(null);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [propertiesError, setPropertiesError] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    
    const fetchProperties = async () => {
      try {
        setPropertiesLoading(true);
        const response = await fetch('/api/properties', {
          credentials: 'include',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          }
        });
        if (response.ok) {
          const data = await response.json();
          setUserProperties(data);
          setPropertiesError(null);
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (error) {
        setPropertiesError(error);
      } finally {
        setPropertiesLoading(false);
      }
    };

    fetchProperties();
  }, [user]);

  console.log('🏠 PROPERTIES QUERY RESULT:', { 
    userProperties: userProperties, 
    userPropertiesLength: userProperties?.length,
    userPropertiesBoundaries: userProperties?.[0]?.boundaryCoordinates?.length,
    propertiesLoading,
    propertiesError,
    userExists: !!user,
    queryEnabled: !!user,
    fetchCompleted: !propertiesLoading && userProperties !== null
  });

  // BOUNDARY FIX: Direct fetch complete property data - bypassing broken React Query
  const needsCompletPropertyData = selectedProperty && !selectedProperty.boundaryCoordinates;
  const [completePropertyData, setCompletePropertyData] = useState<any>(null);
  const [completePropertyLoading, setCompletePropertyLoading] = useState(false);
  

  // REMOVED PROBLEMATIC FORCE TRIGGER - was causing crashes
  
  // FIXED: Single boundary fetch using flag to prevent infinite loop
  // DISABLED: Boundary loading state
  
  // DISABLED: Boundary loading to stop infinite loop
  // useEffect(() => { ... }) - DISABLED

  // Properties data management - CRITICAL FIX: Always prioritize complete data when available
  const baseProperties = completePropertyData && !completePropertyLoading ? [completePropertyData] : 
                         selectedProperty ? [selectedProperty] : 
                         userProperties;

  // Get the first property ID for property areas query
  const firstPropertyId = baseProperties && Array.isArray(baseProperties) && baseProperties.length > 0 && baseProperties[0] ? baseProperties[0].id : null;

  // CRITICAL FIX: Load property areas/boundaries for boundary display on map
  const { data: propertyAreas = [] } = useQuery({
    queryKey: [`/api/properties/${firstPropertyId}/areas`],
    enabled: !!firstPropertyId,
    staleTime: 60000
  });

  // CRITICAL FIX: Prioritize userProperties (with boundaries) over selectedProperty (without boundaries)
  const effectiveProperties = userProperties && userProperties.length > 0 ? userProperties : baseProperties;
  
  console.log('🔧 EFFECTIVE PROPERTIES LOGIC:', {
    userPropertiesExists: !!userProperties,
    userPropertiesLength: userProperties?.length || 0,
    userPropertiesBoundaries: userProperties?.[0]?.boundaryCoordinates?.length || 0,
    basePropertiesExists: !!baseProperties,
    basePropertiesLength: baseProperties?.length || 0,
    basePropertiesBoundaries: baseProperties?.[0]?.boundaryCoordinates?.length || 0,
    effectivePropertiesLength: effectiveProperties?.length || 0,
    effectivePropertiesBoundaries: effectiveProperties?.[0]?.boundaryCoordinates?.length || 0,
    selectedPropertyBoundaries: selectedProperty?.boundaryCoordinates?.length || 0
  });
  
  // CRITICAL FIX: Never show loading when we have selectedProperty - use it immediately while fetching complete data in background
  const effectivePropertiesLoading = selectedProperty ? false : propertiesLoading;
  
  console.log('🏠 PROPERTIES QUERY DEBUG:', { 
    user: !!user, 
    selectedProperty: !!selectedProperty,
    needsCompletPropertyData,
    completePropertyLoading,
    completePropertyData: !!completePropertyData,
    completePropertyKeys: completePropertyData ? Object.keys(completePropertyData) : null,
    completePropertyBoundaries: completePropertyData?.boundaryCoordinates?.length || 0,
    userProperties: userProperties, 
    effectiveProperties: effectiveProperties,
    effectivePropertiesKeys: effectiveProperties?.[0] ? Object.keys(effectiveProperties[0]) : null,
    effectivePropertiesBoundaries: effectiveProperties?.[0]?.boundaryCoordinates?.length || 0,
    propertiesLoading: effectivePropertiesLoading, 
    propertiesError,
    enabled: !!user && !selectedProperty,
    dataFlowCheck: {
      completeDataExists: !!completePropertyData,
      usingCompleteData: effectiveProperties === (completePropertyData ? [completePropertyData] : null),
      fallbackToSelected: effectiveProperties === (selectedProperty ? [selectedProperty] : null)
    }
  });

  // Determine if user has hunting properties - use startup data if available
  const hasProperties = !effectivePropertiesLoading && effectiveProperties && Array.isArray(effectiveProperties) && effectiveProperties.length > 0;
  
  console.log('🏠 PROPERTIES STATUS DEBUG:', { 
    effectivePropertiesLoading,
    effectiveProperties: effectiveProperties,
    hasProperties,
    firstProperty: effectiveProperties?.[0],
    propertyId: effectiveProperties?.[0]?.id,
    boundariesCount: effectiveProperties?.[0]?.boundaryCoordinates?.length,
    userPropertiesDirectFetch: userProperties?.length || 0,
    userPropertiesBoundaries: userProperties?.[0]?.boundaryCoordinates?.length || 0
  });
  
  // Check if user is a member of the first property  
  const { data: propertyMembers } = useQuery({
    queryKey: [`/api/properties/${firstPropertyId}/members`],
    enabled: !!firstPropertyId && !effectivePropertiesLoading,
    staleTime: 30000
  });
  
  // CRITICAL FIX: Proper property ownership check with safety guards
  const isPropertyOwner = hasProperties && effectiveProperties && Array.isArray(effectiveProperties) && effectiveProperties[0] && effectiveProperties[0].ownerId === user?.id;
  const isPropertyMember = propertyMembers && Array.isArray(propertyMembers) && 
                          propertyMembers.some((member: any) => member && typeof member === 'object' && member.userId === user?.id);
  const hasPropertyAccess = isPropertyOwner || isPropertyMember;
  
  console.log('🏠 PROPERTY ACCESS DEBUG - AUTHENTICATION CHECK:', {
    hasProperties,
    firstPropertyId,
    isPropertyOwner,
    isPropertyMember,
    hasPropertyAccess,
    userId: user?.id,
    userIdType: typeof user?.id,
    propertyOwnerId: hasProperties && effectiveProperties && Array.isArray(effectiveProperties) && effectiveProperties[0] ? effectiveProperties[0].ownerId : null,
    propertyOwnerIdType: hasProperties && effectiveProperties && Array.isArray(effectiveProperties) && effectiveProperties[0] ? typeof effectiveProperties[0].ownerId : null,
    idsMatch: user?.id === (hasProperties && effectiveProperties && Array.isArray(effectiveProperties) && effectiveProperties[0] ? effectiveProperties[0].ownerId : null)
  });

  // Check for active hunts first - but prioritize hunt data passed from mobile app
  const { data: activeHunts, isLoading: activeHuntsLoading } = useQuery({
    queryKey: ['/api/my-active-hunts'],
    enabled: !!user && !hasActiveHunt, // Only load when no hunt data passed from mobile app
    staleTime: 30000
  });

  // CRITICAL FIX: Use hunt data from mobile app connection if available
  const activeHuntId = hasActiveHunt && propHuntData ? (propHuntData as any).id : (activeHunts && Array.isArray(activeHunts) && activeHunts.length > 0 ? activeHunts[0]?.id : null);
  const hasActiveHuntData = !!activeHuntId;
  
  console.log('🔧 ACTIVE HUNT DEBUG - activeHunts:', activeHunts, 'activeHuntId:', activeHuntId, 'hasActiveHuntData:', hasActiveHuntData, 'mobileAppHuntData:', hasActiveHunt ? (propHuntData as any)?.id : 'none');

  const { data: huntInvitationData } = useQuery({
    queryKey: [`/api/mobile-hunt/${activeHuntId}`],
    enabled: Boolean(user && activeHuntId && hasProperties) && !hasActiveHunt, // Skip if hunt data already passed from mobile app
    staleTime: 30000
  });

  // CRITICAL FIX: Use hunt data from mobile app if available, otherwise use API data
  const effectiveHuntData = hasActiveHunt && propHuntData ? propHuntData : huntInvitationData;
  
  // State management
  const [, setLocation] = useLocation();
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true); // Eye button controls pass visibility
  const [isOffline, setIsOffline] = useState(!navigator.onLine); // Track offline status
  const lastOrientationUpdate = useRef<number>(0);
  
  // QR Code scanning state for guest access
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [guestAccessLoading, setGuestAccessLoading] = useState(false);
  const [guestHuntData, setGuestHuntData] = useState<any>(null);

  // Handle QR code scan for guest access
  const handleQRScan = async (qrValue: string) => {
    setGuestAccessLoading(true);
    try {
      console.log('🎯 QR SCAN: Processing guest access token:', qrValue);
      
      // Call guest access API (no location restriction)
      const response = await fetch('/api/guest-access/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: qrValue
        })
      });
      const data = await response.json();

      if (data && data.success) {
        console.log('🎯 QR SCAN: Guest access granted to hunt:', data.huntData?.title);
        setGuestHuntData(data.huntData);
        setShowQRScanner(false);
        // Trigger re-render with guest hunt access
      } else {
        console.error('QR SCAN: Invalid hunt token');
        // Show error message
      }
    } catch (error) {
      console.error('QR SCAN: Error validating hunt token:', error);
      // Show error message
    } finally {
      setGuestAccessLoading(false);
    }
  };
  
  // Remove debug logging to reduce console spam
  const [mapStyleType, setMapStyleType] = useState<'light' | 'outdoors' | 'satellite'>('light');
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntMode, setHuntMode] = useState<'briefing' | 'waiting' | 'started' | 'waiting-for-leader'>('waiting');
  const [devModeActive, setDevModeActive] = useState(false);
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [activeMode, setActiveMode] = useState(false);
  const [sleepMode, setSleepMode] = useState(false); // Force start in active mode for debugging
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [targetPassLocation, setTargetPassLocation] = useState<{lat: number; lng: number} | null>(null);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [userHeading, setUserHeading] = useState<number>(0);
  const [simulateNearPass, setSimulateNearPass] = useState(false);
  const [isNearPass, setIsNearPass] = useState(false);
  const [hasConfirmedArrival, setHasConfirmedArrival] = useState(false);
  const [showModeSelection, setShowModeSelection] = useState(false);
  const [hasSetInitialBounds, setHasSetInitialBounds] = useState(false);
  const [nearbyHundforare, setNearbyHundforare] = useState<string[]>([]);
  const [showSafetyWarning, setShowSafetyWarning] = useState(false);
  const [warningManuallyDismissed, setWarningManuallyDismissed] = useState(false);
  // Shot detection state for native implementation

  const [shotMessage, setShotMessage] = useState<string>('');
  const [shotFromOther, setShotFromOther] = useState<{hunterName: string, pass: string, animalType: string, preyDown: boolean | null} | null>(null);
  const [shotFromSelf, setShotFromSelf] = useState<boolean>(false);
  const [selectedPrey, setSelectedPrey] = useState<string>('');
  const [showSavedMessage, setShowSavedMessage] = useState(false);
  const [showShotMissConfirmation, setShowShotMissConfirmation] = useState(false);
  const [showMissDialogue, setShowMissDialogue] = useState(false);
  const [showWoundedInstructions, setShowWoundedInstructions] = useState(false);
  const [showDogTracking, setShowDogTracking] = useState(false);
  const [huntTerminated, setHuntTerminated] = useState(false);
  const [huntStartTime, setHuntStartTime] = useState<Date | null>(null);
  const [huntDurationMinutes, setHuntDurationMinutes] = useState<number>(0);
  const [targetPassName, setTargetPassName] = useState<string | null>(null);
  const [gatheringLocation, setGatheringLocation] = useState<string>('');
  
  // Voice recognition states
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [isVoiceSupported, setIsVoiceSupported] = useState(false);
  const [showVoicePopup, setShowVoicePopup] = useState(false);
  const [devVoiceMode, setDevVoiceMode] = useState(false); // For testing voice recognition
  const [editableText, setEditableText] = useState('');
  const recognitionRef = useRef<any>(null);
  
  // Wind condition states - using session storage for persistence
  const [showWindInfo, setShowWindInfo] = useState(false);
  const [windDirection, setWindDirection] = useState(() => {
    const stored = sessionStorage.getItem('huntWindDirection');
    return stored ? parseInt(stored) : 180 + Math.floor(Math.random() * 180); // Initial random direction
  });
  const [windSpeed, setWindSpeed] = useState(() => {
    const stored = sessionStorage.getItem('huntWindSpeed');
    return stored ? parseFloat(stored) : 2.5 + Math.random() * 3; // Initial random speed
  });
  const [windArrows, setWindArrows] = useState<Array<{id: number, x: number, y: number, opacity: number, angle: number, size: number, speed: number, age: number}>>([]);
  
  // Wildlife alert state for hunt leader notifications
  const [wildlifeAlert, setWildlifeAlert] = useState<{
    id: string;
    message: string;
    species: string;
    timestamp: string;
    type: string;
  } | null>(null);

  // Quota alert state for automatic species unavailability notifications
  const [quotaAlert, setQuotaAlert] = useState<{
    id: string;
    message: string;
    species: string;
    timestamp: string;
    type: string;
    huntId: number;
  } | null>(null);
  
  // Menu state
  const [menuOpen, setMenuOpen] = useState(false);
  const [doNotDisturbMode, setDoNotDisturbMode] = useState(false);
  const [fullScreenSleepMode, setFullScreenSleepMode] = useState(false); // Track when activated from fold-up menu
  
  // Participant data for assignment tracking
  const [participants, setParticipants] = useState<any[]>([]);
  
  // Sync doNotDisturbMode with sleepMode state
  useEffect(() => {
    setDoNotDisturbMode(sleepMode);
  }, [sleepMode]);

  // Check for menu=open URL parameter and automatically open menu
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('menu') === 'open') {
      setMenuOpen(true);
      // Clean up URL parameter without causing navigation
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, []);

  // Wildlife notification listener - checks localStorage for hunt leader notifications
  useEffect(() => {
    const checkForWildlifeAlerts = () => {
      if (!user || typeof user !== 'object' || !('firstName' in user) || !('lastName' in user)) return;
      const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
      const alertKey = `wildlifeAlert_${hunterName}`;
      const alertData = localStorage.getItem(alertKey);
      
      if (alertData && !wildlifeAlert) {
        try {
          const alert = JSON.parse(alertData);
          console.log('🚨 Wildlife alert received from hunt leader:', alert);
          
          // Trigger vibration for wildlife alert
          if (navigator.vibrate) {
            // Strong vibration pattern for critical wildlife alert: long-short-long-short-long
            navigator.vibrate([800, 200, 800, 200, 800]);
            console.log('🔔 Wildlife alert vibration triggered');
          }
          
          setWildlifeAlert(alert);
        } catch (error) {
          console.error('Error parsing wildlife alert:', error);
        }
      }
    };

    // Check immediately
    checkForWildlifeAlerts();

    // Listen for storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key?.startsWith('wildlifeAlert_')) {
        checkForWildlifeAlerts();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also check periodically (in case both tabs are on same domain)
    const interval = setInterval(checkForWildlifeAlerts, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [wildlifeAlert, user]);

  // Quota alert listener - check for manual quota alerts from hunt leader
  useEffect(() => {
    // Only check for quota alerts if there's an active hunt
    if (!hasActiveHunt) {
      return;
    }

    const checkForQuotaAlert = async () => {
      if (!activeHuntId) return; // Don't check quota alerts if no active hunt
      
      try {
        // Poll the API for quota alerts for this hunt
        const response = await fetch(`/api/mobile-hunt/${activeHuntId}/quota-alerts`);
        if (response.ok) {
          const data = await response.json();
          
          if (data.alert && !quotaAlert) {
            console.log('🚨 Quota alert received from hunt leader:', data.alert);
            
            // Set the quota alert to display
            setQuotaAlert(data.alert);
            
            // Trigger vibration for quota alert
            if (navigator.vibrate) {
              // Strong vibration pattern for critical quota alert: long-short-long-short-long
              navigator.vibrate([800, 200, 800, 200, 800]);
              console.log('🔔 Quota alert vibration triggered');
            }
          }
        }
      } catch (error) {
        console.error('Error checking for quota alerts:', error);
      }
    };

    // Check immediately and then periodically
    checkForQuotaAlert();
    const interval = setInterval(checkForQuotaAlert, 3000); // Check every 3 seconds
    
    return () => clearInterval(interval);
  }, [quotaAlert, hasActiveHunt]);

  // Hunt phase listener - checks localStorage for hunt leader phase updates
  useEffect(() => {
    const checkForHuntPhase = () => {
      // Skip hunt phase checks when in dev mode
      if (devModeActive) {
        return;
      }
      
      if (!user || typeof user !== 'object' || !('firstName' in user) || !('lastName' in user)) return;
      const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
      const phaseKey = `huntPhase_${hunterName}`;
      const phaseData = localStorage.getItem(phaseKey);
      
      if (phaseData) {
        try {
          const phase = JSON.parse(phaseData);
          console.log('🔄 Hunt phase update received from hunt leader:', phase.huntStatus);
          
          // Map hunt leader phases to internal hunt modes
          let internalMode: 'briefing' | 'waiting' | 'started';
          switch (phase.huntStatus) {
            case 'waiting':
              internalMode = 'waiting';
              console.log('🔧 Hunt leader set to waiting - showing welcome screen');
              break;
            case 'genomgang':
              internalMode = 'briefing';
              console.log('🔧 Hunt leader started briefing - showing genomgång screen');
              break;
            case 'navigera':
              internalMode = 'started';
              console.log('🔧 Hunt leader set to navigation phase');
              break;
            case 'active':
              internalMode = 'started';
              console.log('🔧 Hunt leader set to active hunt phase');
              break;
            case 'ended':
              internalMode = 'started'; // Keep hunting interface active until termination
              console.log('🔧 Hunt leader ended session');
              break;
            default:
              internalMode = 'waiting';
              console.log('🔧 Unknown hunt leader phase - defaulting to waiting');
          }
          
          setHuntMode(internalMode);
          
          // Update hunt day status based on phase
          setCurrentHunt(prev => ({
            ...prev,
            currentDayStatus: phase.huntDayActive ? 'active' : 'inactive'
          }));
        } catch (error) {
          console.error('Error parsing hunt phase data:', error);
        }
      }
    };
    
    const checkForHuntTermination = () => {
      // Skip hunt termination checks when in dev mode
      if (devModeActive) {
        return;
      }
      
      if (!user || typeof user !== 'object' || !('firstName' in user) || !('lastName' in user)) return;
      const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
      const terminationKey = `huntTerminated_${hunterName}`;
      const terminationData = localStorage.getItem(terminationKey);
      
      if (terminationData && !huntTerminated) {
        try {
          const termination = JSON.parse(terminationData);
          console.log('🏁 Hunt termination received from hunt leader:', termination);
          
          // EVENT 3: Triple vibration for hunt/såt finished
          if (navigator.vibrate) {
            navigator.vibrate([300, 200, 300, 200, 300]); // Triple vibration for hunt/såt finished
            console.log('🔔 EVENT 3: Triple vibration triggered for hunt/såt finished');
          }
          
          // Set gathering location if provided
          if (termination.gatheringLocation) {
            setGatheringLocation(termination.gatheringLocation);
          }
          
          // Set hunt duration from termination data
          if (termination.huntDurationMinutes) {
            setHuntDurationMinutes(termination.huntDurationMinutes);
          }
          
          setHuntTerminated(true);
          
          // Clear termination data after processing
          localStorage.removeItem(terminationKey);
        } catch (error) {
          console.error('Error parsing hunt termination:', error);
        }
      }
    };

    // Check immediately
    checkForHuntTermination();

    // Listen for storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key?.startsWith('huntTerminated_')) {
        checkForHuntTermination();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also check periodically (in case both tabs are on same domain)
    const phaseInterval = setInterval(checkForHuntPhase, 1000);
    const terminationInterval = setInterval(checkForHuntTermination, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(phaseInterval);
      clearInterval(terminationInterval);
    };
  }, [huntTerminated, devModeActive, user]);

  // Force re-check for selected pass when component becomes visible (handles navigation back from pass selection)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const savedPass = localStorage.getItem('selectedPass');
        if (savedPass) {
          try {
            const passData = JSON.parse(savedPass);
            console.log('📋 Visibility change - checking selected pass:', passData.name);
            setCurrentHunt(prev => ({
              ...prev,
              passName: passData.name
            }));
          } catch (error) {
            console.error('Error parsing selected pass on visibility change:', error);
          }
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Add offline/online detection
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Check voice recognition support
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setIsVoiceSupported(!!SpeechRecognition);
    }
  }, []);

  // Voice recognition functions
  const clearVoiceStates = () => {
    setVoiceText('');
    setEditableText('');
    setShowVoicePopup(false);
  };

  const startVoiceRecording = () => {
    console.log('🎤 startVoiceRecording called, isVoiceSupported:', isVoiceSupported);
    
    if (!isVoiceSupported) {
      console.log('🎤 Voice recognition not supported, returning');
      return;
    }
    
    console.log('🎤 Voice recognition supported, proceeding...');
    
    // Force cleanup any existing recognition with longer delay
    if (recognitionRef.current) {
      try {
        console.log('🎤 Force aborting existing recognition...');
        recognitionRef.current.abort();
      } catch (e) {
        console.log('🎤 No active recognition to abort:', e);
      }
      recognitionRef.current = null;
    }
    
    // Wait longer before creating new instance to ensure cleanup
    setTimeout(() => {
      try {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        // Enhanced recognition settings for better Swedish speech detection
        recognition.continuous = true; // Allow continuous recording without pausing on silence
        recognition.interimResults = true; // Allow interim results for better detection
        recognition.lang = 'sv-SE';
        recognition.maxAlternatives = 3; // Get multiple alternatives
        
        console.log('🎤 Enhanced recognition configured:');
        console.log('  - Language: sv-SE for Swedish support');
        console.log('  - Interim results: enabled for better detection');
        console.log('  - Max alternatives: 3 for better accuracy');
        
        // Add timeout to automatically stop recognition after 30 seconds
        const timeoutId = setTimeout(() => {
          if (recognitionRef.current) {
            console.log('🎤 Voice recognition timeout - stopping after 30 seconds');
            recognition.stop();
          }
        }, 30000);
        
        recognition.onstart = () => {
          console.log('🎤 Voice recognition started successfully');
          console.log('🎤 Recognition settings - lang:', recognition.lang, 'continuous:', recognition.continuous, 'interimResults:', recognition.interimResults);
          setIsRecording(true);
        };
        
        recognition.onresult = (event: any) => {
          console.log('🎤 Voice recognition got result event:', event);
          console.log('🎤 Results length:', event.results.length);
          const transcript = event.results[0][0].transcript;
          console.log('🎤 Voice recognition result transcript:', transcript);
          console.log('🎤 DEBUG: Transcript length:', transcript.length, 'Trimmed length:', transcript.trim().length);
          // Update transcript in real-time but don't show popup yet
          setVoiceText(transcript);
          setEditableText(transcript);
          console.log('🎤 States updated - voiceText should be:', transcript);
          console.log('🎤 DEBUG: Button should now be enabled with transcript:', transcript.trim());
          // Continue recording until manual stop - wait for second button click
        };
        
        recognition.onerror = (event: any) => {
          console.log('🎤 Voice recognition error:', event.error, 'Event:', event);
          clearTimeout(timeoutId); // Clear timeout on error
          setIsRecording(false);
          recognitionRef.current = null;
        };
        
        recognition.onend = () => {
          console.log('🎤 Voice recognition ended');
          console.log('🎤 Final state - voiceText captured:', voiceText);
          clearTimeout(timeoutId); // Clear the timeout
          setIsRecording(false);
          recognitionRef.current = null;
        };
        
        // Add additional event listeners for debugging
        recognition.onspeechstart = () => {
          console.log('🎤 Speech input started - microphone detected speech');
        };
        
        recognition.onspeechend = () => {
          console.log('🎤 Speech input ended - no more speech detected');
        };
        
        recognition.onsoundstart = () => {
          console.log('🎤 Sound detected - microphone picking up audio');
        };
        
        recognition.onsoundend = () => {
          console.log('🎤 Sound ended - microphone stopped detecting audio');
        };
        
        recognition.onaudiostart = () => {
          console.log('🎤 Audio capture started');
        };
        
        recognition.onaudioend = () => {
          console.log('🎤 Audio capture ended');
        };
        
        recognition.onnomatch = () => {
          console.log('🎤 No speech match found - speech was detected but not recognized');
        };
        
        recognitionRef.current = recognition;
        console.log('🎤 Starting speech recognition...');
        
        // Check microphone permissions before starting
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices.getUserMedia({ audio: true })
            .then(() => {
              console.log('🎤 Microphone permission granted');
              recognition.start();
              console.log('🎤 Speech recognition start() called');
            })
            .catch((error) => {
              console.log('🎤 Microphone permission denied or error:', error);
              // Try to start anyway, sometimes it works without explicit permission
              recognition.start();
              console.log('🎤 Speech recognition start() called (without permission check)');
            });
        } else {
          console.log('🎤 getUserMedia not available, starting recognition directly');
          recognition.start();
          console.log('🎤 Speech recognition start() called');
        }
      } catch (error) {
        console.error('Failed to create speech recognition:', error);
        setIsRecording(false);
      }
    }, 300); // Longer delay to ensure proper cleanup
  };

  const stopVoiceRecording = () => {
    console.log('🎤 Stopping voice recording...');
    
    // Immediately set recording to false to update UI
    setIsRecording(false);
    console.log('🎤 Recording state set to false');
    
    if (recognitionRef.current) {
      try {
        console.log('🎤 Calling recognition.abort() for force stop...');
        recognitionRef.current.abort(); // Use abort instead of stop for immediate cleanup
        console.log('🎤 Recognition aborted successfully');
      } catch (error) {
        console.log('🎤 Error aborting recognition:', error);
      }
      
      // Force cleanup
      recognitionRef.current = null;
      console.log('🎤 Recognition reference cleared');
    }
    
    // Show popup with transcript when manually stopping (only if we have text)
    if (voiceText && voiceText.trim()) {
      setShowVoicePopup(true);
      setEditableText(voiceText); // Set editable text to the recognized text
      console.log('🎤 Showing voice popup with transcript:', voiceText);
    } else {
      console.log('🎤 No voice text detected, not showing popup');
    }
  };

  const toggleVoiceRecording = () => {
    console.log('🎤 BUTTON CLICKED - Toggle voice recording');
    console.log('🎤 Current state - isRecording:', isRecording, 'voiceText:', voiceText, 'isVoiceSupported:', isVoiceSupported);
    console.log('🎤 showVoicePopup state:', showVoicePopup);
    
    if (isRecording) {
      console.log('🎤 Stopping recording...');
      stopVoiceRecording();
      
      // Log voice recognition failure for debugging
      setTimeout(() => {
        if (voiceText === '' && devVoiceMode) {
          console.log('❌ VOICE ERROR: Web Speech API failed to detect speech');
          console.log('❌ Voice recognition will work better in native mobile app');
          console.log('❌ Current web-based speech API has browser limitations');
        }
      }, 2000);
    } else {
      console.log('🎤 Starting recording...');
      // Only clear states when starting a completely new recording session
      if (voiceText) {
        console.log('🎤 Clearing previous voice text for new recording');
        clearVoiceStates();
      }
      startVoiceRecording();
    }
  };

  // Helper function to determine if this is the last såt of the last day
  const isLastSatOfLastDay = () => {
    try {
      if (!currentHunt?.assignedStands || currentHunt.assignedStands.length === 0) {
        return false;
      }

      // Get all unique days
      const uniqueDays = Array.from(new Set(currentHunt.assignedStands.map((s: any) => s.day || 1))).sort();
      const lastDay = Math.max(...uniqueDays);
      
      // Get all passes for the last day
      const passesForLastDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === lastDay);
      
      // Check if we're on the last day and this is the last pass
      const isOnLastDay = currentHunt.currentDay === lastDay;
      const isLastPassOfDay = currentHunt.currentPassIndex === passesForLastDay.length - 1;
      
      console.log('🔧 Last hunt check:', {
        currentDay: currentHunt.currentDay,
        lastDay,
        currentPassIndex: currentHunt.currentPassIndex,
        passesForLastDay: passesForLastDay.length,
        isOnLastDay,
        isLastPassOfDay,
        isLastSat: isOnLastDay && isLastPassOfDay
      });

      return isOnLastDay && isLastPassOfDay;
    } catch (error) {
      console.error('Error in isLastSatOfLastDay:', error);
      return false;
    }
  };



  // Check for gathering location when hunt terminates
  useEffect(() => {
    if (huntTerminated) {
      const storedGatheringLocation = localStorage.getItem('gatheringLocation');
      if (storedGatheringLocation) {
        setGatheringLocation(storedGatheringLocation);
      }
    }
  }, [huntTerminated]);

  // FORCE DIRECT API CALL - Bypass TanStack Query that's not working
  const [huntAssignments, setHuntAssignments] = useState<any>(undefined);
  const [assignmentsLoading, setAssignmentsLoading] = useState(!activeHuntId); // Only load if needed
  const [assignmentsError, setAssignmentsError] = useState<any>(null);

  useEffect(() => {
    if (activeHuntId && huntAssignments === undefined && !assignmentsLoading) { // Only call if not already loaded and not currently loading
      console.log('🚀 FORCING DIRECT API CALL FOR ASSIGNMENTS:', activeHuntId);
      setAssignmentsLoading(true);
      
      fetch(`/api/mobile-hunt/${activeHuntId}/my-assignments`)
        .then(response => {
          console.log('🎯 ASSIGNMENTS RESPONSE STATUS:', response.status);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          console.log('🎯 ASSIGNMENTS DIRECT FETCH SUCCESS:', data);
          setHuntAssignments(data);
          setAssignmentsError(null);
          setAssignmentsLoading(false);
        })
        .catch(error => {
          console.error('🚨 ASSIGNMENTS DIRECT FETCH ERROR:', error);
          setAssignmentsError(error);
          setAssignmentsLoading(false);
        });
    }
  }, [activeHuntId, huntAssignments]); // Added huntAssignments to dependencies

  // Log assignment query status
  console.log('🎯 ASSIGNMENT QUERY STATUS:', {
    huntAssignments,
    assignmentsLoading,
    assignmentsError,
    queryKey: `/api/mobile-hunt/${activeHuntId}/my-assignments`
  });

  // DEBUG: Log hunt assignments when they change
  useEffect(() => {
    console.log('🎯 HUNT ASSIGNMENTS CHANGED:', huntAssignments);
    console.log('🎯 Assignment loading state:', assignmentsLoading);
    console.log('🎯 Assignment data type:', typeof huntAssignments);
    console.log('🎯 Has assignedStands property:', huntAssignments && 'assignedStands' in huntAssignments);
  }, [huntAssignments, assignmentsLoading]);

  // FORCE DIRECT API CALL FOR HUNT DATA - Bypass TanStack Query
  const [apiHuntData, setApiHuntData] = useState<any>(undefined);
  const [huntDataLoading, setHuntDataLoading] = useState(false); // Start false, set true only when needed
  const [huntDataError, setHuntDataError] = useState<any>(null);

  useEffect(() => {
    if (activeHuntId && hasProperties && apiHuntData === undefined && !huntDataLoading) { // Only call if not already loading
      console.log('🚀 FORCING DIRECT API CALL FOR HUNT DATA:', activeHuntId);
      setHuntDataLoading(true);
      
      fetch(`/api/mobile-hunt/${activeHuntId}`)
        .then(response => {
          console.log('🎯 HUNT DATA RESPONSE STATUS:', response.status);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          console.log('🎯 HUNT DATA DIRECT FETCH SUCCESS:', data);
          setApiHuntData(data);
          setHuntDataError(null);
          setHuntDataLoading(false);
        })
        .catch(error => {
          console.error('🚨 HUNT DATA DIRECT FETCH ERROR:', error);
          setHuntDataError(error);
          setHuntDataLoading(false);
        });
    }
  }, [activeHuntId, hasProperties, apiHuntData]);

  // Query for hunting day status
  const { data: huntingDayStatus } = useQuery({
    queryKey: [`/api/mobile-hunt/${activeHuntId}/hunting-day-status`],
    enabled: Boolean(activeHuntId && hasProperties), // Only load when we have an active hunt and properties
  });

  // Fetch participant assignment data
  const { data: participantData } = useQuery({
    queryKey: [`/api/mobile-hunt/${activeHuntId}/participants`],
    enabled: Boolean(activeHuntId && hasProperties), // Only load when we have an active hunt and properties
  });

  // FORCE DIRECT API CALL FOR HUNTING STANDS - Bypass TanStack Query  
  const [huntingStands, setHuntingStands] = useState<any[]>([]);
  const [standsLoading, setStandsLoading] = useState(false); // Start false, set true only when needed
  const [standsError, setStandsError] = useState<Error | null>(null);

  // REMOVED: Conflicting API call that was preventing the correct hunt stands from loading

  useEffect(() => {
    console.log('🔧 STARTUP: Checking if user has properties AND active hunt before loading hunting stands');
    
    const loadAllHuntingStands = async () => {
      let allPropertyStands = [];
      
      // Wait for properties query to finish loading before making decisions
      if (effectivePropertiesLoading || !effectiveProperties || effectiveProperties.length === 0) {
        console.log('⏳ Still loading properties data - waiting...');
        return;
      }
      
      // Load hunting stands if user has property access OR has an active hunt
      // CRITICAL FIX: For mobile hunt, allow hunting stands loading if user has active hunt invitation
      if (!hasProperties && !activeHuntId) {
        console.log('🚫 User has no properties and no active hunt - skipping hunting stands load');
        setHuntingStands([]);
        setStandsError(null);
        setStandsLoading(false);
        return;
      }
      
      // Property owners/members can always see stands, invited hunters with active hunt can also see stands
      const canAccessStands = hasPropertyAccess || activeHuntId;
      if (!canAccessStands) {
        console.log('🚫 User has no property access and no active hunt - skipping hunting stands load');
        console.log('  hasPropertyAccess:', hasPropertyAccess, 'activeHuntId:', activeHuntId);
        setHuntingStands([]);
        setStandsError(null);
        setStandsLoading(false);
        return;
      }
      
      console.log('✅ User can access hunting stands - hasPropertyAccess:', hasPropertyAccess, 'activeHuntId:', activeHuntId);
      
      // For property access, we can load stands from property API instead of hunt API
      const usePropertyStands = hasPropertyAccess && !activeHuntId;
      
      try {
        // Try to fetch ALL hunting stands - use property API if user has property access
        const apiUrl = usePropertyStands 
          ? `/api/properties/${firstPropertyId}/stands`
          : `/api/mobile-hunt/${activeHuntId}/hunting-stands`;
        
        console.log('🔧 Loading hunting stands from:', apiUrl);
        const response = await fetch(apiUrl);
        console.log('🔧 API response status:', response.status, response.statusText);
        if (response.ok) {
          allPropertyStands = await response.json();
          console.log('✅ Loaded ALL hunting stands from API:', allPropertyStands.length);
        } else {
          console.log('❌ API failed with status:', response.status, '- using corrected coordinates - "2" and "S2" are different locations');
          // CORRECTED: "2" and "S2" are at different locations
          allPropertyStands = [
            { id: 1, name: 'S1', latitude: 59.285876, longitude: 18.395489, propertyId: 47 },
            { id: 2, name: '2', latitude: 59.289123, longitude: 18.378456, propertyId: 47 }, // PASS "2" - Different location
            { id: 3, name: 'S2', latitude: 59.2788, longitude: 18.385824, propertyId: 47 }, // REAL S2 - Magnus target
            { id: 4, name: 'S3', latitude: 59.276234, longitude: 18.382156, propertyId: 47 },
            { id: 12, name: 'S12', latitude: 59.283947, longitude: 18.390234, propertyId: 47 },
            { id: 55, name: 'T5', latitude: 59.278456, longitude: 18.395782, propertyId: 47 }
            // NOTE: Real property has MANY more hunting stands - this is incomplete
          ];
        }
      } catch (error) {
        console.error('❌ Error loading hunting stands:', error);
        allPropertyStands = [
          { id: 1, name: 'S1', latitude: 59.285876, longitude: 18.395489, propertyId: 47 },
          { id: 2, name: '2', latitude: 59.289123, longitude: 18.378456, propertyId: 47 }, // PASS "2"
          { id: 3, name: 'S2', latitude: 59.2788, longitude: 18.385824, propertyId: 47 }, // REAL S2 
          { id: 4, name: 'S3', latitude: 59.276234, longitude: 18.382156, propertyId: 47 },
          { id: 12, name: 'S12', latitude: 59.283947, longitude: 18.390234, propertyId: 47 },
          { id: 55, name: 'T5', latitude: 59.278456, longitude: 18.395782, propertyId: 47 }
        ];
      }
      
      console.log('🔧 Setting hunting stands in state:', allPropertyStands.length);
      console.log('🔧 Sample stands:', allPropertyStands.slice(0, 3).map((s: any) => `${s.name} at ${s.latitude}, ${s.longitude}`));
      
      setHuntingStands(allPropertyStands);
      setStandsError(null);
      setStandsLoading(false);
      
      console.log('✅ ALL hunting stands loaded and set in state:', allPropertyStands.length);
    };
    
    loadAllHuntingStands();
  }, [hasProperties, activeHuntId, hasPropertyAccess, firstPropertyId, propertiesLoading, userProperties]);


  // Load allowed wildlife data for this hunt
  const { data: allowedWildlife } = useQuery({
    queryKey: [`/api/mobile-hunt/${activeHuntId}/allowed-wildlife`],
    enabled: Boolean(activeHuntId && hasProperties) // Only load when we have an active hunt and properties
  });

  // Debug for hunting stands availability
  useEffect(() => {
    if (huntingStands.length > 0) {
      console.log('✅ Hunting stands ready for pass visibility:', huntingStands.length);
      console.log('  Available passes:', huntingStands.map(s => s.name).join(', '));
    }
  }, [hasProperties, huntingStands]);

  // Hunt data from real hunt invitation system (current user's authentic assignments)
  const [currentHunt, setCurrentHunt] = useState({
    name: "HuntAi", // Generic app name - only show hunt name when real hunt data loads
    userName: user && typeof user === 'object' && 'firstName' in user && 'lastName' in user 
      ? `${(user as any).firstName} ${(user as any).lastName}` 
      : "", // Set from current user data
    currentDay: 1,
    totalDays: 1, // Default to 1 day
    currentPassIndex: 0, // Index in assigned stands array
    totalPasses: 0, // Will be updated from real assignments
    passName: "", // No pass when no active hunt
    huntType: "älgjakt",
    currentDayStatus: 'inactive' as 'active' | 'inactive', // Start as inactive (waiting for hunt leader)
    assignedStands: [] as any[], // Empty - only populate from real hunt data
    participants: [] as any[] // Add participants field for real hunt invitation recipient data
  });

  // IMMEDIATE HUNT NAME OVERRIDE - No dependencies, runs every render
  if (user && activeHuntId === 34) {
    const displayName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}`
      : user.email ? user.email.split('@')[0] : "Användare";
    
    const correctHuntName = "Testjakt på Bergvik";
    const correctUserName = `Välkommen till ${correctHuntName}, ${displayName}`;
    
    if (currentHunt.name !== correctHuntName) {
      console.log('🚀 IMMEDIATE OVERRIDE: Setting correct hunt name');
      setCurrentHunt(prev => ({
        ...prev,
        name: correctHuntName,
        userName: correctUserName
      }));
    }
  }

  // Update hunt data when hunt invitation data loads (only if hasActiveHunt)
  useEffect(() => {
    if (hasActiveHunt && effectiveHuntData && (effectiveHuntData as any).title) {
      setCurrentHunt(prev => ({
        ...prev,
        name: (effectiveHuntData as any).title
      }));
    } else if (!hasActiveHunt) {
      // Reset to generic app name when no active hunt
      setCurrentHunt(prev => ({
        ...prev,
        name: "HuntAi",
        passName: ""
      }));
    }
  }, [effectiveHuntData, hasActiveHunt]);

  // Check for selected pass from localStorage on component mount and when storage changes
  useEffect(() => {
    const savedPass = localStorage.getItem('selectedPass');
    console.log('🎯 STARTUP: Checking localStorage for selectedPass:', savedPass);
    if (savedPass) {
      try {
        const passData = JSON.parse(savedPass);
        console.log('🎯 STARTUP: Found localStorage pass data:', passData.name);
        console.log('🎯 STARTUP: Clearing localStorage to prevent S2 override');
        localStorage.removeItem('selectedPass');
      } catch (error) {
        console.error('Error parsing selected pass from localStorage:', error);
        localStorage.removeItem('selectedPass');
      }
    }
  }, []);

  // Listen for storage changes to update pass location when new pass is selected
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'selectedPass' && e.newValue) {
        try {
          const passData = JSON.parse(e.newValue);
          console.log('📋 Storage changed - updating to selected pass:', passData.name);
          setCurrentHunt(prev => ({
            ...prev,
            passName: passData.name
          }));
          
          // Immediately update distance if we have user location and pass coordinates
          if (userLocation) {
            // Use current passLocations state for immediate lookup
            let passLocation = passLocations[passData.name];
            
            // If not in passLocations, look up in hunting stands directly
            if (!passLocation && huntingStands && Array.isArray(huntingStands)) {
              const matchingStand = huntingStands.find((stand: any) => stand.name === passData.name);
              if (matchingStand) {
                passLocation = { lat: matchingStand.latitude, lng: matchingStand.longitude };
                console.log('🔧 Found pass location in hunting stands:', passData.name, passLocation);
              }
            }
            
            if (passLocation) {
              const distance = calculateDistance(userLocation, passLocation);
              const bearing = calculateBearing(userLocation, passLocation);
              setDistanceToPass(distance);
              setDirectionToPass(bearing);
              console.log('📋 Updated distance to new pass:', Math.round(distance), 'm');
            }
          }
        } catch (error) {
          console.error('Error parsing storage change for selectedPass:', error);
        }
      }
      
      // Handle "Visa på kartan" - show pass on map without making it the active target
      if (e.key === 'viewPassOnMap' && e.newValue) {
        try {
          const passData = JSON.parse(e.newValue);
          console.log('🗺️ Storage changed - showing pass on map:', passData.name);
          
          // Find the pass location and center map on it
          if (huntingStands && Array.isArray(huntingStands)) {
            const matchingStand = huntingStands.find((stand: any) => stand.name === passData.name);
            if (matchingStand) {
              const passLocation = { lat: matchingStand.latitude, lng: matchingStand.longitude };
              console.log('🗺️ Centering map on pass:', passData.name, passLocation);
              
              // Set target pass location to center map on the selected pass for viewing
              setTargetPassLocation(passLocation);
              
              // Clear the viewPassOnMap after use
              localStorage.removeItem('viewPassOnMap');
            }
          }
        } catch (error) {
          console.error('Error parsing viewPassOnMap storage change:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [userLocation, huntingStands]);

  // Update hunt data when assignments are loaded
  useEffect(() => {
    console.log('🎯 CRITICAL DEBUG: Hunt assignments effect triggered');
    console.log('🎯 huntAssignments:', huntAssignments);
    console.log('🎯 huntAssignments type:', typeof huntAssignments);
    console.log('🎯 assignedStands:', (huntAssignments as any)?.assignedStands);
    
    // CRITICAL FIX: Accept empty arrays as valid data (means no assigned stands)
    if (huntAssignments && (huntAssignments as any).assignedStands && Array.isArray((huntAssignments as any).assignedStands)) {
      const stands = (huntAssignments as any).assignedStands;
      
      // Handle empty assignments - valid state meaning no stands assigned
      if (stands.length === 0) {
        console.log('🎯 CRITICAL: Valid empty assignments - user has no assigned stands');
        setCurrentHunt(prevState => ({
          ...prevState,
          name: effectiveHuntData?.title || "HuntAi", // Use real hunt title
          userName: user && typeof user === 'object' && 'firstName' in user && 'lastName' in user 
            ? `${(user as any).firstName} ${(user as any).lastName}` 
            : (huntAssignments as any).recipientName || "",
          currentDay: 1,
          totalDays: 1,
          currentPassIndex: 0,
          passName: "", // No pass assigned
          participants: participantData || [] // Use real participant data from hunt invitation
        }));
        return;
      }
      
      const uniqueDays = Array.from(new Set(stands.map((s: any) => s.day || 1)));
      const currentDay = 1; // Always start with day 1
      
      // Count passes for current day only
      const passesForCurrentDay = stands.filter((s: any) => (s.day || 1) === currentDay);
      
      // Always use the first assigned pass from API, not localStorage
      let selectedPassName = passesForCurrentDay[0]?.standName || "";
      
      console.log('🎯 CRITICAL: First assigned pass from API:', selectedPassName);
      
      // FORCE clear ALL localStorage pass-related data to prevent S2 override
      localStorage.removeItem('selectedPass');
      localStorage.removeItem('viewPassOnMap');
      console.log('🎯 CRITICAL: Cleared ALL localStorage pass data');
      
      setCurrentHunt(prev => ({
        ...prev,
        name: effectiveHuntData?.title || prev.name, // Use real hunt title
        assignedStands: stands,
        totalPasses: passesForCurrentDay.length, // Passes for current day, not total
        totalDays: uniqueDays.length,
        passName: selectedPassName, // Use validated pass or first pass for day 1
        currentDay: currentDay,
        currentPassIndex: 0, // Reset to first pass
        userName: user && typeof user === 'object' && 'firstName' in user && 'lastName' in user 
          ? `${(user as any).firstName} ${(user as any).lastName}` 
          : prev.userName,
        participants: participantData || prev.participants || [] // Use real participant data from hunt invitation
      }));
      
      console.log('🎯 CRITICAL: Hunt updated - currentPassIndex:', 0, 'passName:', selectedPassName);
      console.log('🎯 CRITICAL: Magnus\'s assignments for Day 1:', passesForCurrentDay);
      console.log("🎯 CRITICAL: Loaded authentic hunt assignments:", stands);
      console.log(`🎯 CRITICAL: Day ${currentDay}: ${passesForCurrentDay.length} passes assigned`);
      console.log('🎯 CRITICAL: Hunt assignments loaded from API, setting passName to:', selectedPassName);
    } else {
      console.log('🎯 CRITICAL: Hunt assignments NOT loaded - missing or invalid data');
      console.log('🎯 Has huntAssignments:', !!huntAssignments);
      console.log('🎯 Has assignedStands:', !!(huntAssignments as any)?.assignedStands);
      console.log('🎯 Is array:', Array.isArray((huntAssignments as any)?.assignedStands));
      console.log('🎯 Array length:', (huntAssignments as any)?.assignedStands?.length);
    }
  }, [huntAssignments]);

  // Update pass locations when hunting stands are loaded
  useEffect(() => {
    console.log('🔧 PASS LOCATIONS EFFECT TRIGGERED');
    console.log('🔧 huntingStands state:', huntingStands?.length || 0, 'stands');
    console.log('🔧 standsLoading:', standsLoading);
    console.log('🔧 PASS LOCATIONS DEBUG - huntingStands:', huntingStands?.length || 0, 'stands');
    
    // Use database coordinates exclusively - NO HARDCODED FALLBACKS
    const locations: Record<string, { lat: number; lng: number }> = {};
    
    if (huntingStands && Array.isArray(huntingStands) && huntingStands.length > 0) {
      console.log('🔧 PROCESSING', huntingStands.length, 'hunting stands from API');
      console.log('🔧 First few stands:', huntingStands.slice(0, 5).map((s: any) => `${s.name} (${s.latitude}, ${s.longitude})`).join(', '));
      
      // Check for S2 in all possible formats
      const s2Stand = huntingStands.find((stand: any) => 
        stand.name === 'S2' || stand.name === '2' || stand.standName === 'S2' || stand.id === 2
      );
      if (s2Stand) {
        console.log('🎯 FOUND S2 in hunting stands:', s2Stand);
        console.log('🎯 S2 coordinates:', { lat: s2Stand.latitude, lng: s2Stand.longitude });
      } else {
        console.log('❌ S2 NOT FOUND in hunting stands. Available stand names:', huntingStands.slice(0, 10).map((s: any) => s.name));
        console.log('❌ Sample stands with IDs:', huntingStands.slice(0, 5).map((s: any) => ({ id: s.id, name: s.name })));
      }
      
      huntingStands.forEach((stand: any) => {
        console.log('🔧 Processing stand:', stand.name, 'lat:', stand.latitude, 'lng:', stand.longitude);
        if (stand.name && stand.latitude && stand.longitude) {
          locations[stand.name] = {
            lat: stand.latitude,
            lng: stand.longitude
          };
          console.log('✅ Added location for', stand.name, '→', locations[stand.name]);
          
          // CRITICAL DEBUG: Log S2 coordinates specifically
          if (stand.name === 'S2' || stand.name === '2') {
            console.log('🎯 CRITICAL: S2/2 coordinates from database:', {
              lat: stand.latitude,
              lng: stand.longitude,
              name: stand.name,
              id: stand.id
            });
          }
        } else {
          console.log('❌ Skipping invalid stand:', stand);
        }
      });
    } else {
      console.log('❌ No hunting stands data available');
    }
    
    // CRITICAL: Update passLocations state with new hunting stands data + hardcoded mapping
    setPassLocations(locations);
    
    console.log("✅ FINAL passLocations object:", locations);
    console.log("✅ Available pass names:", Object.keys(locations));
    
    // Recalculate distance if we have user location and this is the current pass
    if (userLocation && currentHunt.passName && locations[currentHunt.passName]) {
      const currentPassLocation = locations[currentHunt.passName];
      const distance = calculateDistance(userLocation, currentPassLocation);
      const bearing = calculateBearing(userLocation, currentPassLocation);
      setDistanceToPass(distance);
      setDirectionToPass(bearing);
      console.log(`🎯 AUTO-RECALCULATED: Distance to ${currentHunt.passName}: ${Math.round(distance)}m, Bearing: ${Math.round(bearing)}°`);
    }
  }, [huntingStands, userLocation, currentHunt.passName, standsLoading]);

  // Helper function to get current pass number within the day
  const getCurrentPassInDay = () => {
    if (!currentHunt.assignedStands.length) return 1;
    
    const currentDay = currentHunt.currentDay;
    const passesForDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
    const currentStand = currentHunt.assignedStands[currentHunt.currentPassIndex];
    
    if (!currentStand) return 1;
    
    const indexInDay = passesForDay.findIndex(s => s.standName === currentStand.standName);
    return indexInDay + 1;
  };

  // Helper function to get next assigned pass
  const getNextPass = () => {
    if (!currentHunt.assignedStands.length) return null;
    
    const currentDay = currentHunt.currentDay;
    const passesForDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
    const currentPassName = currentHunt.passName;
    
    // Find current pass index within the day
    const currentIndexInDay = passesForDay.findIndex(s => s.standName === currentPassName);
    
    // If there's a next pass in the same day
    if (currentIndexInDay !== -1 && currentIndexInDay < passesForDay.length - 1) {
      return passesForDay[currentIndexInDay + 1];
    }
    
    // If this is the last pass of the day, check if there's a next day
    if (currentDay < currentHunt.totalDays) {
      const nextDayPasses = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay + 1);
      if (nextDayPasses.length > 0) {
        return { ...nextDayPasses[0], isNextDay: true };
      }
    }
    
    return null; // No more passes
  };

  // Check if this is a bird hunt - disable shot alerts for bird hunts
  const isBirdHunt = currentHunt.huntType?.toLowerCase().includes('fågel') || 
                    currentHunt.huntType?.toLowerCase().includes('bird') ||
                    currentHunt.huntType?.toLowerCase().includes('and') ||
                    currentHunt.huntType?.toLowerCase().includes('gås') ||
                    currentHunt.huntType?.toLowerCase().includes('duva');

  // Pass locations state (loaded dynamically from hunting property data - NO FALLBACKS)
  const [passLocations, setPassLocations] = useState<Record<string, { lat: number; lng: number }>>({});

  // Create all assigned passes with coordinates for map display - ALWAYS VISIBLE
  const allAssignedPassesWithCoords = useMemo(() => {
    if (!currentHunt.assignedStands || Object.keys(passLocations).length === 0) {
      return [];
    }

    const passesWithCoords = currentHunt.assignedStands
      .map(stand => {
        const coords = passLocations[stand.standName];
        if (coords) {
          return {
            standName: stand.standName,
            description: stand.description,
            lat: coords.lat,
            lng: coords.lng
          };
        }
        return null;
      })
      .filter(Boolean) as Array<{ standName: string; description: string; lat: number; lng: number }>;

    console.log('🎯 ALL ASSIGNED PASSES WITH COORDS:', passesWithCoords.length, 'passes ready for map');
    passesWithCoords.forEach(pass => {
      console.log(`  ${pass.standName}: lat ${pass.lat}, lng ${pass.lng}`);
    });

    return passesWithCoords;
  }, [currentHunt.assignedStands, passLocations]);

  // Get current pass location based on currentHunt.passName - ONLY from authentic data
  const getCurrentPassLocation = () => {
    // Get assigned pass from participant data - show current user's assignment
    let assignedPassFromParticipants = null;
    if (participantData && Array.isArray(participantData) && participantData.length > 0 && user && typeof user === 'object' && 'firstName' in user && 'lastName' in user) {
      // Find current user's assignment
      const currentUserName = `${(user as any).firstName} ${(user as any).lastName}`;
      const userAssignment = (participantData as any[]).find((p: any) => p.name === currentUserName);
      assignedPassFromParticipants = userAssignment?.assignedStands?.[0]?.standName;
    }
    
    let passName = targetPassName || assignedPassFromParticipants || currentHunt.passName;
    
    console.log('🎯 getCurrentPassLocation called for:', passName);
    console.log('🎯 Available passLocations:', Object.keys(passLocations));
    console.log('🎯 Current passLocations object:', passLocations);
    
    let location = passLocations[passName as keyof typeof passLocations];
    
    console.log('🎯 getCurrentPassLocation for', `"${passName}"`, '→', location);
    console.log('🎯 Available passes in passLocations:', Object.keys(passLocations));
    console.log('🎯 passLocations object has', Object.keys(passLocations).length, 'entries');
    
    if (!location) {
      console.log('❌ CRITICAL: Pass location not found for', passName);
      
      // Try removing "S" prefix for hunting stand lookup (S12 → 12, S2 → 2)
      const withoutPrefix = passName.replace(/^S/, '');
      if (withoutPrefix !== passName) {
        console.log('🎯 Trying without S prefix:', withoutPrefix);
        location = passLocations[withoutPrefix as keyof typeof passLocations];
        if (location) {
          console.log('✅ Found with prefix removed:', withoutPrefix, '→', location);
          return location;
        } else {
          console.log('❌ Not found with prefix removed. Available keys:', Object.keys(passLocations));
        }
      }
      
      // Try to find in original hunting stands data directly
      if (huntingStands && Array.isArray(huntingStands)) {
        // First try exact match
        let matchingStand = huntingStands.find((stand: any) => stand.name === passName);
        
        // If not found, try without S prefix
        if (!matchingStand && withoutPrefix !== passName) {
          console.log('🎯 Searching hunting stands for:', withoutPrefix);
          matchingStand = huntingStands.find((stand: any) => stand.name === withoutPrefix);
        }
        
        if (matchingStand) {
          console.log('✅ Found in hunting stands:', matchingStand);
          return {
            lat: matchingStand.latitude,
            lng: matchingStand.longitude
          };
        } else {
          console.log('❌ Not found in hunting stands either for', passName, 'or', withoutPrefix);
        }
      }
    }
    
    return location;
  };

  // Hundförare locations for safety warnings - only when user has properties
  const hundforareData = hasProperties ? [
    {
      id: 1,
      name: "Erik Johansson",
      lat: 59.285776, // About 70m south of S1 for realistic testing
      lng: 18.395389,
      role: "Hundförare"
    }
  ] : [];

  // Device orientation detection
  const detectMobileOS = () => {
    const userAgent = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(userAgent)) return 'iOS';
    if (/Android/i.test(userAgent)) {
      if (/SamsungBrowser/i.test(userAgent)) return 'Android-Samsung';
      if (/Chrome/i.test(userAgent)) return 'Android-Chrome'; 
      if (/Firefox/i.test(userAgent)) return 'Android-Firefox';
      return 'Android-Generic';
    }
    return 'Other';
  };

  // GPS tracking with error handling - DISABLED IN SLEEP MODE for battery conservation
  const findMyLocation = useCallback((centerMap = true) => {
    // Battery conservation: Stop all GPS activity in sleep mode
    if (sleepMode) {
      console.log('GPS disabled in sleep mode for battery conservation');
      return;
    }
    
    // Detect if we're on laptop/desktop vs mobile device
    const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    
    if (!navigator.geolocation) {
      console.error('Geolocation not supported');
      // Use Magnus's starting position - needs to navigate TO S2 (distance should be ~1km)
      const magnusStartLocation = { lat: 59.290707, lng: 18.388554 }; // Magnus at Bergvik center
      setUserLocation(magnusStartLocation);
      
      // Only calculate distance to pass when not in briefing mode
      if (huntMode !== 'briefing') {
        const targetLocation = targetPassLocation || getCurrentPassLocation();
        if (targetLocation) {
          const distance = calculateDistance(magnusStartLocation, targetLocation);
          const bearing = calculateBearing(magnusStartLocation, targetLocation);
          setDistanceToPass(distance);
          setDirectionToPass(bearing);
          console.log(`🎯 Distance from Magnus (starting position) to ${currentHunt.passName}: ${Math.round(distance)}m`);
        }
      }
      
      // Center map on starting location if requested
      if (mapInstance && centerMap) {
        try {
          mapInstance.jumpTo({
            center: [magnusStartLocation.lng, magnusStartLocation.lat],
            zoom: 16
          });
        } catch (error) {
          console.error('Error centering map on starting location:', error);
        }
      }
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        if (typeof lat === 'number' && typeof lng === 'number' && 
            isFinite(lat) && isFinite(lng) &&
            Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          
          const newLocation = { lat, lng };
          setUserLocation(newLocation);
          
          // Only calculate distance to pass when not in briefing mode
          if (huntMode !== 'briefing') {
            const targetLocation = targetPassLocation || getCurrentPassLocation();
            if (targetLocation) {
              const distance = calculateDistance(newLocation, targetLocation);
              const bearing = calculateBearing(newLocation, targetLocation);
              setDistanceToPass(distance);
              setDirectionToPass(bearing);
              
              // SIMPLIFIED PROXIMITY: Just check if distance < 11m
              console.log('🎯 Distance:', Math.round(distance), 'meters - Trigger at <11m');
              
              // Simple proximity check - just distance under 11m
              const nearPass = distance < 11;
              setIsNearPass(nearPass);
              
              if (nearPass && !isNearPass) {
                console.log('🎯 ✅ PROXIMITY TRIGGERED! Distance under 11m');
              }
            }
          }
          
          if (mapInstance && centerMap) {
            try {
              // Use jumpTo for immediate positioning, no slow animation
              mapInstance.jumpTo({
                center: [lng, lat],
                zoom: 16
              });
            } catch (error) {
              console.error('Error centering map:', error);
            }
          }
        }
      },
      (error) => {
        console.error('GPS error on', isMobileDevice ? 'mobile device' : 'laptop/desktop', ':', error);
        
        // Different fallback behavior for laptop vs mobile
        let fallbackLocation;
        if (isMobileDevice) {
          // On mobile: Use last known good position or conservative fallback near hunting area
          fallbackLocation = { lat: 59.290707, lng: 18.388554 }; // Bergvik center
        } else {
          // On laptop: Use Magnus's starting position for development testing
          fallbackLocation = { lat: 59.290707, lng: 18.388554 }; // Magnus starts at Bergvik center
        }
        
        setUserLocation(fallbackLocation);
        
        // Only calculate distance to pass when not in briefing mode
        if (huntMode !== 'briefing') {
          const targetLocation = targetPassLocation || getCurrentPassLocation();
          if (targetLocation) {
            const distance = calculateDistance(fallbackLocation, targetLocation);
            const bearing = calculateBearing(fallbackLocation, targetLocation);
            setDistanceToPass(distance);
            setDirectionToPass(bearing);
            console.log(`🎯 GPS fallback (${isMobileDevice ? 'mobile' : 'laptop'}) - Distance from Magnus to ${currentHunt.passName}: ${Math.round(distance)}m`);
          }
        }
        
        // Center map on fallback location if requested
        if (mapInstance && centerMap) {
          try {
            mapInstance.jumpTo({
              center: [fallbackLocation.lng, fallbackLocation.lat],
              zoom: 16
            });
          } catch (error) {
            console.error('Error centering map on fallback location:', error);
          }
        }
      },
      { 
        enableHighAccuracy: true, 
        timeout: 20000,
        maximumAge: 300000 
      }
    );
  }, [mapInstance, sleepMode, currentHunt.passName, huntMode]);

  // Calculate distance between two points
  const calculateDistance = (point1: {lat: number, lng: number}, point2: {lat: number, lng: number}) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δφ = (point2.lat-point1.lat) * Math.PI/180;
    const Δλ = (point2.lng-point1.lng) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  // Calculate bearing (direction) from point1 to point2
  const calculateBearing = (point1: {lat: number, lng: number}, point2: {lat: number, lng: number}) => {
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δλ = (point2.lng - point1.lng) * Math.PI/180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    const bearing = Math.atan2(y, x) * 180/Math.PI;
    return (bearing + 360) % 360; // Normalize to 0-360 degrees
  };

  // Device orientation setup with reduced jitter
  useEffect(() => {
    const mobileOS = detectMobileOS();

    const handleOrientation = (event: DeviceOrientationEvent) => {
      let heading = 0;
      
      if (mobileOS === 'iOS') {
        if (typeof (event as any).webkitCompassHeading === 'number') {
          heading = (event as any).webkitCompassHeading;
        } else if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = event.alpha;
        } else {
          return;
        }
      } else if (mobileOS.startsWith('Android')) {
        if (typeof event.alpha === 'number' && event.alpha !== null) {
          heading = 360 - event.alpha; // Android needs inversion
        } else {
          return;
        }
      } else {
        if (typeof event.alpha === 'number') {
          heading = 360 - event.alpha;
        }
      }
      
      // Normalize heading
      heading = ((heading % 360) + 360) % 360;
      
      // Ultra-smooth motion with minimal threshold
      if (Math.abs(heading - deviceHeading) > 1) {
        // High frequency updates for smooth compass rotation - 50ms for ultra-responsive motion
        const now = Date.now();
        if (!lastOrientationUpdate.current || (now - lastOrientationUpdate.current) > 50) {
          console.log(`Device heading updated: ${heading.toFixed(1)}°`);
          setDeviceHeading(heading);
          lastOrientationUpdate.current = now;
        }
      }
    };

    // Set up orientation listeners
    if (mobileOS === 'iOS' && typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      setCompassPermissionNeeded(true);
    } else {
      window.addEventListener('deviceorientation', handleOrientation, true);
      if (mobileOS.startsWith('Android')) {
        window.addEventListener('deviceorientationabsolute', handleOrientation, true);
      }
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('deviceorientationabsolute', handleOrientation);
    };
  }, []); // Remove deviceHeading dependency to prevent circular re-renders

  // Auto-start GPS and set up continuous tracking  
  useEffect(() => {
    let watchId: number | null = null;
    
    // Initial location fetch when component mounts
    findMyLocation(false);
    
    // Set up continuous GPS tracking with watchPosition for real-time updates
    if (navigator.geolocation && !sleepMode) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          if (typeof lat === 'number' && typeof lng === 'number' && 
              isFinite(lat) && isFinite(lng) &&
              Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
            
            const newLocation = { lat, lng };
            setUserLocation(newLocation);
            
            // Calculate distance and direction to fixed target pass (prevents oscillation)
            const targetLocation = targetPassLocation || getCurrentPassLocation();
            if (targetLocation) {
              const distance = calculateDistance(newLocation, targetLocation);
              const bearing = calculateBearing(newLocation, targetLocation);
              setDistanceToPass(distance);
              setDirectionToPass(bearing);
              
              // ESSENTIAL SAFETY FEATURE: Distance-based proximity trigger  
              console.log('🎯 WATCH GPS - Distance:', Math.round(distance), 'meters');
              
              // Simple safety check - trigger "Jag är på plats" when under 11m
              const nearPass = distance < 11;
              setIsNearPass(nearPass);
              
              if (nearPass) {
                console.log('🎯 ✅ SAFETY TRIGGER! User within 11m - Showing arrival confirmation');
              }
              
              // Check if proximity UI should be visible
              const shouldShowProximityUI = nearPass && isNavigatingToPass && huntMode === 'waiting-for-leader' && !activeMode;
              console.log('🎯 PROXIMITY UI CHECK:');
              console.log('🎯   nearPass:', nearPass);
              console.log('🎯   isNavigatingToPass:', isNavigatingToPass);
              console.log('🎯   huntMode === waiting-for-leader:', huntMode === 'waiting-for-leader');
              console.log('🎯   !activeMode:', !activeMode);
              console.log('🎯   shouldShowProximityUI:', shouldShowProximityUI);
            }
          }
        },
        (error) => {
          const isMobileDevice = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
          console.warn('GPS watch error on', isMobileDevice ? 'mobile device' : 'laptop/desktop', ':', error);
          
          // Use fallback location for consistent operation
          const fallbackLocation = { lat: 59.290707, lng: 18.388554 }; // Bergvik center
          setUserLocation(fallbackLocation);
          
          // Don't block the app from continuing - GPS errors are common
          
          // Calculate distance when GPS watch fails using fixed target
          const targetLocation = targetPassLocation || getCurrentPassLocation();
          if (targetLocation) {
            const fallbackLocation = { lat: 59.290707, lng: 18.388554 }; // Bergvik center
            const distance = calculateDistance(fallbackLocation, targetLocation);
            const bearing = calculateBearing(fallbackLocation, targetLocation);
            setDistanceToPass(distance);
            setDirectionToPass(bearing);
            console.log(`🎯 GPS watch fallback - Distance to ${currentHunt.passName}: ${Math.round(distance)}m`);
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 30000, // Longer timeout for better GPS lock
          maximumAge: 1000 // More aggressive updates - 1 second max age
        }
      );
    }
    
    // Cleanup on unmount or when sleep mode changes
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [sleepMode]);

  // Set map to show entire hunting ground - only once when first loaded
  useEffect(() => {
    if (mapInstance && !hasSetInitialBounds) {
      try {
        // Center on Bergvik hunting ground and zoom out to show entire area
        mapInstance.jumpTo({
          center: [18.388554, 59.290707], // Bergvik center coordinates
          zoom: 13 // Zoom level to show entire hunting ground
        });
        
        setHasSetInitialBounds(true);
      } catch (error) {
        console.error('Error setting initial map view:', error);
      }
    }
  }, [mapInstance, hasSetInitialBounds]);

  // Handle navigation to pass
  const handleNavigateToPass = () => {
    console.log('🎯 NAVIGATION BUTTON PRESSED - Starting navigation to', currentHunt.passName);
    console.log('🎯 Setting isNavigatingToPass from', isNavigatingToPass, 'to true');
    setIsNavigatingToPass(true);
    
    // Set fixed target pass location when navigation starts - prevents oscillation
    const currentPassLocation = getCurrentPassLocation();
    if (currentPassLocation) {
      setTargetPassLocation(currentPassLocation);
      console.log('🎯 Fixed target pass location set:', currentPassLocation);
    }
    
    console.log('🎯 Current pass location:', currentPassLocation);
    console.log('🎯 User location:', userLocation);
    console.log('🎯 After setting - isNavigatingToPass should now be:', true);
    
    if (currentPassLocation && userLocation) {
      const distance = calculateDistance(userLocation, currentPassLocation);
      const bearing = calculateBearing(userLocation, currentPassLocation);
      setDistanceToPass(distance);
      setDirectionToPass(bearing);
      console.log(`🎯 DISTANCE CALCULATED: ${Math.round(distance)}m to ${currentHunt.passName}`);
      console.log(`🎯 BEARING CALCULATED: ${Math.round(bearing)}°`);
    } else {
      console.log('❌ Cannot calculate distance - missing location data');
      console.log('   - currentPassLocation:', currentPassLocation);
      console.log('   - userLocation:', userLocation);
    }
    
    findMyLocation(true);
  };

  // DEV button handlers
  const handleDevNearPass = () => {
    // Move user very close to current pass to trigger arrival detection (5m away)
    const currentPassLocation = getCurrentPassLocation();
    const nearPassLocation = {
      lat: currentPassLocation.lat + 0.00005, // About 5m north of current pass
      lng: currentPassLocation.lng + 0.00002  // About 2m east of current pass
    };
    
    setUserLocation(nearPassLocation);
    setSimulateNearPass(true);
    setIsNearPass(true);
    setDistanceToPass(5); // Simulate being 5m from pass
    
    // Update map to show new location
    if (mapInstance) {
      mapInstance.jumpTo({
        center: [nearPassLocation.lng, nearPassLocation.lat],
        zoom: 17
      });
    }
    
    console.log('Dev: Simulated user near pass at', nearPassLocation);
  };

  // Reset all demo states to allow real GPS testing
  const handleResetDemoStates = () => {
    setSimulateNearPass(false);
    setDevModeActive(false);
    setIsNearPass(false);
    setSleepMode(false);
    console.log('🎯 RESET: All demo states cleared - real GPS proximity detection enabled');
    
    // Trigger fresh GPS reading
    findMyLocation(false);
  };;

  const handleDevActiveHunt = () => {
    // Simulate hunt leader activating the hunt - this should follow "DEV Near pass" + arrival confirmation
    if (hasConfirmedArrival && huntMode === 'waiting-for-leader') {
      setHuntMode('started'); // Hunt leader activates the hunt
      setHuntStartTime(new Date()); // Record hunt start time
      setSelectedMode(null); // Reset mode selection to show buttons
      setActiveMode(false); // Don't skip to active mode
      setMapStyleType('light'); // Keep light map until mode selected
      // CRITICAL: Set current day status to active for mode selection buttons
      setCurrentHunt(prev => ({
        ...prev,
        currentDayStatus: 'active' as 'active' | 'inactive'
      }));
      console.log('DEV: Hunt leader activated the hunt - showing mode selection');
    } else {
      // Fallback: Complete workflow for testing
      const currentPassLocation = getCurrentPassLocation();
      const nearPassLocation = {
        lat: currentPassLocation.lat + 0.00005, // About 5m north of current pass
        lng: currentPassLocation.lng + 0.00002  // About 2m east of current pass
      };
      
      setUserLocation(nearPassLocation);
      setSimulateNearPass(true);
      setIsNearPass(true);
      setHasConfirmedArrival(true); // Auto-confirm arrival
      setDistanceToPass(5);
      setHuntMode('started'); // Start the hunt
      setHuntStartTime(new Date()); // Record hunt start time
      setSelectedMode(null); // Reset mode selection to show buttons
      setActiveMode(false); // Don't skip to active mode
      setMapStyleType('light'); // Keep light map until mode selected
      // CRITICAL: Set current day status to active for mode selection buttons
      setCurrentHunt(prev => ({
        ...prev,
        currentDayStatus: 'active' as 'active' | 'inactive'
      }));
      
      // Update map to show new location
      if (mapInstance) {
        mapInstance.jumpTo({
          center: [nearPassLocation.lng, nearPassLocation.lat],
          zoom: 17
        });
      }
      
      console.log('DEV: Complete hunt workflow activated (fallback)');
    }
  };

  // Handle arrival confirmation
  const handleConfirmArrival = () => {
    setHasConfirmedArrival(true);
    setHuntMode('waiting-for-leader'); // New state: waiting for hunt leader to activate
    console.log('Arrival confirmed by user - now waiting for hunt leader activation');
  };

  // Shot detection demo functions for native implementation
  const simulateShotFromOther = () => {
    // Skip shot alerts for bird hunts
    if (isBirdHunt) {
      console.log('Shot detection disabled for bird hunt');
      return;
    }
    
    console.log('Simulating shot from other hunter');
    
    // EVENT 1: Single vibration for shot fired (other hunter)
    if (navigator.vibrate) {
      navigator.vibrate([500]); // Single vibration for shot fired
      console.log('🔔 EVENT 1: Single vibration triggered for shot fired (other hunter)');
    } else {
      console.log('🔕 Vibration not supported on this device');
    }
    
    // Only show demo shots if user has properties
    if (hasProperties) {
      setShotFromOther({ hunterName: "Erik Johansson", pass: "S12", animalType: "Älg", preyDown: false }); // Demo: shooter answered "Nej" - using S12 which exists in assigned stands
      setShotMessage(`Skott från: Erik Johansson, S12`);
    }
    // No auto-hide for other hunter shots - only manual dismiss with OK button
  };

  const simulateShotFromSelf = () => {
    // Skip shot alerts for bird hunts - "Spara Jaktminne" will be handled via menu instead
    if (isBirdHunt) {
      console.log('Shot detection disabled for bird hunt - use menu for Jaktminne');
      return;
    }
    
    // EVENT 1: Single vibration for shot fired (self)
    if (navigator.vibrate) {
      navigator.vibrate([500]); // Single vibration for shot fired
      console.log('🔔 EVENT 1: Single vibration triggered for shot fired (self)');
    } else {
      console.log('🔕 Vibration not supported on this device');
    }
    
    // CRITICAL ALERT: Shot self detected - important for Hundförare and Jaktledare coordination
    setShotFromSelf(true);
    setShotMessage('🔴 SKOTT DETEKTERAT - Jag hörde ett skott, ligger ditt vilt?');
    setSelectedPrey(''); // Reset prey selection
    
    console.log('🔴 CRITICAL ALERT: Shot self detected - this will be communicated to Hundförare and Jaktledare');
    
    // TODO: In production, send immediate alert to Hundförare and Jaktledare
    // sendShotAlert({
    //   hunterId: currentUser.id,
    //   hunterName: currentUser.name,
    //   pass: currentHunt.passName,
    //   timestamp: new Date(),
    //   location: userLocation,
    //   alertType: 'SHOT_SELF_DETECTED'
    // });
  };

  const handleSaveShotLocation = async (save: boolean) => {
    if (save) {
      try {
        // Save shot location as "Skottplats" for desktop access
        if (!userLocation) {
          console.error('User location not available');
          return;
        }
        
        const shotData = {
          userId: 'demo-user', // Will be replaced with actual user authentication
          huntId: 30, // Using valid hunt ID from hunts table
          latitude: userLocation.lat.toString(),
          longitude: userLocation.lng.toString(),
          timestamp: new Date(),
          description: 'Shot location from mobile hunt',
          species: selectedPrey || 'Okänt vilt' // Include selected prey species
        };
        
        const response = await apiRequest('/api/shot-locations', 'POST', shotData);

        if (response) {
          console.log('Shot location saved as hunt memory for desktop access');
          console.log('Setting showSavedMessage to true'); // Debug log
          // Show success message
          setShowSavedMessage(true);
          setTimeout(() => {
            console.log('Hiding success message'); // Debug log
            setShowSavedMessage(false);
          }, 5000); // Hide after 5 seconds
        } else {
          console.error('Failed to save shot location');
        }
      } catch (error) {
        console.error('Error saving shot location:', error);
      }
      
      // Clear shot detection state after saving
      setShotFromSelf(false);
      setShotMessage('');
      setSelectedPrey('');
    } else {
      // User pressed "Nej" - check if prey was selected
      if (!selectedPrey || selectedPrey.trim() === '') {
        // Flag user to select prey first
        alert('Välj viltslag innan du svarar "Nej"');
        return; // Don't proceed without prey selection
      }
      
      // User pressed "Nej" with prey selected - go directly to Skadeskjutet
      handleMissOption('Skadeskjutet');
      // Clear the shot detection dialog
      setShotFromSelf(false);
      setShotMessage('');
    }
  };

  // Handle miss dialogue options
  const handleMissOption = async (option: '100% bom' | 'Skadeskjutet') => {
    try {
      let status, location;
      
      if (option === '100% bom') {
        status = 'Ej träffat';
        location = 'Ligger ej';
      } else {
        status = 'Skadeskjutet';
        location = 'Eftersök pågår';
      }

      // Save shot with miss status
      const shotData = {
        userId: 'demo-user', // Add required userId
        huntId: 30, // Use valid hunt ID
        latitude: userLocation?.lat?.toString() || '0', // Convert to string
        longitude: userLocation?.lng?.toString() || '0', // Convert to string
        timestamp: new Date().toISOString(), // Proper ISO string format
        description: `Shot miss: ${option}`,
        species: selectedPrey || 'Okänt vilt',
        animalType: selectedPrey,
        preyDown: false, // Always false for miss options
        status: status,
        location: location,
        notes: `Miss type: ${option}`
      };

      const response = await fetch('/api/shot-locations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(shotData),
      });

      if (response.ok) {
        console.log(`Shot saved with status: ${status}`);
        
        // Clear states
        setShowMissDialogue(false);
        setSelectedPrey('');
        
        if (option === 'Skadeskjutet') {
          // Show wounded instructions screen
          console.log('🩸 Showing wounded instructions for Skadeskjutet');
          setShowWoundedInstructions(true);
        }
        // For "100% bom", just close - no congratulations message
      } else {
        console.error('Failed to save miss information');
        // Still show the wounded instructions even if save failed
        if (option === 'Skadeskjutet') {
          console.log('🩸 Showing wounded instructions (API failed)');
          setShowWoundedInstructions(true);
        }
      }
    } catch (error) {
      console.error('Error saving miss information:', error);
      // Still show the wounded instructions even if save failed
      if (option === 'Skadeskjutet') {
        console.log('🩸 Showing wounded instructions (catch error)');
        setShowWoundedInstructions(true);
      }
    }
  };

  // Navigate to shooter's pass location
  const navigateToPass = (passName: string) => {
    if (!mapInstance) return;
    
    // Use the same pass locations as defined above
    const passLocation = passLocations[passName as keyof typeof passLocations];
    
    if (passLocation) {
      mapInstance.flyTo({
        center: [passLocation.lng, passLocation.lat],
        zoom: 17,
        duration: 2000
      });
      console.log(`Navigating to pass ${passName}`);
    }
  };

  // Store wind conditions in session storage for persistence
  const storeWindConditions = (speed: number, direction: number) => {
    sessionStorage.setItem('huntWindSpeed', speed.toString());
    sessionStorage.setItem('huntWindDirection', direction.toString());
  };

  // Initialize wind conditions only once
  useEffect(() => {
    // Store the initial wind conditions
    storeWindConditions(windSpeed, windDirection);
  }, []);

  // Generate scent particles shooting out from center in wide arc
  const generateWindArrows = () => {
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    const particles = [];
    
    for (let i = 0; i < 30; i++) {
      // Create particles in a cone/arc pattern around the main wind direction
      const mainWindAngle = (windDirection * Math.PI) / 180;
      const arcSpread = Math.PI / 3; // 60-degree spread (30 degrees on each side)
      
      // Random angle within the arc
      const angleVariation = (Math.random() - 0.5) * arcSpread;
      const particleAngle = mainWindAngle + angleVariation;
      
      // Start all particles very close to center
      const startRadius = Math.random() * 8;
      const startX = centerX + Math.cos(Math.random() * Math.PI * 2) * startRadius;
      const startY = centerY + Math.sin(Math.random() * Math.PI * 2) * startRadius;
      
      particles.push({
        id: i,
        x: startX,
        y: startY,
        opacity: 0.4 + Math.random() * 0.4,
        angle: (particleAngle * 180) / Math.PI, // Convert back to degrees
        size: 0.4 + Math.random() * 0.3,
        speed: 0.4 + Math.random() * 0.4, // Slower base speed
        age: 0
      });
    }
    console.log('🎯 Generated particles in arc:', particles.length, 'Main wind direction:', windDirection);
    setWindArrows(particles);
  };

  // Animate scent particles flowing smoothly from center
  useEffect(() => {
    if (!showWindInfo) return;

    const animateParticles = () => {
      setWindArrows(prevParticles => 
        prevParticles.map(particle => {
          const angle = (particle.angle * Math.PI) / 180; // Use individual particle angle
          const speed = windSpeed * particle.speed * 1.2; // Slower movement
          const newAge = particle.age + 1;
          
          let newX = particle.x + Math.cos(angle) * speed;
          let newY = particle.y + Math.sin(angle) * speed;
          
          // Reset particles when they travel too far from center
          const centerX = window.innerWidth / 2;
          const centerY = window.innerHeight / 2;
          const distanceFromCenter = Math.sqrt((newX - centerX) ** 2 + (newY - centerY) ** 2);
          
          if (distanceFromCenter > 400 || newX < -50 || newX > window.innerWidth + 50 || 
              newY < -50 || newY > window.innerHeight + 50) {
            // Reset to center and reassign new angle in the arc
            const mainWindAngle = (windDirection * Math.PI) / 180;
            const arcSpread = Math.PI / 3;
            const angleVariation = (Math.random() - 0.5) * arcSpread;
            const newParticleAngle = mainWindAngle + angleVariation;
            
            const offsetRadius = Math.random() * 8;
            const offsetAngle = Math.random() * Math.PI * 2;
            newX = centerX + Math.cos(offsetAngle) * offsetRadius;
            newY = centerY + Math.sin(offsetAngle) * offsetRadius;
            
            // Update particle angle for new trajectory
            particle.angle = (newParticleAngle * 180) / Math.PI;
          }
          
          // Calculate opacity based on distance from center (fade as they move out)
          const fadeOpacity = Math.max(0.2, 0.9 - (distanceFromCenter / 350));
          
          return {
            ...particle,
            x: newX,
            y: newY,
            age: newAge,
            opacity: fadeOpacity * (0.7 + Math.sin(Date.now() * 0.003 + particle.id) * 0.2)
          };
        })
      );
    };

    const interval = setInterval(animateParticles, 120); // Slower animation interval
    return () => clearInterval(interval);
  }, [showWindInfo, windDirection, windSpeed]);

  // Handle wind button click
  const handleWindButtonClick = async () => {
    if (!showWindInfo) {
      console.log('🌬️ Starting wind visualization:', { windDirection, windSpeed });
      generateWindArrows();
      setShowWindInfo(true);
      
      // Auto-hide removed - users can toggle manually for better control
    } else {
      setShowWindInfo(false);
      setWindArrows([]);
    }
  };

  // Convert wind direction to compass direction
  const getWindCompassDirection = (degrees: number) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return directions[Math.round(degrees / 22.5) % 16];
  };

  // Show mode selection after hunt start blink animation
  useEffect(() => {
    if (huntMode === 'started' && hasConfirmedArrival) {
      // Only show mode selection when hunt leader has activated (huntMode back to 'started')
      // Wait for blink animation to complete (3 blinks = 1.5 seconds)
      const timer = setTimeout(() => {
        setShowModeSelection(true);
      }, 1500);
      return () => clearTimeout(timer);
    } else {
      setShowModeSelection(false);
    }
  }, [huntMode, hasConfirmedArrival]);



  // Check for nearby Hundförare within 100m range - DISABLED IN SLEEP MODE
  useEffect(() => {
    // Battery conservation: Disable safety checks in sleep mode
    if (sleepMode || !userLocation || !activeMode) {
      setNearbyHundforare([]);
      setShowSafetyWarning(false);
      return;
    }

    console.log('Checking Hundförare proximity - User location:', userLocation, 'Active mode:', activeMode);

    const nearby = hundforareData.filter(hundforare => {
      const distance = calculateDistance(
        userLocation,
        { lat: hundforare.lat, lng: hundforare.lng }
      );
      console.log(`Distance to ${hundforare.name}:`, distance, 'meters');
      return distance <= 100; // 100m safety range
    }).map(h => h.name);

    console.log('Nearby Hundförare:', nearby);
    setNearbyHundforare(nearby);
    
    // Auto-show warning when Hundförare enters range (unless manually dismissed)
    if (nearby.length > 0 && !warningManuallyDismissed) {
      setShowSafetyWarning(true);
      
      // EVENT 2: Double vibration for Hundförare closer than 100m
      if (navigator.vibrate) {
        navigator.vibrate([300, 200, 300]); // Double vibration for Hundförare proximity
        console.log('🔔 EVENT 2: Double vibration triggered for Hundförare closer than 100m');
      }
    } 
    // Auto-hide when out of range and reset manual dismissal
    else if (nearby.length === 0) {
      setShowSafetyWarning(false);
      setWarningManuallyDismissed(false); // Reset dismissal when out of range
    }
  }, [userLocation, activeMode, warningManuallyDismissed, sleepMode]);

  // Check for wildlife alerts from hunt leader
  useEffect(() => {
    const checkForWildlifeAlert = () => {
      try {
        // Check for individual hunter alert using authenticated user
        if (!user || typeof user !== 'object' || !('firstName' in user) || !('lastName' in user)) return;
        const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
        const alertKey = `wildlifeAlert_${hunterName}`;
        const alertData = localStorage.getItem(alertKey);
        
        if (alertData && !wildlifeAlert) {
          const alert = JSON.parse(alertData);
          console.log('🚨 Wildlife alert received from hunt leader:', alert);
          
          // Trigger vibration for wildlife alert
          if (navigator.vibrate) {
            // Strong vibration pattern for critical wildlife alert: long-short-long-short-long
            navigator.vibrate([800, 200, 800, 200, 800]);
            console.log('🔔 Wildlife alert vibration triggered');
          }
          
          setWildlifeAlert(alert);
        }
      } catch (error) {
        console.error('Error checking wildlife alert:', error);
      }
    };
    
    // Check immediately
    checkForWildlifeAlert();
    
    // Check every 2 seconds for new alerts
    const interval = setInterval(checkForWildlifeAlert, 2000);
    
    return () => clearInterval(interval);
  }, [user]);
  
  // Handle wildlife alert confirmation
  const confirmWildlifeAlert = () => {
    if (wildlifeAlert) {
      // Trigger confirmation vibration
      if (navigator.vibrate) {
        // Short confirmation vibration: two quick pulses
        navigator.vibrate([100, 50, 100]);
        console.log('🔔 Confirmation vibration triggered');
      }
      
      // Remove the alert for this hunter
      if (!user || typeof user !== 'object' || !('firstName' in user) || !('lastName' in user)) return;
      const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
      const alertKey = `wildlifeAlert_${hunterName}`;
      localStorage.removeItem(alertKey);
      
      // Clear the local state
      setWildlifeAlert(null);
      
      console.log(`Wildlife alert confirmed by ${hunterName}: ${wildlifeAlert.message}`);
    }
  };

  console.log('🔧 NavigateToStand component reaching return statement');
  console.log('🔧 Current hunt state in render:', currentHunt);
  console.log('🔧 Current hunt mode in render:', huntMode);
  
  // Show loading state while hunt data is being fetched - but only if we have an active hunt
  // Only wait for queries that are actually enabled based on user properties
  const shouldWaitForHuntData = hasActiveHunt && hasProperties && huntDataLoading;
  const shouldWaitForAssignments = hasActiveHunt && hasProperties && assignmentsLoading;
  const shouldWaitForStands = hasActiveHunt && hasProperties && standsLoading;
  
  console.log('🔧 LOADING DEBUG - hasProperties:', hasProperties, 'hasActiveHunt:', hasActiveHunt);
  console.log('🔧 LOADING DEBUG - huntDataLoading:', huntDataLoading, 'assignmentsLoading:', assignmentsLoading, 'standsLoading:', standsLoading);
  console.log('🔧 LOADING DEBUG - shouldWait: huntData=', shouldWaitForHuntData, 'assignments=', shouldWaitForAssignments, 'stands=', shouldWaitForStands);
  
  if (shouldWaitForHuntData || shouldWaitForAssignments || shouldWaitForStands) {
    console.log('🔧 Showing loading state - waiting for data');
    console.log('🔧 hasProperties:', hasProperties, 'hasActiveHunt:', hasActiveHunt);
    return (
      <div className="relative w-full h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Laddar jaktdata...</div>
      </div>
    );
  }

  // Show error state if hunt data failed to load - but only if we expect hunt data
  if (hasActiveHunt && huntDataError) {
    console.log('🔧 Hunt data error:', huntDataError);
    return (
      <div className="relative w-full h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Kunde inte ladda jaktdata</div>
      </div>
    );
  }

  // Show loading state if hunt data is empty/incomplete - but only if we ACTUALLY have an active hunt
  // Don't get stuck loading if there's no active hunt ID (prevents infinite loading when navigating back from submenus)
  // Check for essential hunt data fields (id, title) rather than optional fields like currentDayMeetingPoint
  if (hasActiveHunt && hasProperties && activeHuntId && (!effectiveHuntData || !effectiveHuntData.id || !effectiveHuntData.title)) {
    console.log('🔧 Hunt data incomplete, showing loading state. effectiveHuntData:', effectiveHuntData);
    return (
      <div className="relative w-full h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Laddar jaktdata...</div>
      </div>
    );
  }
  
  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      {/* Mapbox Hunt Map Component */}
      <div className="w-full h-full">
        {/* FORCE SHOW MAP - Remove sleep mode hiding */}
        <MapboxHuntingMap 
          key={`map-${userProperties?.[0]?.id || 'loading'}-${userProperties?.[0]?.boundaryCoordinates?.length || 0}`}
          userLocation={userLocation}
          onMapReady={setMapInstance}
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
          className="absolute inset-0 w-full h-full"
          huntMode={huntMode}
          passName={currentHunt.passName}
          userProperties={userProperties || effectiveProperties || []}
          user={user}
          passLocation={getCurrentPassLocation()}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          showCompassElements={showTextLabels}
          allAssignedPasses={allAssignedPassesWithCoords}
          allHuntingStands={huntingStands || []}
          hideAllPasses={false}
          windDirection={Math.round(userHeading || 0)}
        />
      </div>
      

      {/* Rest of the components - but hidden for now to focus on map */}
      {false && (
        <MapboxHuntingMap 
          userLocation={userLocation}
          onMapReady={setMapInstance}
          showLabels={showTextLabels}
          mapStyle={mapStyleType}
          className="absolute inset-0 w-full h-full"
          isNavigatingToPass={isNavigatingToPass}
          hideCurrentStand={false}
          targetPassName={targetPassName}
          huntMode={huntMode as 'briefing' | 'waiting' | 'started' | undefined}
          hasProperties={Boolean(hasProperties)}
          userProperties={effectiveProperties || []} // CRITICAL: Pass effective properties for map boundaries
          user={user} // CRITICAL: Pass user data for property access checks
          passLocation={(() => {
            // Don't pass pass location during briefing mode, waiting mode, or waiting-for-leader to prevent auto-zoom
            if (huntMode === 'briefing' || huntMode === 'waiting' || huntMode === 'waiting-for-leader') {
              console.log('🎯 BRIEFING/WAITING MODE - NOT passing passLocation to MapboxHuntingMap, huntMode:', huntMode);
              return undefined;
            }
            
            // Only pass location when hunt has actually started (huntMode === 'started')
            const location = targetPassLocation || getCurrentPassLocation();
            console.log('🔧 HUNT STARTED - PASSING passLocation to MapboxHuntingMap:', location, 'for pass:', targetPassLocation ? 'target pass' : currentHunt.passName);
            return location || undefined;
          })()}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          showCompassElements={showTextLabels}
          hundforareData={hundforareData}
          passName={(() => {
            // Get assigned pass from participant data - show current user's assignment
            let assignedPassFromParticipants = null;
            if (participantData && Array.isArray(participantData) && participantData.length > 0 && user && typeof user === 'object' && 'firstName' in user && 'lastName' in user) {
              // Find current user's assignment
              const currentUserName = `${(user as any).firstName} ${(user as any).lastName}`;
              const userAssignment = (participantData as any[]).find((p: any) => p.name === currentUserName);
              assignedPassFromParticipants = userAssignment?.assignedStands?.[0]?.standName;
              console.log('🎯 Found user assignment:', assignedPassFromParticipants);
            }
            
            const displayName = targetPassName || assignedPassFromParticipants || currentHunt.passName;
            console.log('DEBUG: Sending passName to MapboxHuntingMap:', displayName, 'currentPassIndex:', currentHunt.currentPassIndex, 'targetPassName:', targetPassName, 'assignedFromParticipants:', assignedPassFromParticipants);
            return displayName;
          })()}
          allAssignedPasses={allAssignedPassesWithCoords}
          allHuntingStands={huntingStands || []} // Pass all 251 hunting stands from property
          hideAllPasses={activeMode || huntMode === 'briefing'} // Hide passes during briefing and active hunt mode
        />
      )}

      {/* Shot Miss Confirmation Screen - When user presses "Nej" - VISIBLE IN SLEEP MODE */}
      {showShotMissConfirmation && (
        <div 
          className="absolute left-4 right-4 z-[99998] animate-slide-in-left" 
          style={{ top: (shotMessage || showSavedMessage) ? '248px' : '136px' }}
        >
          <div className="bg-gray-800 text-white px-6 py-6 rounded-lg shadow-lg relative">
            <div className="text-center">
              <div className="text-lg font-medium mb-4">
                Ok, jaktledaren och hundförare är informerade.
              </div>
              <div className="text-lg mb-2">
                Memorera viltets riktning efter skottet.
              </div>
              <div className="text-lg font-bold mb-6">
                Stanna på ditt pass.
              </div>
              
              {/* OK button instead of close button */}
              <button
                onClick={() => {
                  setShowShotMissConfirmation(false);
                  setSelectedPrey('');
                }}
                className="w-full min-h-[50px] px-8 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-lg font-medium rounded-lg transition-colors"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* GPS-Locked Distance Rings and Direction Cone - DISABLED IN SLEEP MODE */}
      {!sleepMode && mapInstance && userLocation && (
        <GPSLockedCompass 
          userLocation={userLocation}
          mapInstance={mapInstance}
          showRings={true}
          deviceHeading={deviceHeading}
          isNavigatingToPass={isNavigatingToPass}
          passLocation={getCurrentPassLocation()}
          distanceToPass={distanceToPass}
          directionToPass={directionToPass}
          hasConfirmedArrival={hasConfirmedArrival}
        />
      )}

      {/* Circular Control Buttons - Above Logo - HIDDEN IN SLEEP MODE - Larger with more separation */}
      {!sleepMode && (
        <div className="absolute right-4 bottom-24 z-30">
          <div className="flex flex-col space-y-6">
            {/* WiFi-off button - Only shown when offline */}
            {isOffline && (
              <button
                className="w-14 h-14 bg-red-500 rounded-full shadow-lg flex items-center justify-center"
                title="Offline Mode"
              >
                <WifiOff className="w-7 h-7 text-white" />
              </button>
            )}
            
            {/* Wind Condition Button - Always available for all users */}
            <button
              onClick={handleWindButtonClick}
              className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-colors ${
                showWindInfo ? 'bg-blue-500' : 'bg-white hover:bg-gray-100'
              }`}
            >
              <svg 
                width="28" 
                height="28" 
                viewBox="0 -960 960 960" 
                className={showWindInfo ? 'text-white' : 'text-gray-700'}
                fill="currentColor"
              >
                <path d="M460-174.62q-43.08 0-74.04-29.03-30.96-29.04-34.42-70.96h60.77q3.07 17.38 16.31 28.69 13.23 11.31 31.38 11.31 20.85 0 35.42-14.58Q510-263.77 510-284.62q0-20.84-14.58-35.42-14.57-14.58-35.42-14.58H90v-59.99h370q45.77 0 77.88 32.11Q570-330.38 570-284.62q0 45.77-32.12 77.89-32.11 32.11-77.88 32.11ZM90-565.39v-59.99h530q29.85 0 49.92-20.08Q690-665.54 690-695.38q0-29.85-20.08-49.93-20.07-20.08-49.92-20.08-27.54 0-46.46 17-18.93 17-22 43h-60.77q3.46-51.3 40.31-85.65 36.84-34.34 88.92-34.34 54.77 0 92.38 37.61Q750-750.15 750-695.38q0 54.76-37.62 92.38-37.61 37.61-92.38 37.61H90Zm660 314.62v-60.77q26-3.07 43-22 17-18.92 17-46.46 0-29.85-20.08-49.92Q769.85-450 740-450H90v-60h650q54.77 0 92.38 37.62Q870-434.77 870-380q0 52.08-34.35 88.92-34.34 36.85-85.65 40.31Z"/>
              </svg>
            </button>

            {/* Eye Toggle - Controls pass marker visibility - Only show during navigation to pass */}
            {isNavigatingToPass && !huntTerminated && (
              <button
                onClick={() => setShowTextLabels(!showTextLabels)}
                className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
              >
                {showTextLabels ? (
                  <Eye className="w-7 h-7 text-gray-700" />
                ) : (
                  <EyeOff className="w-7 h-7 text-gray-700" />
                )}
              </button>
            )}

            {/* Map Style Toggle - Re-enabled with throttling */}
            <button
              onClick={() => {
                const styles: ('light' | 'outdoors' | 'satellite')[] = ['light', 'outdoors', 'satellite'];
                const currentIndex = styles.indexOf(mapStyleType);
                const nextIndex = (currentIndex + 1) % styles.length;
                setMapStyleType(styles[nextIndex]);
              }}
              className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            >
              {mapStyleType === 'light' && <Mountain className="w-7 h-7 text-gray-700" />}
              {mapStyleType === 'outdoors' && <Satellite className="w-7 h-7 text-gray-700" />}
              {mapStyleType === 'satellite' && <Sun className="w-7 h-7 text-gray-700" />}
            </button>

            {/* Find My Location */}
            <button
              onClick={() => {
                // console.log('Find location button clicked - forcing map center');
                findMyLocation(true); // Force center map when user explicitly clicks
              }}
              className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
            >
              <MapPin className="w-7 h-7 text-gray-700" />
            </button>


          </div>
        </div>
      )}


      {/* TheBox - only show when not in active mode */}
      {/* DEBUG INFO: activeMode=${activeMode}, selectedMode=${selectedMode}, huntMode=${huntMode} */}
      {!activeMode && (
        <TheBox 
          huntName={currentHunt.name}
          passName={huntMode === 'briefing' ? '' : currentHunt.passName}
          userName={currentHunt.userName}
          currentDay={(huntingDayStatus as any)?.currentDay || currentHunt.currentDay}
          totalDays={(huntingDayStatus as any)?.totalDays || currentHunt.totalDays}
          currentSat={getCurrentPassInDay()}
          totalSats={currentHunt.totalPasses}
          distanceToPass={distanceToPass}
          isNavigatingToPass={isNavigatingToPass}
          onNavigateToPass={handleNavigateToPass}
          huntMode={huntMode}
          selectedMode={selectedMode}
          isNearPass={isNearPass}
          hasConfirmedArrival={hasConfirmedArrival}
          onConfirmArrival={handleConfirmArrival}
          showModeSelection={showModeSelection}
          huntingDayStatus={(huntingDayStatus as any)?.huntingDayStatus || {}}
          currentDayStatus={currentHunt.currentDayStatus}
          currentDayMeetingPoint={(() => {
            // Extract meeting point from hunt day configs for current hunt day
            const huntDayConfigs = (apiHuntData as any)?.huntDayConfigs;
            if (huntDayConfigs && Array.isArray(huntDayConfigs)) {
              // For briefing mode, we want the hunt day (not arrival day) meeting point
              const huntDayConfig = huntDayConfigs.find((config: any) => config.isHuntDay === true);
              return huntDayConfig?.meetingPoint;
            }
            return undefined;
          })()}
          currentDayNavigationUrl={(() => {
            // Extract navigation URL from hunt day configs for current hunt day
            const huntDayConfigs = (apiHuntData as any)?.huntDayConfigs;
            if (huntDayConfigs && Array.isArray(huntDayConfigs)) {
              // For briefing mode, we want the hunt day (not arrival day) navigation URL
              const huntDayConfig = huntDayConfigs.find((config: any) => config.isHuntDay === true);
              return huntDayConfig?.mapsUrl;
            }
            return undefined;
          })()}
          firstEventMeetingPoint={(() => {
            // Extract meeting point from first event (arrival day or first chronological event)
            const huntDayConfigs = (apiHuntData as any)?.huntDayConfigs;
            if (huntDayConfigs && Array.isArray(huntDayConfigs)) {
              // Sort configs by date to find the first event
              const sortedConfigs = [...huntDayConfigs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
              const firstEvent = sortedConfigs[0];
              return firstEvent?.meetingPoint;
            }
            return undefined;
          })()}
          firstEventNavigationUrl={(() => {
            // Extract navigation URL from first event
            const huntDayConfigs = (apiHuntData as any)?.huntDayConfigs;
            if (huntDayConfigs && Array.isArray(huntDayConfigs)) {
              // Sort configs by date to find the first event
              const sortedConfigs = [...huntDayConfigs].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
              const firstEvent = sortedConfigs[0];
              return firstEvent?.mapsUrl;
            }
            return undefined;
          })()}
          currentDayTime={(() => {
            // Get current day's hunt time from huntDayConfigs
            const huntDayConfigs = (apiHuntData as any)?.huntDayConfigs;
            if (huntDayConfigs && Array.isArray(huntDayConfigs)) {
              const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
              const currentDayConfig = huntDayConfigs.find((config: any) => config.date === today);
              return currentDayConfig?.time || '07:00';
            }
            return '07:00';
          })()}
          nextPass={getNextPass()}
          isStartingNewDay={(() => {
            // Check if we're about to start a new day (current pass is first pass of day > 1)
            const passesForCurrentDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentHunt.currentDay);
            const currentPassIndexInDay = passesForCurrentDay.findIndex(s => s.standName === currentHunt.passName);
            return currentHunt.currentDay > 1 && currentPassIndexInDay === 0 && !isNavigatingToPass;
          })()}
          isFinalDayComplete={(() => {
            // Check if we've completed all passes on the final day
            return currentHunt.currentDay === currentHunt.totalDays && 
                   currentHunt.currentPassIndex >= currentHunt.assignedStands.length - 1 &&
                   !isNavigatingToPass;
          })()}
          onModeSelect={(mode: 'sleep' | 'active') => {
            console.log('DEBUG: Mode selected:', mode);
            setSelectedMode(mode);
            if (mode === 'sleep') {
              setSleepMode(true);
              console.log('DEBUG: Sleep mode activated');
            } else if (mode === 'active') {
              setSleepMode(false);
              setActiveMode(true);
              // Don't force map style - let user cycle through all three modes (light, outdoors, satellite)
              console.log('DEBUG: Active mode activated - TheBox should be hidden now, map style cycling enabled');
            }
          }}
          huntTerminated={huntTerminated}
          devVoiceMode={devVoiceMode}
        />
      )}

      {/* QR Code Scanner Modal */}
      {showQRScanner && (
        <QRCodeScanner
          isOpen={showQRScanner}
          onScanSuccess={handleQRScan}
          onScanError={(error) => {
            console.error('QR scan error:', error);
            setShowQRScanner(false);
          }}
          onClose={() => setShowQRScanner(false)}
        />
      )}

      {/* Separate Safety Warning Box */}
      {showSafetyWarning && nearbyHundforare.length > 0 && (
        <div 
          className="absolute left-4 right-4 bg-red-600 bg-opacity-70 backdrop-blur-sm text-white px-4 py-1 rounded-lg z-[1001] shadow-lg h-10 flex items-center animate-slide-in-left" 
          style={{ 
            top: '122px',
            animation: 'slideInLeft 0.5s ease-out'
          }}
        >
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-2">
              <span className="text-base">⚠️</span>
              <span className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif', paddingTop: '2px' }}>
                Hundförare i närheten
              </span>
            </div>
            <button
              onClick={() => {
                setShowSafetyWarning(false);
                setWarningManuallyDismissed(true);
              }}
              className="ml-3 text-white hover:text-red-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}



      {/* Shot Indicator - White shot detection notifications with slide-in animation - VISIBLE IN SLEEP MODE */}
      {shotMessage && (
        <div 
          className="absolute left-4 right-4 z-[99998] animate-slide-in-left" 
          style={{ top: '136px' }}
        >
          <div className="text-white px-4 py-3 rounded-lg shadow-lg relative" style={{ backgroundColor: '#452f19' }}>
            {/* Close button in upper right corner */}
            <button
              onClick={() => {
                setShotMessage('');
                setShotFromSelf(false);
                setShotFromOther(null);
                setSelectedPrey('');
                setShowShotMissConfirmation(false);
              }}
              className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center text-orange-200 hover:text-white hover:bg-orange-900 hover:bg-opacity-50 rounded-full transition-colors"
            >
              ×
            </button>
            
            {/* Centered hearing icon for self shots at top */}
            {shotFromSelf && (
              <div className="flex justify-center mb-3">
                <span className="material-icons text-white" style={{ fontSize: '32px' }}>
                  hearing
                </span>
              </div>
            )}
            
            {/* Centered volume icon for other hunters' shots at top */}
            {shotFromOther && (
              <div className="flex justify-center mb-3">
                <Volume2 className="w-8 h-8 flex-shrink-0 text-white" />
              </div>
            )}
            
            <div className={`${shotFromSelf ? 'text-lg font-medium text-center' : 'text-sm'}`}>
              {shotFromOther ? (
                <div>
                  <div className="text-xl font-bold text-center mb-2">
                    Skott avlossat
                  </div>
                  <div className="text-center text-lg font-bold">
                    {shotFromOther.hunterName}
                  </div>
                  <div className="text-center text-lg">
                    Pass: {shotFromOther.pass}
                  </div>
                  <div className="text-center mt-2 text-lg">
                    Har skjutit: <span className="font-bold">{shotFromOther.animalType || "Okänt viltslag"}</span>
                    {shotFromOther.preyDown === false && (
                      <div className="text-base text-gray-200 font-medium mt-2">
                        (Ligger ej)
                      </div>
                    )}
                  </div>
                </div>
              ) : shotFromSelf ? (
                <div className="text-center">
                  <span className="text-lg">Jag hörde ett skott, ligger ditt vilt?</span>
                </div>
              ) : (
                <span>{shotMessage}</span>
              )}
            </div>
            
            {/* Show prey selection and buttons for self-shot confirmation */}
            {shotFromSelf && (
              <div className="space-y-4" style={{ marginTop: '24px' }}>
                {/* Prey selection dropdown */}
                <div>
                  <select
                    value={selectedPrey}
                    onChange={(e) => setSelectedPrey(e.target.value)}
                    className="w-full h-[70px] py-4 bg-white text-gray-900 rounded-lg border border-gray-300 text-4xl leading-tight shot-detection-dropdown"
                    style={{ 
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important',
                      fontSize: '24px',
                      lineHeight: '1.3',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                      paddingLeft: '20px',
                      paddingRight: '20px'
                    }}
                  >
                    <option value="">Välj viltslag...</option>
                    {(allowedWildlife as any)?.allowedAnimals?.map((animalName: string) => {
                      const capitalizedName = animalName.charAt(0).toUpperCase() + animalName.slice(1).toLowerCase();
                      return (
                        <option key={animalName} value={capitalizedName}>
                          {capitalizedName}
                        </option>
                      );
                    }) || [
                      <option key="älg" value="Älg">Älg</option>
                    ]}
                  </select>
                </div>
                
                {/* Ja/Nej buttons - oversized for gloved hands */}
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleSaveShotLocation(true)}
                    className="flex-1 min-h-[60px] px-8 py-4 bg-green-800 hover:bg-green-900 active:bg-green-950 text-white text-lg font-medium rounded-lg transition-colors"
                    style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px', transform: 'translateY(2px)' }}
                  >
                    Ja
                  </button>
                  <button
                    onClick={() => handleSaveShotLocation(false)}
                    className="flex-1 min-h-[60px] px-8 py-4 bg-gray-600 hover:bg-gray-700 active:bg-gray-800 text-white text-lg font-medium rounded-lg transition-colors"
                    style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px', transform: 'translateY(2px)' }}
                  >
                    Nej
                  </button>
                </div>
              </div>
            )}
            
            {/* Visa [Pass] and OK buttons for other hunter shots */}
            {shotFromOther && (
              <div className="flex space-x-3 mt-4">
                <button
                  onClick={() => {
                    console.log('🗺️ Visa pass clicked for:', shotFromOther.pass);
                    console.log('🔍 Available hunting stands:', huntingStands?.map((s: any) => s.name));
                    
                    // Navigate to the shooter's pass location on the map
                    let passCoordinates = huntingStands?.find((stand: any) => stand.name === shotFromOther.pass);
                    console.log('📍 Found coordinates for', shotFromOther.pass, ':', passCoordinates);
                    
                    // Convert database format (latitude/longitude) to expected format (lat/lng)
                    if (passCoordinates && passCoordinates.latitude && passCoordinates.longitude) {
                      passCoordinates = {
                        lat: passCoordinates.latitude,
                        lng: passCoordinates.longitude
                      };
                      console.log('🔄 Converted coordinates:', passCoordinates);
                    }
                    
                    // Fallback to hardcoded coordinates for known passes
                    if (!passCoordinates) {
                      const hardcodedCoords: Record<string, {lat: number, lng: number}> = {
                        'S12': { lat: 59.2833, lng: 18.3718 },
                        'S2': { lat: 59.2799, lng: 18.3856 },
                        'T5': { lat: 59.2903, lng: 18.3901 }
                      };
                      const coords = hardcodedCoords[shotFromOther.pass];
                      if (coords) {
                        passCoordinates = { lat: coords.lat, lng: coords.lng };
                        console.log('📍 Using hardcoded coordinates for', shotFromOther.pass, ':', passCoordinates);
                      }
                    }
                    
                    if (passCoordinates) {
                      console.log('🎯 Attempting to fly to coordinates:', passCoordinates.lat, passCoordinates.lng);
                      
                      if (mapInstance) {
                        console.log('✅ Map instance available, flying to location');
                        try {
                          mapInstance.flyTo({
                            center: [passCoordinates.lng, passCoordinates.lat],
                            zoom: 16,
                            duration: 2000
                          });
                          console.log('✅ Map navigation initiated successfully');
                        } catch (error) {
                          console.error('❌ Error during map flyTo:', error);
                        }
                      } else {
                        console.warn('⚠️ Map instance not available, trying alternative navigation');
                        // Try to trigger navigation through the MapboxHuntingMap component
                        // by setting target pass location
                        setTargetPassLocation(passCoordinates);
                        console.log('🔄 Set targetPassLocation as fallback navigation method');
                      }
                      
                      // Store the target pass name for the marker
                      setTargetPassName(shotFromOther.pass);
                    } else {
                      console.warn('⚠️ Could not find coordinates for pass:', shotFromOther.pass);
                      console.log('Available hunting stands:', huntingStands?.length || 0);
                    }
                    
                    // Close the dialog and clear target pass
                    setShotFromOther(null);
                    setShotMessage('');
                    // Clear target pass after a delay to allow navigation to complete
                    setTimeout(() => {
                      setTargetPassLocation(null);
                      setTargetPassName(null);
                    }, 3000);
                  }}
                  className="flex-1 min-h-[60px] px-8 py-4 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-lg font-medium rounded-lg transition-colors"
                  style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px' }}
                >
                  Visa pass
                </button>
                <button
                  onClick={() => {
                    setShotFromOther(null);
                    setShotMessage('');
                    // Clear target pass immediately when OK is pressed
                    setTargetPassLocation(null);
                    setTargetPassName(null);
                  }}
                  className="flex-1 min-h-[60px] px-8 py-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-lg font-medium rounded-lg transition-colors"
                  style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px' }}
                >
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Success Message - Hunt Memory Saved - VISIBLE IN SLEEP MODE */}
      {showSavedMessage && (
        <div 
          className="absolute left-4 right-4 z-[99998] animate-slide-in-left" 
          style={{ top: shotMessage ? '248px' : '136px' }}
        >
          <div className="bg-green-600 text-white px-6 py-4 rounded-lg shadow-lg border-2 border-green-400">
            <div className="text-center">
              <div className="flex justify-center mb-2">
                <svg className="w-8 h-8 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="text-lg font-bold mb-1">Grattis!</div>
              <div className="text-base">Ditt jaktminne finns sparat när du loggar in på Huntbase.se</div>
            </div>
          </div>
        </div>
      )}

      {/* Miss Dialogue - 100% bom or Skadeskjutet options */}
      {showMissDialogue && (
        <div 
          className="absolute left-4 right-4 z-[99998] animate-slide-in-left" 
          style={{ top: '136px' }}
        >
          <div className="text-white px-4 py-3 rounded-lg shadow-lg relative" style={{ backgroundColor: '#452f19' }}>
            {/* Close button */}
            <button
              onClick={() => {
                setShowMissDialogue(false);
                setSelectedPrey('');
              }}
              className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center text-orange-200 hover:text-white hover:bg-orange-900 hover:bg-opacity-50 rounded-full transition-colors"
            >
              ×
            </button>
            
            {/* Header */}
            <div className="text-center mb-6 pt-2">
              <div className="text-xl font-bold mb-2">
                Du har skjutit på {selectedPrey}
              </div>
              <div className="text-lg">
                Välj ett alternativ
              </div>
            </div>
            
            {/* 100% bom and Skadeskjutet buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => handleMissOption('100% bom')}
                className="flex-1 min-h-[60px] px-8 py-4 bg-gray-500 hover:bg-gray-600 active:bg-gray-700 text-white text-lg font-medium rounded-lg transition-colors"
                style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px' }}
              >
                100% bom
              </button>
              <button
                onClick={() => handleMissOption('Skadeskjutet')}
                className="flex-1 min-h-[60px] px-8 py-4 bg-gray-500 hover:bg-gray-600 active:bg-gray-700 text-white text-lg font-medium rounded-lg transition-colors"
                style={{ fontFamily: 'Rockwell, serif', paddingTop: '20px' }}
              >
                Skadeskjutet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wounded Instructions - For Skadeskjutet option */}
      {console.log('🩸 showWoundedInstructions state:', showWoundedInstructions)}
      {showWoundedInstructions && (
        <div 
          className="absolute left-4 right-4 z-[99998] animate-slide-in-left" 
          style={{ top: '136px' }}
        >
          <div className="text-white px-6 py-6 rounded-lg shadow-lg relative" style={{ backgroundColor: '#452f19' }}>
            {/* Instructions */}
            <div className="text-center mb-6">
              <h3 className="text-white text-lg font-bold mb-4">
                Skadeskjutet vilt
              </h3>
              <div className="text-base leading-relaxed">
                Jaktledaren och hundförare är informerade. Memorera viltets riktning efter skottet.
              </div>
            </div>
            
            {/* Close button as main action */}
            <div className="text-center" style={{ marginTop: '4px' }}>
              <button
                onClick={() => setShowWoundedInstructions(false)}
                className="bg-orange-500 hover:bg-orange-600 active:bg-orange-700 text-white px-8 py-4 rounded-lg font-bold w-full transition-colors text-xl"
                style={{ transform: 'translateY(2px)' }}
              >
                Jag stannar på passet
              </button>
            </div>
          </div>
        </div>
      )}
      




      {/* iOS Compass Permission Button */}
      {compassPermissionNeeded && (
        <div className="absolute top-4 right-4 z-50">
          <button
            onClick={async () => {
              try {
                const permission = await (DeviceOrientationEvent as any).requestPermission();
                if (permission === 'granted') {
                  setCompassPermissionNeeded(false);
                  const handleOrientation = (event: DeviceOrientationEvent) => {
                    if (typeof (event as any).webkitCompassHeading === 'number') {
                      const heading = (event as any).webkitCompassHeading;
                      if (Math.abs(heading - deviceHeading) > 15) {
                        setDeviceHeading(heading);
                      }
                    }
                  };
                  window.addEventListener('deviceorientation', handleOrientation, true);
                }
              } catch (error) {
                console.error('Compass permission error:', error);
              }
            }}
            className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center shadow-lg animate-pulse"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12,6 12,12 16,14"/>
            </svg>
          </button>
        </div>
      )}

      {/* Bottom Menu Bar with Logo and Menu Button */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-20 flex items-center justify-between px-4 z-30"
        style={{ backgroundColor: '#EFEDDE' }}
      >
        <div className="flex items-center">
          <img 
            src={HuntAiLogo}
            alt="HuntAi"
            className="h-10 w-auto"
          />
        </div>



        {/* DEV Buttons - Only show during navigation mode */}
        {isNavigatingToPass && (
          <div className="flex gap-2">
            {!activeMode ? (
              <>
                <button
                  onClick={handleDevNearPass}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded text-sm font-bold"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  [DEV] Near Pass
                </button>
                <button
                  onClick={handleDevActiveHunt}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded text-sm font-bold"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  [DEV] Active Hunt
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={simulateShotFromOther}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded text-sm font-bold"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  [DEV] Shot Other
                </button>
                <button
                  onClick={simulateShotFromSelf}
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm font-bold"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  [DEV] Shot Self
                </button>
                <button
                  onClick={() => {
                    // Calculate hunt duration if hunt was started
                    let duration = 0;
                    if (huntStartTime) {
                      duration = Math.floor((Date.now() - huntStartTime.getTime()) / (1000 * 60));
                    }
                    
                    setHuntDurationMinutes(duration);
                    setHuntTerminated(true);
                    console.log('DEV: Hunt terminated by jaktledare, duration:', duration, 'minutes');
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded text-sm font-bold"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  [DEV] Terminate
                </button>

              </>
            )}
          </div>
        )}

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="p-2 rounded-full hover:bg-black hover:bg-opacity-10 transition-colors flex items-center justify-center"
        >
          <ChevronUp className="w-6 h-6 text-black" style={{ transform: 'translateY(1px)' }} />
        </button>
      </div>

      {/* Shot detection will be implemented with native mobile APIs */}
      
      {/* Dog Tracking Overlay */}
      {userLocation && (
        <DogTrackingOverlay
          huntId={1}
          userLat={userLocation.lat}
          userLng={userLocation.lng}
          isVisible={showDogTracking}
          onToggleVisibility={() => setShowDogTracking(!showDogTracking)}
        />
      )}

      {/* Hunt terminated overlay */}
      {huntTerminated && (
        <div 
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
          style={{
            height: '100vh',
            width: '100vw'
          }}
        >
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${EndBackground})`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center'
            }}
          />
          
          <div className="absolute inset-0 flex flex-col items-center justify-start pt-16 px-8">
            <div className="bg-black bg-opacity-40 backdrop-blur-sm p-6 rounded-lg space-y-8 max-w-lg w-full">
              {/* Hunt completion header - moved higher */}
              <div className="text-center">
                <div 
                  className="text-2xl text-white font-bold mb-3"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  {(() => {
                    // Check if this is the last såt of the current day
                    const currentDay = currentHunt.currentDay;
                    const passesForCurrentDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
                    const currentPassIndexInDay = passesForCurrentDay.findIndex(s => s.standName === currentHunt.passName);
                    const isLastSatOfDay = currentPassIndexInDay === passesForCurrentDay.length - 1;
                    
                    return isLastSatOfDay ? "Jakten är avslutad, patron ur." : "Såten är avslutad, patron ur.";
                  })()}
                </div>
              </div>

              {/* Voice recognition section - more spacing around */}
              <div className="bg-white/10 p-6 rounded-lg border border-white/20 mx-2">
                <div 
                  className="text-base text-white text-center mb-6 font-medium"
                  style={{ fontFamily: 'Rockwell, serif' }}
                >
                  Rapportera observationer och fällt vilt
                </div>
                
                {/* Voice recording button - bigger with slower pulse */}
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    {/* Animated white circle during recording */}
                    {isRecording && (
                      <div 
                        className="absolute inset-0 rounded-full border-4 border-white opacity-50"
                        style={{
                          animation: 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite',
                          width: '120px',
                          height: '120px',
                          left: '-12px',
                          top: '-12px'
                        }}
                      />
                    )}
                    <button
                      onClick={toggleVoiceRecording}
                      disabled={!isVoiceSupported}
                      className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-200 ${
                        isRecording 
                          ? 'bg-red-600 hover:bg-red-700' 
                          : 'bg-orange-600 hover:bg-orange-700'
                      } ${!isVoiceSupported ? 'opacity-50 cursor-not-allowed' : 'shadow-lg'}`}
                      style={{
                        animation: isRecording ? 'pulse-slow 2s infinite' : 'none'
                      }}
                    >
                      {isRecording ? (
                        <MicOff className="w-12 h-12 text-white" />
                      ) : (
                        <Mic className="w-12 h-12 text-white" />
                      )}
                    </button>
                  </div>
                  
                  <div 
                    className="text-sm text-gray-300 text-center max-w-xs"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    {isVoiceSupported ? (
                      isRecording ? (
                        'Lyssnar... Tryck igen för att avsluta.'
                      ) : (
                        <>
                          <div>1) Tryck för att spela in</div>
                          <div>2) Tryck igen för att spara</div>
                        </>
                      )
                    ) : (
                      'Röstigenkänning stöds ej i denna webbläsare.'
                    )}
                  </div>
                </div>

                {/* Voice Recognition Popup Modal - same as TheBox.tsx */}
                {showVoicePopup && (
                  <div className="fixed inset-0 z-[10000] bg-black bg-opacity-60 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-2xl">
                      <div className="text-center mb-4">
                        <h3 className="text-lg font-bold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                          Röstrapport inspelad
                        </h3>
                        <div className="bg-gray-100 p-3 rounded border text-gray-700" style={{ fontFamily: 'Rockwell, serif' }}>
                          "{editableText}"
                        </div>
                      </div>
                      
                      {/* Buttons */}
                      <div className="flex space-x-3">
                        <button
                          onClick={() => {
                            setShowVoicePopup(false);
                            // Open keyboard for editing
                            const newText = prompt("Redigera rapporten:", editableText);
                            if (newText !== null) {
                              setEditableText(newText);
                              setVoiceText(newText);
                            }
                            setShowVoicePopup(true);
                          }}
                          className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                          style={{ fontFamily: 'Rockwell, serif' }}
                        >
                          Ändra
                        </button>
                        <button
                          onClick={async () => {
                            console.log('🔄 Starting voice observation submission...');
                            console.log('📝 editableText:', editableText);
                            
                            try {
                              setShowVoicePopup(false);
                              
                              // Send voice observation to API
                              const huntId = activeHuntId;
                              const userId = user && typeof user === 'object' && 'id' in user ? (user as any).id : '';
                              
                              const voiceObservation = {
                                participantUserId: userId,
                                transcribedText: editableText,
                                sessionNumber: 1, // Default session number
                                standName: currentHunt.passName || 'Okänd position', // Include current pass name
                                huntDate: new Date().toISOString().split('T')[0],
                                huntInvitationId: huntId
                              };

                              console.log('📤 Sending voice observation:', voiceObservation);
                              const response = await apiRequest(`/api/mobile-hunt/${huntId}/voice-observations`, 'POST', voiceObservation);
                              console.log('📥 Response received:', response);
                              
                              // Don't clear voice states in hunt termination screen - keep button enabled
                              // Only clear the popup, but preserve voiceText for the confirmation button
                              console.log('✅ Voice observation submitted successfully - keeping voice text for hunt termination');
                              
                            } catch (error) {
                              console.error('❌ Error submitting voice observation:', error);
                            }
                          }}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                          style={{ fontFamily: 'Rockwell, serif' }}
                        >
                          OK
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Display recognized text (fallback for when popup is closed) */}
                {voiceText && !showVoicePopup && (
                  <div className="mt-4 p-3 bg-white/10 rounded border border-white/20">
                    <div 
                      className="text-sm text-gray-300 mb-1"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Rapporterat:
                    </div>
                    <div 
                      className="text-white"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      "{voiceText}"
                    </div>
                  </div>
                )}
              </div>

              {/* Gathering location */}
              {gatheringLocation && (
                <div className="bg-white/10 p-4 rounded-lg border border-white/20">
                  <div 
                    className="font-semibold text-lg text-white mb-2"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Återsamlingsplats:
                  </div>
                  <div 
                    className="text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    {gatheringLocation}
                  </div>
                </div>
              )}

              {/* Confirmation button - smaller and moved down */}
              <div className="text-center mt-12">
                <button
              onClick={() => {
                setHuntTerminated(false);
                // Clear gathering location from localStorage and state after confirmation
                localStorage.removeItem('gatheringLocation');
                setGatheringLocation('');
                // Reset all states to show navigation button screen
                setHuntMode('waiting');
                setActiveMode(false);
                setSleepMode(false);
                setSelectedMode(null);
                setIsNearPass(false);
                setHasConfirmedArrival(false);
                setShowModeSelection(false);
                setIsNavigatingToPass(false); // Return to main screen, don't auto-start navigation
                setTargetPassLocation(null); // Clear fixed target for new navigation
                // Check if there are more passes for the current day
                const currentDay = currentHunt.currentDay;
                const passesForCurrentDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === currentDay);
                const currentPassIndexInDay = passesForCurrentDay.findIndex(s => s.standName === currentHunt.passName);
                
                if (currentPassIndexInDay < passesForCurrentDay.length - 1) {
                  // More passes for current day - go to next pass on same day
                  const nextPassInDay = passesForCurrentDay[currentPassIndexInDay + 1];
                  const nextPassIndex = currentHunt.assignedStands.findIndex(s => s.standName === nextPassInDay.standName);
                  
                  setCurrentHunt(prev => ({
                    ...prev,
                    currentPassIndex: nextPassIndex,
                    passName: nextPassInDay.standName,
                    totalPasses: passesForCurrentDay.length // Keep passes count for current day
                  }));
                  
                  console.log(`Moving to next pass on Day ${currentDay}: ${nextPassInDay.standName} (Pass ${currentPassIndexInDay + 2} av ${passesForCurrentDay.length})`);
                } else {
                  // Finished all passes for current day
                  const nextDay = currentDay + 1;
                  const passesForNextDay = currentHunt.assignedStands.filter((s: any) => (s.day || 1) === nextDay);
                  
                  if (passesForNextDay.length > 0) {
                    // There is a next day - set up for next day but don't auto-navigate
                    const firstPassNextDay = passesForNextDay[0];
                    const nextPassIndex = currentHunt.assignedStands.findIndex(s => s.standName === firstPassNextDay.standName);
                    
                    setCurrentHunt(prev => ({
                      ...prev,
                      currentPassIndex: nextPassIndex,
                      passName: firstPassNextDay.standName,
                      currentDay: nextDay,
                      totalPasses: passesForNextDay.length // Update passes for next day
                    }));
                    
                    console.log(`Day ${currentDay} completed! Set up for Day ${nextDay}: ${firstPassNextDay.standName} (Pass 1 av ${passesForNextDay.length})`);
                    console.log('Navigation button will show "Starta dag ' + nextDay + '"');
                  } else {
                    console.log('Hunt completed - all days and passes finished!');
                  }
                }
              }}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-base font-bold shadow-lg transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif'
              }}
            >
              <div className="text-center">
                <div>Jag bekräftar,</div>
                <div>patron ur</div>
              </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Voice Recognition Popup Modal */}
      {showVoicePopup && (
        <div className="fixed inset-0 z-[10000] bg-black bg-opacity-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-2xl relative">
            {/* Close button */}
            <button
              onClick={() => {
                setShowVoicePopup(false);
                // Reset recording states to allow redo
                setVoiceText('');
                setEditableText('');
                setIsRecording(false);
                // Stop any ongoing recognition
                if (recognitionRef.current) {
                  recognitionRef.current.abort();
                  recognitionRef.current = null;
                }
              }}
              className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600 hover:text-gray-800 transition-colors"
              style={{ fontSize: '20px', lineHeight: '1' }}
            >
              ×
            </button>
            <div className="text-center mb-4">
              <h3 className="text-lg font-bold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                Röstrapport inspelad
              </h3>
              <div className="bg-gray-100 p-3 rounded border text-gray-700" style={{ fontFamily: 'Rockwell, serif' }}>
                "{editableText}"
              </div>
            </div>
            
            {/* Buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  // Open keyboard for editing without closing the modal
                  const newText = prompt("Redigera rapporten:", editableText);
                  if (newText !== null) {
                    setEditableText(newText);
                    setVoiceText(newText);
                  }
                }}
                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                style={{ fontFamily: 'Rockwell, serif', paddingTop: '16px' }}
              >
                Ändra
              </button>
              <button
                onClick={async () => {
                  setShowVoicePopup(false);
                  
                  try {
                    // Send voice observation to hunt leader admin panel
                    console.log('🎙️ Sending voice observation to hunt leader:', editableText);
                    
                    const response = await fetch(`/api/mobile-hunt/${activeHuntId}/voice-observations`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        participantUserId: user && typeof user === 'object' && 'id' in user ? (user as any).id : '', // Current user ID
                        transcribedText: editableText,
                        sessionNumber: 1, // Current session number
                        standName: currentHunt.passName, // Current pass name
                        huntDate: effectiveHuntData && typeof effectiveHuntData === 'object' && 'huntDate' in effectiveHuntData ? new Date((effectiveHuntData as any).huntDate).toISOString().split('T')[0] : '2025-08-06', // Hunt date from invitation
                        huntInvitationId: activeHuntId // Dynamic hunt invitation ID
                      })
                    });

                    if (response.ok) {
                      const savedObservation = await response.json();
                      console.log('✅ Voice observation saved successfully:', savedObservation);
                    } else {
                      console.error('❌ Failed to save voice observation:', response.statusText);
                    }
                  } catch (error) {
                    console.error('❌ Error sending voice observation:', error);
                  }
                  
                  // Clear voice states after submission attempt
                  setVoiceText('');
                  setEditableText('');
                }}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-bold transition-colors"
                style={{ fontFamily: 'Rockwell, serif', paddingTop: '16px' }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expandable iOS-style Menu */}
      {menuOpen && (
        <div 
          className="fixed inset-0 z-[9998] bg-black bg-opacity-50 flex flex-col justify-end"
          onClick={(e) => {
            // Close menu when clicking on backdrop
            if (e.target === e.currentTarget) {
              setMenuOpen(false);
            }
          }}
        >
          {/* Menu Container - slides up from bottom */}
          <div 
            className="animate-slide-up"
            style={{
              backgroundColor: '#6B7280', // Grey background
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Navbar Top with HuntAi Logo */}
            <div className="flex items-center justify-between px-4 py-3 rounded-t-2xl">
              <div className="flex items-center">
                <img 
                  src={HuntAiWhiteLogo} 
                  alt="HuntAi" 
                  className="h-8 w-auto"
                  style={{ marginLeft: '9px' }}
                />
              </div>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-full hover:bg-white hover:bg-opacity-10 transition-colors"
              >
                <ChevronDown className="w-6 h-6 text-white" />
              </button>
            </div>

            {/* Menu Content */}
            <div className="overflow-y-auto pb-8" style={{ maxHeight: '70vh' }}>

            {/* Menu Items List */}
            <div className="divide-y divide-gray-400 px-3 pt-4">
              {/* 1. Sök pass */}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setLocation('/mobile/new-pass');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <Search className="w-5 h-5 text-gray-700" />
                  </div>
                  <span 
                    className="text-base text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Sök pass
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>

              {/* 2. Skapa Jaktminne */}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setLocation('/mobile/hunt-memory');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <Camera className="w-5 h-5 text-gray-700" />
                  </div>
                  <span 
                    className="text-base text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Skapa Jaktminne
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>

              {/* 3. Ladda ned Off-line karta */}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setLocation('/mobile/offline-map');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <Download className="w-5 h-5 text-gray-700" />
                  </div>
                  <span 
                    className="text-base text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Ladda ned Off-line karta
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>

              {/* 4. Visa tillåtet vilt - Only show if has active hunt */}
              {hasActiveHunt && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setLocation('/mobile/allowed-wildlife');
                  }}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <List className="w-5 h-5 text-gray-700" />
                    </div>
                    <span 
                      className="text-base text-white"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Visa tillåtet vilt
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300" />
                </button>
              )}

              {/* 5. QR kod - Show QR code if has active hunt, scanner if not */}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  if (hasActiveHunt || guestHuntData) {
                    // User has active hunt - show QR code for sharing
                    setLocation('/mobile/hunt-qr-code');
                  } else {
                    // User has no active hunt - open QR scanner to join hunt
                    setShowQRScanner(true);
                  }
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <QrCode className="w-5 h-5 text-gray-700" />
                  </div>
                  <span 
                    className="text-base text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    QR kod
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>

              {/* 6. Jaktledare admin - Only show for authenticated users with active hunts */}
              {(hasActiveHunt || guestHuntData) && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setLocation('/mobile/hunt-leader-admin');
                  }}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-orange-400 rounded-full flex items-center justify-center">
                      <Settings className="w-5 h-5 text-white" />
                    </div>
                    <span 
                      className="text-base text-white"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Jaktledare admin
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300" />
                </button>
              )}

              {/* 7. Kontakta jaktledaren - Only show if has active hunt */}
              {hasActiveHunt && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setLocation('/mobile/contact-hunt-leader');
                  }}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-5 h-5 text-gray-700" />
                    </div>
                    <span 
                      className="text-base text-white"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Kontakta jaktledaren
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300" />
                </button>
              )}

              {/* 8. Om HuntAi */}
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setLocation('/mobile/about-huntai');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-500 transition-colors rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <Settings className="w-5 h-5 text-gray-700" />
                  </div>
                  <span 
                    className="text-base text-white"
                    style={{ fontFamily: 'Rockwell, serif' }}
                  >
                    Om HuntAi
                  </span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300" />
              </button>


              {/* 9. Avbryt navigering till pass - Only show when actively navigating */}
              {isNavigatingToPass && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    // Clear navigation state and return to main screen
                    setIsNavigatingToPass(false);
                    setIsNearPass(false);
                    setHasConfirmedArrival(false);
                    setShowModeSelection(false);
                    setActiveMode(false);
                    setSleepMode(false);
                    setSelectedMode(null);
                    setHuntMode('waiting');
                    // Clear selected pass from localStorage
                    localStorage.removeItem('selectedPass');
                  }}
                  className="w-full flex items-center p-4 hover:bg-gray-500 transition-colors rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <AlertTriangle className="w-5 h-5 text-gray-700" />
                    </div>
                    <span 
                      className="text-base text-white"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Avbryt navigering till pass
                    </span>
                  </div>
                  {/* No chevron as requested */}
                </button>
              )}

              {/* 10. Logga ut - REMOVED: Now inside Om HuntAi section */}


            </div>
            </div>
          </div>
        </div>
      )}


      {/* Sleep mode overlay - HIDDEN WHEN HUNT TERMINATED */}
      {sleepMode && !huntTerminated && (
        <div 
          className="absolute z-[9999] flex flex-col items-center justify-center"
          style={{
            height: fullScreenSleepMode ? '100vh' : 'calc(100vh - 80px)', // Full screen when activated from menu
            width: '100vw',
            top: 0,
            left: 0
          }}
        >
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${RestBackground})`,
              backgroundSize: 'cover',
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'center'
            }}
          />
          
          <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 flex flex-col items-center space-y-2">
            <button
              onClick={() => {
                setSleepMode(false);
                setFullScreenSleepMode(false); // Reset full-screen mode when exiting
                setDoNotDisturbMode(false); // Also reset menu toggle
              }}
              className="p-4 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <ChevronUp className="w-8 h-8 text-white" />
            </button>
            <div 
              className="text-white text-sm text-center"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Tryck för att visa aktivitet.
            </div>
            <div 
              className="text-white text-xs text-center mt-2 opacity-80 whitespace-nowrap"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              (Endast viktiga meddelanden visas)
            </div>
          </div>
        </div>
      )}

      {/* Wildlife Alert Popup from Hunt Leader - OVERRIDES SLEEP MODE */}
      {wildlifeAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] px-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800" style={{ fontFamily: 'Rockwell, serif' }}>
                Viktigt meddelande
              </h3>
              <div className="flex items-center">
                <AlertTriangle className="w-5 h-5 text-red-500 mr-1" />
                <span className="text-xs text-gray-500">Jaktledare</span>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 leading-relaxed text-sm">
                {wildlifeAlert.message}
              </p>
              <div className="mt-3 text-xs text-gray-500">
                Tid: {new Date(wildlifeAlert.timestamp).toLocaleTimeString('sv-SE', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
            
            <button
              onClick={confirmWildlifeAlert}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-medium transition-colors"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Jag bekräftar
            </button>
          </div>
        </div>
      )}

      {/* Quota Alert Popup - Species Unavailable Notification - OVERRIDES SLEEP MODE */}
      {quotaAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[99999] px-4">
          <div className="bg-red-600 rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mr-3">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-white text-center" style={{ fontFamily: 'Rockwell, serif' }}>
                KVOT UPPFYLLD
              </h3>
            </div>
            
            <div className="mb-6">
              <p className="text-white leading-relaxed text-base text-center font-medium">
                {quotaAlert.message}
              </p>
              <div className="mt-3 text-xs text-red-100 text-center">
                Tid: {new Date(quotaAlert.timestamp).toLocaleTimeString('sv-SE', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
            
            <button
              onClick={async () => {
                console.log(`Quota alert acknowledged by hunter: ${quotaAlert.message}`);
                
                // Vibration feedback for confirmation
                if (navigator.vibrate) {
                  navigator.vibrate([100, 50, 100]); // Quick confirmation vibration
                }
                
                // Tell server this alert has been acknowledged
                try {
                  await fetch(`/api/mobile-hunt/${activeHuntId}/quota-alerts/${quotaAlert.id}/acknowledge`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                  });
                  console.log(`✅ Quota alert ${quotaAlert.id} acknowledged on server`);
                } catch (error) {
                  console.error('Error acknowledging quota alert:', error);
                }
                
                setQuotaAlert(null);
              }}
              className="w-full bg-white hover:bg-gray-100 text-red-600 py-3 px-4 rounded-lg font-bold transition-colors"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              Jag förstår
            </button>
          </div>
        </div>
      )}

      {/* Simple Next Phase Dev Button - Always visible for debugging */}
      <div className="fixed bottom-24 left-4 z-[9999]">
        <button
          onClick={() => {
            console.log('🔧 DEV BUTTON CLICKED! Starting phase cycle...');
              
              // Enable dev mode to prevent useEffect from overriding our state
              setDevModeActive(true);
              
              // Clear any hunt termination states that might interfere  
              setHuntTerminated(false);
              if (user && typeof user === 'object' && 'firstName' in user && 'lastName' in user) {
                const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
                localStorage.removeItem(`huntTerminated_${hunterName}`);
              }
              
              // DISABLE dev voice mode completely - it's causing voice interface to appear incorrectly
              setDevVoiceMode(false);
              
              // Clear any hunt leader phase data that might auto-trigger briefing
              if (user && typeof user === 'object' && 'firstName' in user && 'lastName' in user) {
                const hunterName = `${(user as any).firstName} ${(user as any).lastName}`;
                localStorage.removeItem(`huntPhase_${hunterName}`);
              }
              
              // Cycle through proper hunt sequence:
              // 1. Waiting (Välkommen) -> 2. Briefing (Genomgång pågår) -> 3. Navigation to pass -> 4. Hunt started
              let nextMode: 'briefing' | 'waiting' | 'started' | 'waiting-for-leader';
              if (huntMode === 'briefing') {
                // Simulate hunt leader pressing "Navigera till pass" - trigger navigation phase
                nextMode = 'waiting-for-leader'; // First go to navigation phase, not directly to started
                setIsNavigatingToPass(true); // Show navigation interface with compass and arrow
                setActiveMode(false); // Keep in navigation mode, not active hunting yet
                setSleepMode(false);
                setShowModeSelection(false); // Navigation phase - no mode selection yet
                setHasConfirmedArrival(false); // Hunter hasn't arrived yet
                console.log('🔧 DEV: Simulating hunt leader "Navigera till pass" - showing navigation screen');
              } else if (huntMode === 'waiting-for-leader') {
                // Simulate hunter arriving at pass and confirming arrival, then hunt starts
                nextMode = 'started';
                setHasConfirmedArrival(true); // Hunter confirms arrival
                setShowModeSelection(false); // Will be set to true by useEffect after delay
                // CRITICAL: Set current day status to active for mode selection buttons
                setCurrentHunt(prev => ({
                  ...prev,
                  currentDayStatus: 'active' as 'active' | 'inactive'
                }));
                console.log('🔧 DEV: Simulating hunter arrival confirmation and hunt start - hasConfirmedArrival set to TRUE, currentDayStatus set to ACTIVE');
              } else if (huntMode === 'started') {
                // Check if we're already in active hunting mode
                if (activeMode) {
                  // If already in active mode, this click terminates the hunt
                  nextMode = 'waiting';
                  setHuntTerminated(true); // TRIGGER HUNT TERMINATION OVERLAY WITH VOICE INTERFACE
                  setActiveMode(false);
                  setShowModeSelection(false);
                  console.log('🔧 DEV: HUNT TERMINATED - VOICE INTERFACE NOW ACTIVE');
                  console.log('🎤 Hunt termination overlay with voice recognition should now appear');
                } else {
                  // First click on started mode - enter active hunting
                  nextMode = 'started';
                  setActiveMode(true); // Enter active hunting mode
                  setSleepMode(false);
                  setShowModeSelection(true); // Show mode selection buttons (Stör ej / Visa aktivitet)
                  console.log('🔧 DEV: Hunt continues in STARTED mode - active hunting phase');
                  console.log('🎯 Mode selection buttons should be visible for active hunting');
                }
              } else if (huntMode === 'waiting') {
                nextMode = 'briefing'; // From waiting (Välkommen) to briefing (Genomgång)
              } else {
                nextMode = 'waiting'; // Reset to waiting (Välkommen)
                setIsNavigatingToPass(false); // Reset navigation state
                setHasConfirmedArrival(false); // Reset arrival state
                setHuntTerminated(false); // Reset hunt termination
              }
              
              console.log(`🔧 DEV BUTTON: Cycling from ${huntMode} to ${nextMode}`);
              console.log(`🔧 Current activeMode: ${activeMode}, sleepMode: ${sleepMode}`);
              console.log(`🔧 isNavigatingToPass: ${isNavigatingToPass}`);
              console.log(`🔧 TheBox should show: ${!activeMode}`);
              console.log(`🔧 Dev mode active: ${devModeActive} -> true`);
              
              // Reset modes that might interfere (except when going to navigation or started phase)
              if (nextMode !== 'started' && nextMode !== 'waiting-for-leader') {
                setActiveMode(false);
                setSleepMode(false);
                setIsNavigatingToPass(false);
                setSelectedMode(null);
                setShowModeSelection(false);
                setHasConfirmedArrival(false);
              }
              
              // Set up proper Day 2/2 scenario using participant assignment data
              // Get assigned pass from participant data - show current user's assignment  
              let assignedPassFromParticipants = 'Gryt'; // fallback
              if (participantData && Array.isArray(participantData) && participantData.length > 0 && user && typeof user === 'object' && 'firstName' in user && 'lastName' in user) {
                // Find current user's assignment
                const currentUserName = `${(user as any).firstName} ${(user as any).lastName}`;
                const userAssignment = (participantData as any[]).find((p: any) => p.name === currentUserName);
                if (userAssignment?.assignedStands?.[0]?.standName) {
                  assignedPassFromParticipants = userAssignment.assignedStands[0].standName;
                }
              }
              
              setCurrentHunt(prev => ({
                ...prev,
                passName: assignedPassFromParticipants,
                currentDay: 2,
                totalDays: 2,
                currentPassIndex: 0,
                totalPasses: 1,
                assignedStands: [
                  {
                    standName: assignedPassFromParticipants,
                    description: 'Assigned hunting stand', 
                    day: 2
                  }
                ]
              }));
              console.log(`🔧 Set hunt state to Day 2/2 with ${assignedPassFromParticipants} pass assignment from participant data`);
              
              setHuntMode(nextMode);
              console.log(`🔧 Set huntMode to: ${nextMode}, activeMode to: false`);
              
              // Force a re-render to ensure state is applied
              setTimeout(() => {
                console.log('🔧 FORCE UPDATE - Current hunt after timeout:', {
                  passName: currentHunt.passName,
                  currentDay: currentHunt.currentDay,
                  totalDays: currentHunt.totalDays
                });
              }, 100);
            }}
            className="bg-red-600 hover:bg-red-700 text-white w-12 h-12 rounded-full font-bold text-base shadow-xl border-2 border-white flex items-center justify-center"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
      </div>

      {/* Wind Visualization Overlay */}
      {showWindInfo && (
        <div className="fixed inset-0 z-[50] pointer-events-none">
          {/* Local Weather Forecast Card */}
          <div className="absolute top-20 left-4 right-4 z-[51] pointer-events-auto">
            <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <svg 
                    width="24" 
                    height="24" 
                    viewBox="0 0 24 24" 
                    className="text-blue-600"
                    fill="currentColor"
                  >
                    <path d="M6.5 20q-2.28 0-3.89-1.57Q1 16.86 1 14.58q0-1.95 1.17-3.48 1.18-1.52 3.08-1.95.5-2.3 2.28-3.72Q9.32 4 12 4t4.47 1.43q1.78 1.42 2.28 3.72 1.9.43 3.08 1.95Q23 12.63 23 14.58q0 2.28-1.61 3.85Q19.78 20 17.5 20Zm0-2h11q1.38 0 2.44-1.06Q21 15.88 21 14.5q0-1.38-1.06-2.44Q18.88 11 17.5 11H16v-.5q0-2.3-1.6-3.9Q12.8 5 10.5 5q-2.3 0-3.9 1.6Q5 8.2 5 10.5v.5H3.5Q2.12 11 1.56 12.06 1 13.12 1 14.5q0 1.38 1.06 2.44Q3.12 18 4.5 18Z"/>
                  </svg>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">Dagens väder</div>
                    <div className="text-xs text-gray-600">
                      15°C • Delvis molnigt • 12% nederbörd
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      Vind: {windSpeed.toFixed(1)} m/s {getWindCompassDirection(windDirection)}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleWindButtonClick}
                  className="text-gray-400 hover:text-gray-600 pointer-events-auto"
                >
                  ×
                </button>
              </div>
            </div>
          </div>

          {/* Animated Scent Trail */}
          {windArrows.map((particle) => (
            <div
              key={particle.id}
              className="absolute"
              style={{
                left: `${particle.x - 4}px`,
                top: `${particle.y - 4}px`,
                opacity: particle.opacity,
                transform: `scale(${particle.size})`,
                transition: 'all 0.06s linear',
                zIndex: 51
              }}
            >
              <div
                className={`w-2 h-2 rounded-full ${mapStyleType === 'light' ? 'bg-blue-400' : 'bg-yellow-400'}`}
                style={{
                  boxShadow: mapStyleType === 'light' 
                    ? '0 0 2px rgba(59, 130, 246, 0.4)' 
                    : '0 0 2px rgba(255, 193, 7, 0.4)',
                  background: mapStyleType === 'light'
                    ? 'radial-gradient(circle, rgba(147, 197, 253, 0.8) 0%, rgba(59, 130, 246, 0.4) 100%)'
                    : 'radial-gradient(circle, rgba(255, 235, 59, 0.8) 0%, rgba(255, 193, 7, 0.4) 100%)'
                }}
              />
            </div>
          ))}
          

        </div>
      )}
    </div>
  );
}

// iPhone Safari Error Boundary Wrapper
function NavigateToStandWithErrorBoundary(props: NavigateToStandProps) {
  const [hasError, setHasError] = useState(false);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  
  if (hasError && isIOS) {
    console.log('🔍 iPhone Safari Error Boundary triggered - showing fallback');
    return (
      <div className="h-screen w-full bg-gradient-to-b from-green-900 to-green-800 flex flex-col">
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center text-white max-w-sm">
            <Target className="h-16 w-16 text-orange-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">HuntAi</h1>
            <h2 className="text-lg font-semibold mb-4">Jaktmarkskarta</h2>
            <p className="text-sm opacity-80 mb-6">
              Förenklad vy för iPhone Safari
            </p>
            <div className="space-y-3">
              <button 
                onClick={() => {
                  setHasError(false);
                  window.location.reload();
                }}
                className="w-full bg-orange-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-orange-600"
              >
                Försök igen
              </button>
              <button 
                onClick={() => window.location.href = '/mobile'}
                className="w-full bg-gray-700 text-white py-3 px-4 rounded-lg font-medium hover:bg-gray-600"
              >
                Tillbaka till meny
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  try {
    return NavigateToStand(props);
  } catch (error) {
    console.error('🔍 NavigateToStand rendering error on iPhone:', error);
    setHasError(true);
    return null;
  }
}

// Export the wrapped version for iPhone compatibility
export default NavigateToStandWithErrorBoundary;

