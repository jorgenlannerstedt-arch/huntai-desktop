import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, MapPin, Mountain, Sun, Satellite, MessageCircle, Target, AlertTriangle, Volume2, Plus, Camera, Download, List, Moon as MoonIcon, QrCode, Settings, Speaker, Ear, Headphones, Radio, Zap, WifiOff, Search } from 'lucide-react';
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import mapboxgl from 'mapbox-gl';
import MapboxHuntingMap from './MapboxHuntingMap';
import TheBox from './TheBox';
import { GPSLockedCompass } from './GPSLockedCompass';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';
import MenuLogo from '@assets/Figma/hbResurs 3.svg';
import CammoBackground from '@assets/Figma/cammoResurs 1.svg';
import RestBackground from '@assets/Figma/rest.jpg';
import EndBackground from '@assets/Figma/end.jpg';
import WarHornSound from '@assets/Figma/WAR HORN 4.wav';
import DogTrackingOverlay from './DogTrackingOverlay';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

interface ActiveHuntData {
  id: string;
  name: string;
  currentSat: number;
  totalSats: number;
  assignedPass: string;
}

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  console.log('🔧 NavigateToStand component starting to render');
  
  // State management
  const [, setLocation] = useLocation();
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [deviceHeading, setDeviceHeading] = useState(0);
  const [mapInstance, setMapInstance] = useState<mapboxgl.Map | null>(null);
  const [showTextLabels, setShowTextLabels] = useState(true);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const lastOrientationUpdate = useRef<number>(0);
  
  const [mapStyleType, setMapStyleType] = useState<'light' | 'outdoors' | 'satellite'>('light');
  const [isNavigatingToPass, setIsNavigatingToPass] = useState(false);
  const [huntMode, setHuntMode] = useState<'briefing' | 'waiting' | 'started' | 'waiting-for-leader'>('waiting');
  const [devModeActive, setDevModeActive] = useState(false);
  const [selectedMode, setSelectedMode] = useState<'sleep' | 'active' | null>(null);
  const [activeMode, setActiveMode] = useState(false);
  const [sleepMode, setSleepMode] = useState(false);
  const [distanceToPass, setDistanceToPass] = useState<number>(0);
  const [directionToPass, setDirectionToPass] = useState<number>(0);
  const [targetPassLocation, setTargetPassLocation] = useState<{lat: number; lng: number} | null>(null);
  const [compassPermissionNeeded, setCompassPermissionNeeded] = useState(false);
  const [simulateNearPass, setSimulateNearPass] = useState(false);
  const [isNearPass, setIsNearPass] = useState(false);
  const [hasConfirmedArrival, setHasConfirmedArrival] = useState(false);
  const [showModeSelection, setShowModeSelection] = useState(false);
  const [hasSetInitialBounds, setHasSetInitialBounds] = useState(false);
  const [nearbyHundforare, setNearbyHundforare] = useState<string[]>([]);
  const [showSafetyWarning, setShowSafetyWarning] = useState(false);
  const [warningManuallyDismissed, setWarningManuallyDismissed] = useState(false);

  const [shotMessage, setShotMessage] = useState<string>('');
  const [shotFromOther, setShotFromOther] = useState<{hunterName: string, pass: string, animalType: string, preyDown: boolean | null} | null>(null);
  const [shotFromSelf, setShotFromSelf] = useState<boolean>(false);
  const [selectedPrey, setSelectedPrey] = useState<string>('');
  const [showSavedMessage, setShowSavedMessage] = useState(false);
  const [showShotMissConfirmation, setShowShotMissConfirmation] = useState(false);
  const [showDogTracking, setShowDogTracking] = useState(false);
  const [huntTerminated, setHuntTerminated] = useState(false);
  const [huntStartTime, setHuntStartTime] = useState<Date | null>(null);
  const [huntDurationMinutes, setHuntDurationMinutes] = useState<number>(0);
  const [targetPassName, setTargetPassName] = useState<string | null>(null);
  const [gatheringLocation, setGatheringLocation] = useState<string>('');
  
  // Wildlife alert state for hunt leader notifications
  const [wildlifeAlert, setWildlifeAlert] = useState<{
    id: string;
    message: string;
    species: string;
    timestamp: string;
    type: string;
  } | null>(null);

  // Real hunt data from API - no more hardcoded data
  const { data: activeHunt, isLoading: huntLoading, error: huntError } = useQuery<ActiveHuntData>({
    queryKey: ['/api/active-hunt'],
    enabled: true,
    retry: 1,
    staleTime: 5000
  });

  const { data: userProfile, isLoading: userLoading, error: userError } = useQuery<UserProfile>({
    queryKey: ['/api/auth/user'],
    enabled: true,
    retry: 1,
    staleTime: 5000
  });

  // Calculate hunt info from real data
  const currentHunt = useMemo(() => {
    if (!activeHunt || !userProfile) return null;
    
    return {
      name: activeHunt.name || "Jakt",
      userName: `${userProfile.firstName} ${userProfile.lastName}`,
      currentSat: activeHunt.currentSat || 1,
      totalSats: activeHunt.totalSats || 2,
      passName: activeHunt.assignedPass || "Pass"
    };
  }, [activeHunt, userProfile]);

  // GPS and navigation functions
  const findMyLocation = useCallback(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(newLocation);
          
          if (mapInstance) {
            mapInstance.easeTo({
              center: [newLocation.lng, newLocation.lat],
              zoom: 16,
              duration: 1000
            });
          }
        },
        (error) => {
          console.error('GPS error:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    }
  }, [mapInstance]);

  // Initialize GPS on component mount
  useEffect(() => {
    findMyLocation();
  }, [findMyLocation]);

  // Hunt phase listener - checks localStorage for hunt leader phase updates
  useEffect(() => {
    const checkForHuntPhase = () => {
      const hunterName = `${userProfile?.firstName} ${userProfile?.lastName}`;
      if (!hunterName || hunterName === 'undefined undefined') return;
      
      const phaseKey = `huntPhase_${hunterName}`;
      const phaseData = localStorage.getItem(phaseKey);
      
      if (phaseData) {
        try {
          const phase = JSON.parse(phaseData);
          console.log('🔄 Hunt phase update received:', phase);
          
          // Update hunt mode based on phase
          switch (phase.huntStatus) {
            case 'waiting':
              setHuntMode('waiting');
              setShowModeSelection(false);
              break;
            case 'genomgang':
              setHuntMode('briefing');
              setShowModeSelection(false);
              break;
            case 'navigera':
              setHuntMode('waiting-for-leader');
              setShowModeSelection(false);
              break;
            case 'active':
              setHuntMode('started');
              // Show mode selection after hunt starts
              setShowModeSelection(true);
              setIsNavigatingToPass(true);
              break;
            case 'ended':
              setHuntMode('waiting');
              setShowModeSelection(false);
              break;
          }
        } catch (error) {
          console.error('Error parsing hunt phase:', error);
        }
      }
    };

    // Check immediately if user profile is available
    if (userProfile) {
      checkForHuntPhase();
    }

    // Listen for storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key?.startsWith('huntPhase_') && userProfile) {
        checkForHuntPhase();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also check periodically
    const interval = setInterval(checkForHuntPhase, 2000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [userProfile]);

  // Handle hunt mode changes
  const handleModeSelection = (mode: 'sleep' | 'active') => {
    setSelectedMode(mode);
    if (mode === 'sleep') {
      setSleepMode(true);
      setActiveMode(false);
    } else {
      setSleepMode(false);
      setActiveMode(true);
    }
    setShowModeSelection(false);
  };

  // Handle arrival confirmation
  const handleConfirmArrival = () => {
    setHasConfirmedArrival(true);
    setShowModeSelection(true);
    
    // Trigger vibration for arrival confirmation
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
  };

  // Handle authentication errors - redirect to login
  if (userError && userError.message?.includes('401') || huntError && huntError.message?.includes('401')) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-center">
          <p className="text-orange-400 mb-4">Du måste logga in för att komma åt jakten</p>
          <button 
            onClick={() => window.location.href = '/mobile-app'} 
            className="bg-orange-600 text-white px-6 py-3 rounded-lg font-medium"
          >
            Gå till inloggning
          </button>
        </div>
      </div>
    );
  }

  // Loading state
  if ((huntLoading || userLoading)) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Laddar jaktinformation...</p>
        </div>
      </div>
    );
  }

  // No hunt data available
  if (!currentHunt) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-center">
          <p className="text-orange-400 mb-4">Ingen aktiv jakt hittades</p>
          <button 
            onClick={() => window.location.href = '/mobile-app'} 
            className="bg-orange-600 text-white px-6 py-3 rounded-lg font-medium"
          >
            Tillbaka till meny
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      {/* Main map container */}
      <div className="absolute inset-0">
        <MapboxHuntingMap
          userLocation={userLocation}
          onMapLoad={setMapInstance}
          mapStyleType={mapStyleType}
          showTextLabels={showTextLabels}
          isNavigatingToPass={isNavigatingToPass}
          huntMode={huntMode}
          onLocationUpdate={setUserLocation}
          targetPassLocation={targetPassLocation}
          onDistanceUpdate={setDistanceToPass}
          onDirectionUpdate={setDirectionToPass}
        />
      </div>

      {/* GPS Compass overlay */}
      {userLocation && mapInstance && (
        <GPSLockedCompass
          userLocation={userLocation}
          deviceHeading={deviceHeading}
          mapInstance={mapInstance}
          showRings={true}
        />
      )}

      {/* Top status bar */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-black bg-opacity-50 text-white p-4">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">{currentHunt.name}</h1>
            <p className="text-sm opacity-75">{currentHunt.userName} - {currentHunt.passName}</p>
          </div>
          <div className="text-right">
            <p className="text-sm">Såt {currentHunt.currentSat}/{currentHunt.totalSats}</p>
            {isOffline && (
              <p className="text-xs text-orange-400">Offline-läge</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 z-20 p-4">
        <div className="flex justify-between items-center mb-4">
          {/* Style toggle */}
          <button
            onClick={() => setMapStyleType(prev => 
              prev === 'light' ? 'outdoors' : prev === 'outdoors' ? 'satellite' : 'light'
            )}
            className="bg-black bg-opacity-50 text-white p-3 rounded-full"
          >
            {mapStyleType === 'satellite' ? <Satellite className="w-6 h-6" /> : <MapPin className="w-6 h-6" />}
          </button>

          {/* Center on user */}
          <button
            onClick={findMyLocation}
            className="bg-blue-500 text-white p-3 rounded-full"
          >
            <Target className="w-6 h-6" />
          </button>

          {/* Toggle labels */}
          <button
            onClick={() => setShowTextLabels(!showTextLabels)}
            className="bg-black bg-opacity-50 text-white p-3 rounded-full"
          >
            {showTextLabels ? <Eye className="w-6 h-6" /> : <EyeOff className="w-6 h-6" />}
          </button>

          {/* Menu */}
          <button
            onClick={onMenuOpen}
            className="bg-black bg-opacity-50 text-white p-3 rounded-full"
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>

        {/* Mode selection - only show when hunt has started and user hasn't selected mode yet */}
        {huntMode === 'started' && !selectedMode && showModeSelection && (
          <div className="bg-black bg-opacity-75 rounded-lg p-4 mb-4">
            <p className="text-white text-center mb-3">Jakten har startat - Välj läge:</p>
            <div className="flex gap-3">
              <button
                onClick={() => handleModeSelection('sleep')}
                className="flex-1 bg-gray-600 text-white py-3 rounded-lg flex items-center justify-center gap-2"
              >
                <MoonIcon className="w-5 h-5" />
                Stör ej
              </button>
              <button
                onClick={() => handleModeSelection('active')}
                className="flex-1 bg-green-600 text-white py-3 rounded-lg flex items-center justify-center gap-2"
              >
                <Zap className="w-5 h-5" />
                Visa aktivitet
              </button>
            </div>
          </div>
        )}

        {/* Distance indicator */}
        {isNavigatingToPass && distanceToPass > 0 && (
          <div className="bg-blue-500 bg-opacity-90 rounded-lg p-3 mb-4">
            <div className="flex items-center justify-between text-white">
              <span className="text-sm">Avstånd till pass:</span>
              <span className="font-bold">{Math.round(distanceToPass)}m</span>
            </div>
          </div>
        )}
      </div>

      {/* TheBox overlay for hunt management */}
      {currentHunt && (
        <TheBox
          huntName={currentHunt.name}
          passName={currentHunt.passName}
          userName={currentHunt.userName}
          distanceToPass={distanceToPass}
          isNavigatingToPass={isNavigatingToPass}
          onNavigateToPass={() => setIsNavigatingToPass(true)}
          huntMode={huntMode}
          selectedMode={selectedMode}
          onModeSelect={handleModeSelection}
          currentDay={1}
          totalDays={1}
          currentSat={currentHunt.currentSat}
          totalSats={currentHunt.totalSats}
          hasConfirmedArrival={hasConfirmedArrival}
          isNearPass={isNearPass}
          onConfirmArrival={handleConfirmArrival}
          showModeSelection={showModeSelection}
          currentDayStatus="active"
        />
      )}

      {/* Wildlife alert popup */}
      {wildlifeAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Varning från jaktledare
              </h3>
              <AlertTriangle className="w-6 h-6 text-orange-500" />
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 leading-relaxed text-sm">
                {wildlifeAlert.message}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Art: {wildlifeAlert.species}
              </p>
            </div>
            
            <button
              onClick={() => {
                setWildlifeAlert(null);
                // Remove from localStorage
                localStorage.removeItem(`wildlifeAlert_${userProfile?.firstName} ${userProfile?.lastName}`);
              }}
              className="w-full bg-orange-500 text-white py-3 rounded-lg font-medium hover:bg-orange-600 transition-colors"
            >
              Bekräfta varning
            </button>
          </div>
        </div>
      )}

      {/* Dog tracking overlay */}
      {showDogTracking && (
        <DogTrackingOverlay
          huntId={activeHunt?.id || 'fallback-hunt'}
        />
      )}
    </div>
  );
}