import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ShotDetectorProps {
  onShotDetected: (location: { lat: number; lng: number; timestamp: Date }) => void;
  isActive: boolean;
  onToggle: (active: boolean) => void;
}

interface ShotEvent {
  timestamp: Date;
  location: { lat: number; lng: number } | null;
  volume: number;
}

export default function ShotDetector({ onShotDetected, isActive, onToggle }: ShotDetectorProps) {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [microphone, setMicrophone] = useState<MediaStreamAudioSourceNode | null>(null);
  const [detectedShots, setDetectedShots] = useState<ShotEvent[]>([]);
  const [currentVolume, setCurrentVolume] = useState(0);
  const [threshold, setThreshold] = useState(0.8); // Threshold for shot detection (0-1)
  const animationFrameRef = useRef<number>();
  const lastShotTimeRef = useRef<number>(0);
  const { toast } = useToast();

  // Shot detection parameters
  const SHOT_COOLDOWN = 2000; // Minimum time between shots (ms)
  const VOLUME_SMOOTHING = 0.1; // For volume level smoothing

  useEffect(() => {
    if (isActive) {
      startListening();
    } else {
      stopListening();
    }

    return () => {
      stopListening();
    };
  }, [isActive]);

  const startListening = async () => {
    try {
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100
        } 
      });

      // Create audio context and analyser
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyserNode = audioCtx.createAnalyser();
      const microphoneNode = audioCtx.createMediaStreamSource(stream);

      // Configure analyser for shot detection
      analyserNode.fftSize = 2048;
      analyserNode.smoothingTimeConstant = 0.1;
      microphoneNode.connect(analyserNode);

      setAudioContext(audioCtx);
      setAnalyser(analyserNode);
      setMicrophone(microphoneNode);

      // Start monitoring
      monitorAudio(analyserNode);

      toast({
        title: "Skottdetektor aktiverad",
        description: "Appen lyssnar nu efter gevärsshot och registrerar automatiskt din position.",
      });

    } catch (error) {
      console.error('Error accessing microphone:', error);
      toast({
        title: "Mikrofonfel",
        description: "Kunde inte komma åt mikrofonen. Kontrollera behörigheter.",
        variant: "destructive",
      });
      onToggle(false);
    }
  };

  const stopListening = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    if (microphone && audioContext) {
      microphone.disconnect();
      audioContext.close();
    }

    setAudioContext(null);
    setAnalyser(null);
    setMicrophone(null);
    setCurrentVolume(0);
  };

  const monitorAudio = (analyserNode: AnalyserNode) => {
    const bufferLength = analyserNode.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const analyze = () => {
      analyserNode.getByteFrequencyData(dataArray);

      // Calculate volume level (RMS)
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i] * dataArray[i];
      }
      const rms = Math.sqrt(sum / bufferLength);
      const volume = rms / 255; // Normalize to 0-1

      // Smooth volume changes
      setCurrentVolume(prev => prev * (1 - VOLUME_SMOOTHING) + volume * VOLUME_SMOOTHING);

      // Detect shot if volume exceeds threshold
      const now = Date.now();
      if (volume > threshold && (now - lastShotTimeRef.current) > SHOT_COOLDOWN) {
        detectShot(volume);
        lastShotTimeRef.current = now;
      }

      animationFrameRef.current = requestAnimationFrame(analyze);
    };

    analyze();
  };

  const detectShot = async (volume: number) => {
    try {
      // Get current location
      const location = await getCurrentLocation();
      
      const shotEvent: ShotEvent = {
        timestamp: new Date(),
        location,
        volume
      };

      setDetectedShots(prev => [shotEvent, ...prev].slice(0, 10)); // Keep last 10 shots

      if (location) {
        onShotDetected({
          lat: location.lat,
          lng: location.lng,
          timestamp: shotEvent.timestamp
        });

        toast({
          title: "Skott detekterat!",
          description: `Position registrerad: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`,
        });
      } else {
        toast({
          title: "Skott detekterat!",
          description: "Kunde inte hämta GPS-position.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error handling shot detection:', error);
    }
  };

  const getCurrentLocation = (): Promise<{ lat: number; lng: number } | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 10000
        }
      );
    });
  };

  const getVolumeBarWidth = () => {
    return Math.min(currentVolume * 200, 100); // Scale for display
  };

  const getVolumeColor = () => {
    if (currentVolume > threshold) return 'bg-red-500';
    if (currentVolume > threshold * 0.7) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Automatisk skottdetektor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isActive ? <Mic className="h-4 w-4 text-green-500" /> : <MicOff className="h-4 w-4 text-gray-400" />}
            <span className="text-sm">
              {isActive ? 'Lyssnar efter skott...' : 'Avstängd'}
            </span>
          </div>
          <Button
            onClick={() => onToggle(!isActive)}
            variant={isActive ? "destructive" : "default"}
            size="sm"
          >
            {isActive ? 'Stäng av' : 'Aktivera'}
          </Button>
        </div>

        {isActive && (
          <>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Ljudnivå:</span>
                <span>{Math.round(currentVolume * 100)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-100 ${getVolumeColor()}`}
                  style={{ width: `${getVolumeBarWidth()}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>Tystnad</span>
                <span>Skottgräns: {Math.round(threshold * 100)}%</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Känslighet:</label>
              <input
                type="range"
                min="0.3"
                max="0.95"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-gray-500">
                Lägre värde = känsligare för svagare ljud
              </div>
            </div>
          </>
        )}

        {detectedShots.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium">Senaste skott:</h4>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {detectedShots.slice(0, 5).map((shot, index) => (
                <div key={index} className="flex items-center justify-between text-xs bg-gray-50 p-2 rounded">
                  <div className="flex flex-col">
                    <span className="font-medium">{shot.timestamp.toLocaleTimeString('sv-SE')}</span>
                    <span className="text-gray-500">{shot.timestamp.toLocaleDateString('sv-SE')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {Math.round(shot.volume * 100)}%
                    </Badge>
                    {shot.location ? (
                      <Badge variant="default" className="text-xs">
                        GPS ✓
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-xs">
                        Ingen GPS
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <p>• Håll telefonen nära dig när du skjuter</p>
          <p>• Funktionen fungerar bäst utomhus med tydliga skottljud</p>
          <p>• GPS-positionen registreras automatiskt vid varje skott</p>
        </div>
      </CardContent>
    </Card>
  );
}