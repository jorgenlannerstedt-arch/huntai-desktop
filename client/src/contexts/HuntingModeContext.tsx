import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface HuntingPosition {
  id: string;
  type: 'shot' | 'game';
  latitude: number;
  longitude: number;
  timestamp: Date;
  accuracy?: number;
}

export interface ShotSession {
  id: string;
  sessionNumber: number;
  shotPosition?: HuntingPosition;
  gamePosition?: HuntingPosition;
  timestamp: Date;
}

interface HuntingModeContextType {
  shotSessions: ShotSession[];
  createShotSession: () => Promise<string>;
  addPositionToSession: (sessionId: string, type: 'shot' | 'game') => Promise<void>;
  clearAllSessions: () => void;
  removeSession: (sessionId: string) => void;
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
  // Load initial state from localStorage
  const [shotSessions, setShotSessions] = useState<ShotSession[]>(() => {
    try {
      const saved = localStorage.getItem('huntbase-shot-sessions');
      return saved ? JSON.parse(saved).map((session: any) => ({
        ...session,
        timestamp: new Date(session.timestamp),
        shotPosition: session.shotPosition ? {
          ...session.shotPosition,
          timestamp: new Date(session.shotPosition.timestamp)
        } : undefined,
        gamePosition: session.gamePosition ? {
          ...session.gamePosition,
          timestamp: new Date(session.gamePosition.timestamp)
        } : undefined
      })) : [];
    } catch {
      return [];
    }
  });
  
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  
  const [sessionCounter, setSessionCounter] = useState(() => {
    try {
      const saved = localStorage.getItem('huntbase-session-counter');
      return saved ? parseInt(saved, 10) : 1;
    } catch {
      return 1;
    }
  });

  // Save to localStorage whenever shotSessions change
  useEffect(() => {
    localStorage.setItem('huntbase-shot-sessions', JSON.stringify(shotSessions));
  }, [shotSessions]);

  // Save to localStorage whenever sessionCounter changes
  useEffect(() => {
    localStorage.setItem('huntbase-session-counter', sessionCounter.toString());
  }, [sessionCounter]);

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
          // Cross-platform error handling
          switch (error.code) {
            case error.PERMISSION_DENIED:
              setLocationError('GPS-åtkomst nekad. Aktivera platsdelning för att använda skottfunktion.');
              break;
            case error.POSITION_UNAVAILABLE:
              setLocationError('GPS-position otillgänglig. Kontrollera GPS-inställningar.');
              break;
            case error.TIMEOUT:
              setLocationError('GPS-timeout. Försök igen.');
              break;
            default:
              setLocationError('GPS-fel uppstod.');
              break;
          }
        },
        { 
          timeout: 20000, // 20 seconds for both iOS and Android
          enableHighAccuracy: true,
          maximumAge: 300000 // 5 minutes cache
        }
      );
    } else {
      setLocationError('GPS stöds inte i denna webbläsare.');
    }
  }, []);

  const getCurrentPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported on this device'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve,
        (error) => {
          // Cross-platform error handling
          let errorMessage = 'Location access failed';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Enable location access in browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location data unavailable. Check GPS settings.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timeout. Try again.';
              break;
          }
          reject(new Error(errorMessage));
        },
        {
          enableHighAccuracy: true,
          timeout: 20000, // 20 seconds for both iOS and Android
          maximumAge: 300000 // 5 minutes cache
        }
      );
    });
  };

  const createShotSession = async (): Promise<string> => {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newSession: ShotSession = {
      id: sessionId,
      sessionNumber: sessionCounter,
      timestamp: new Date()
    };

    console.log('Creating shot session:', newSession);
    setShotSessions(prev => {
      const updated = [...prev, newSession];
      console.log('Updated shotSessions:', updated);
      return updated;
    });
    setSessionCounter(prev => prev + 1);
    return sessionId;
  };

  const addPositionToSession = async (sessionId: string, type: 'shot' | 'game') => {
    try {
      const position = await getCurrentPosition();
      
      const newPosition: HuntingPosition = {
        id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        timestamp: new Date(),
        accuracy: position.coords.accuracy
      };

      setShotSessions(prev => prev.map(session => {
        if (session.id === sessionId) {
          return {
            ...session,
            [type === 'shot' ? 'shotPosition' : 'gamePosition']: newPosition
          };
        }
        return session;
      }));
    } catch (error) {
      console.error('Error getting position:', error);
      throw error;
    }
  };

  const clearAllSessions = () => {
    setShotSessions([]);
    setSessionCounter(1);
    localStorage.removeItem('huntbase-shot-sessions');
    localStorage.removeItem('huntbase-session-counter');
  };

  const removeSession = (sessionId: string) => {
    setShotSessions(prev => prev.filter(session => session.id !== sessionId));
  };

  const value = {
    shotSessions,
    createShotSession,
    addPositionToSession,
    clearAllSessions,
    removeSession,
    isLocationEnabled,
    locationError
  };

  return (
    <HuntingModeContext.Provider value={value}>
      {children}
    </HuntingModeContext.Provider>
  );
};