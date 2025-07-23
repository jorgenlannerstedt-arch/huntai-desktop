import { useState, useEffect, useCallback } from 'react';
import { Target, Radio, Users, AlertTriangle, Crosshair, Clock, MapPin, Wind } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ActiveHuntModeProps {
  userLocation: { lat: number; lng: number } | null;
  passName: string;
  userName: string;
  huntName: string;
  windDirection: number;
  windSpeed: number;
  onShotDetected: (position: { lat: number; lng: number }) => void;
  onRadioCall: (message: string) => void;
  onEmergency: () => void;
}

interface ShotSession {
  id: string;
  timestamp: Date;
  shotPosition: { lat: number; lng: number };
  gamePosition?: { lat: number; lng: number };
  notes?: string;
  animalType?: string;
}

export default function ActiveHuntMode({
  userLocation,
  passName,
  userName,
  huntName,
  windDirection,
  windSpeed,
  onShotDetected,
  onRadioCall,
  onEmergency
}: ActiveHuntModeProps) {
  const [shotSessions, setShotSessions] = useState<ShotSession[]>([]);
  const [showShotDialog, setShowShotDialog] = useState(false);
  const [showRadioPanel, setShowRadioPanel] = useState(false);
  const [huntStartTime] = useState(new Date());
  const [currentShotPosition, setCurrentShotPosition] = useState<{ lat: number; lng: number } | null>(null);

  // Shot detection - using device motion/sound detection
  useEffect(() => {
    let motionHandler: ((event: DeviceMotionEvent) => void) | null = null;

    const startShotDetection = () => {
      motionHandler = (event: DeviceMotionEvent) => {
        if (event.acceleration) {
          const totalAcceleration = Math.sqrt(
            (event.acceleration.x || 0) ** 2 +
            (event.acceleration.y || 0) ** 2 +
            (event.acceleration.z || 0) ** 2
          );

          // Detect sharp acceleration spike (potential gunshot recoil)
          if (totalAcceleration > 25 && userLocation) {
            console.log('Shot detected via motion sensor');
            handleShotDetected();
          }
        }
      };

      // Request permission for iOS 13+
      if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        (DeviceMotionEvent as any).requestPermission()
          .then((response: string) => {
            if (response === 'granted') {
              window.addEventListener('devicemotion', motionHandler!);
              console.log('✅ Shot detection enabled');
            }
          })
          .catch((error: any) => {
            console.warn('Shot detection permission denied:', error);
          });
      } else {
        window.addEventListener('devicemotion', motionHandler!);
        console.log('✅ Shot detection enabled (no permission required)');
      }
    };

    startShotDetection();

    return () => {
      if (motionHandler) {
        window.removeEventListener('devicemotion', motionHandler);
      }
    };
  }, [userLocation]);

  const handleShotDetected = useCallback(() => {
    if (!userLocation) return;

    setCurrentShotPosition(userLocation);
    setShowShotDialog(true);
    onShotDetected(userLocation);
  }, [userLocation, onShotDetected]);

  const confirmShot = (animalType?: string, notes?: string) => {
    if (!currentShotPosition) return;

    const newSession: ShotSession = {
      id: Date.now().toString(),
      timestamp: new Date(),
      shotPosition: currentShotPosition,
      animalType,
      notes
    };

    setShotSessions(prev => [...prev, newSession]);
    setShowShotDialog(false);
    setCurrentShotPosition(null);

    // Send radio notification to other hunters
    onRadioCall(`Skott avlossat vid ${passName} - ${userName}`);
  };

  const recordGamePosition = (sessionId: string) => {
    if (!userLocation) return;

    setShotSessions(prev => prev.map(session => 
      session.id === sessionId 
        ? { ...session, gamePosition: userLocation }
        : session
    ));

    onRadioCall(`Vilt funnet vid ${passName} - ${userName}`);
  };

  const getHuntDuration = () => {
    const duration = Date.now() - huntStartTime.getTime();
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute top-0 left-0 right-0 z-50">
      {/* Active Hunt Status Bar */}
      <div className="bg-green-600 text-white px-4 py-2 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Target className="w-5 h-5" />
          <span className="font-bold">AKTIV JAKT</span>
          <Clock className="w-4 h-4 ml-2" />
          <span className="text-sm">{getHuntDuration()}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Wind className="w-4 h-4" />
          <span className="text-sm">{windSpeed}m/s {windDirection}°</span>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="bg-black bg-opacity-70 px-4 py-2 flex items-center justify-between">
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            className="bg-orange-500 hover:bg-orange-600 text-white border-orange-500"
            onClick={() => setShowShotDialog(true)}
          >
            <Crosshair className="w-4 h-4 mr-1" />
            Skott
          </Button>
          
          <Button
            size="sm"
            variant="outline"
            className="bg-blue-500 hover:bg-blue-600 text-white border-blue-500"
            onClick={() => setShowRadioPanel(true)}
          >
            <Radio className="w-4 h-4 mr-1" />
            Radio
          </Button>
        </div>

        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            className="bg-gray-500 hover:bg-gray-600 text-white border-gray-500"
          >
            <Users className="w-4 h-4 mr-1" />
            Jaktlag
          </Button>
          
          <Button
            size="sm"
            variant="outline"
            className="bg-red-500 hover:bg-red-600 text-white border-red-500"
            onClick={onEmergency}
          >
            <AlertTriangle className="w-4 h-4 mr-1" />
            Nöd
          </Button>
        </div>
      </div>

      {/* Shot Sessions Summary */}
      {shotSessions.length > 0 && (
        <div className="bg-black bg-opacity-60 text-white px-4 py-2">
          <div className="text-sm">
            <Target className="w-4 h-4 inline mr-1" />
            {shotSessions.length} skott registrerade
            {shotSessions.filter(s => s.gamePosition).length > 0 && (
              <span className="ml-2">
                <MapPin className="w-4 h-4 inline mr-1" />
                {shotSessions.filter(s => s.gamePosition).length} vilt funnet
              </span>
            )}
          </div>
        </div>
      )}

      {/* Shot Detection Dialog */}
      {showShotDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[1000]">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <div className="text-center mb-4">
              <Target className="w-12 h-12 text-orange-500 mx-auto mb-2" />
              <h3 className="text-lg font-bold">Skott detekterat</h3>
              <p className="text-gray-600">Bekräfta skott vid {passName}</p>
            </div>
            
            <div className="space-y-3">
              <select className="w-full p-2 border rounded">
                <option value="">Välj vilttyp (valfritt)</option>
                <option value="alg">Älg</option>
                <option value="vildsvin">Vildsvin</option>
                <option value="roe">Rådjur</option>
                <option value="hare">Hare</option>
                <option value="bird">Fågel</option>
              </select>
              
              <textarea 
                placeholder="Noteringar (valfritt)"
                className="w-full p-2 border rounded h-20 resize-none"
              />
              
              <div className="flex space-x-2">
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => confirmShot()}
                >
                  Bekräfta skott
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowShotDialog(false)}
                >
                  Avbryt
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Radio Panel */}
      {showRadioPanel && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[1000]">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <div className="text-center mb-4">
              <Radio className="w-12 h-12 text-blue-500 mx-auto mb-2" />
              <h3 className="text-lg font-bold">Radiokommunikation</h3>
            </div>
            
            <div className="space-y-3">
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  onRadioCall(`${userName} vid ${passName} - Allt klart`);
                  setShowRadioPanel(false);
                }}
              >
                Rapport: Allt klart
              </Button>
              
              <Button
                className="w-full bg-yellow-600 hover:bg-yellow-700"
                onClick={() => {
                  onRadioCall(`${userName} vid ${passName} - Vilt observerat`);
                  setShowRadioPanel(false);
                }}
              >
                Rapport: Vilt observerat
              </Button>
              
              <Button
                className="w-full bg-orange-600 hover:bg-orange-700"
                onClick={() => {
                  onRadioCall(`${userName} vid ${passName} - Behöver assistans`);
                  setShowRadioPanel(false);
                }}
              >
                Begär assistans
              </Button>
              
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setShowRadioPanel(false)}
              >
                Stäng radio
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}