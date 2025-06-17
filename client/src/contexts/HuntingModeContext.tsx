import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface HuntingPosition {
  id: string;
  type: 'shot' | 'game';
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number;
  sequenceNumber: number;
}

interface HuntingModeContextType {
  isHuntingMode: boolean;
  toggleHuntingMode: () => void;
  positions: HuntingPosition[];
  addPosition: (type: 'shot' | 'game') => Promise<void>;
  clearPositions: () => void;
  removePosition: (id: string) => void;
  isLocationEnabled: boolean;
  locationError: string | null;
}

const HuntingModeContext = createContext<HuntingModeContextType | undefined>(undefined);

export const useHuntingMode = () => {
  const context = useContext(HuntingModeContext);
  if (!context) {
    throw new Error('useHuntingMode must be used within a HuntingModeProvider');
  }
  return context;
};

interface HuntingModeProviderProps {
  children: ReactNode;
}

export const HuntingModeProvider = ({ children }: HuntingModeProviderProps) => {
  const [isHuntingMode, setIsHuntingMode] = useState(false);
  const [positions, setPositions] = useState<HuntingPosition[]>([]);
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [sequenceCounter, setSequenceCounter] = useState(1);

  // Check geolocation availability on mount
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setIsLocationEnabled(true);
          setLocationError(null);
        },
        (error) => {
          setIsLocationEnabled(false);
          switch (error.code) {
            case error.PERMISSION_DENIED:
              setLocationError('GPS-åtkomst nekad. Aktivera platsdelning för att använda jaktläge.');
              break;
            case error.POSITION_UNAVAILABLE:
              setLocationError('GPS-position otillgänglig.');
              break;
            case error.TIMEOUT:
              setLocationError('GPS-timeout. Försök igen.');
              break;
            default:
              setLocationError('GPS-fel uppstod.');
              break;
          }
        },
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      setLocationError('GPS stöds inte i denna webbläsare.');
    }
  }, []);

  const getCurrentPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000 // 1 minute
        }
      );
    });
  };

  const addPosition = async (type: 'shot' | 'game') => {
    try {
      const position = await getCurrentPosition();
      
      const newPosition: HuntingPosition = {
        id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        timestamp: new Date(),
        accuracy: position.coords.accuracy,
        sequenceNumber: sequenceCounter
      };

      setPositions(prev => [...prev, newPosition]);
      setSequenceCounter(prev => prev + 1);
    } catch (error) {
      console.error('Error getting position:', error);
      throw error;
    }
  };

  const toggleHuntingMode = () => {
    setIsHuntingMode(prev => !prev);
    if (isHuntingMode) {
      // When turning off hunting mode, keep positions for potential use
      // They will be cleared when user explicitly clears them or creates a hunt
    }
  };

  const clearPositions = () => {
    setPositions([]);
    setSequenceCounter(1);
  };

  const removePosition = (id: string) => {
    setPositions(prev => prev.filter(pos => pos.id !== id));
  };

  const value = {
    isHuntingMode,
    toggleHuntingMode,
    positions,
    addPosition,
    clearPositions,
    removePosition,
    isLocationEnabled,
    locationError
  };

  return (
    <HuntingModeContext.Provider value={value}>
      {children}
    </HuntingModeContext.Provider>
  );
};