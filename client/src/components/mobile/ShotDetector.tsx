import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';

interface ShotDetectorProps {
  isActive: boolean;
  onShotDetected: (timestamp: Date, audioLevel: number) => void;
  onToggle: (active: boolean) => void;
  hunterName?: string;
}

interface ShotEvent {
  timestamp: Date;
  audioLevel: number;
  duration: number;
}

export function ShotDetector({ isActive, onShotDetected, onToggle, hunterName }: ShotDetectorProps) {
  const [isListening, setIsListening] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [lastShotTime, setLastShotTime] = useState<Date | null>(null);
  const [permissionGranted, setPermissionGranted] = useState<boolean | null>(null);
  const [sensitivity, setSensitivity] = useState(75); // Default sensitivity level
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  
  // Shot detection parameters based on research
  const SHOT_THRESHOLD_BASE = 85; // Base threshold (adjustable by sensitivity)
  const SHOT_DURATION_MIN = 50; // Minimum shot duration in ms
  const SHOT_DURATION_MAX = 500; // Maximum shot duration in ms
  const COOLDOWN_PERIOD = 2000; // 2 seconds between shots
  const FREQUENCY_RANGE = { low: 100, high: 4000 }; // Hz range for gunshots
  
  // Calculate dynamic threshold based on sensitivity (50-100)
  const shotThreshold = SHOT_THRESHOLD_BASE + (sensitivity - 75) * 0.5;
  
  const requestMicrophonePermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          sampleRate: 44100
        } 
      });
      setPermissionGranted(true);
      return stream;
    } catch (error) {
      console.error('Microphone permission denied:', error);
      setPermissionGranted(false);
      return null;
    }
  }, []);

  const initializeAudioContext = useCallback(async () => {
    if (!isActive) return;
    
    try {
      // Create audio context
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Request microphone access
      const stream = await requestMicrophonePermission();
      if (!stream) return;
      
      streamRef.current = stream;
      
      // Create analyser node
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 2048;
      analyserRef.current.smoothingTimeConstant = 0.3;
      
      // Connect microphone to analyser
      microphoneRef.current = audioContextRef.current.createMediaStreamSource(stream);
      microphoneRef.current.connect(analyserRef.current);
      
      // Initialize data array
      dataArrayRef.current = new Uint8Array(analyserRef.current.frequencyBinCount);
      
      setIsListening(true);
      startAnalysis();
      
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
      setPermissionGranted(false);
    }
  }, [isActive, requestMicrophonePermission]);

  const stopAudioContext = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    
    analyserRef.current = null;
    microphoneRef.current = null;
    dataArrayRef.current = null;
    setIsListening(false);
    setAudioLevel(0);
  }, []);

  const analyzeAudio = useCallback(() => {
    if (!analyserRef.current || !dataArrayRef.current) return;
    
    // Get frequency data
    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    
    // Calculate average amplitude in gunshot frequency range
    const binSize = (audioContextRef.current?.sampleRate || 44100) / 2 / dataArrayRef.current.length;
    const lowBin = Math.floor(FREQUENCY_RANGE.low / binSize);
    const highBin = Math.floor(FREQUENCY_RANGE.high / binSize);
    
    let sum = 0;
    let count = 0;
    for (let i = lowBin; i < highBin && i < dataArrayRef.current.length; i++) {
      sum += dataArrayRef.current[i];
      count++;
    }
    
    const averageLevel = count > 0 ? sum / count : 0;
    setAudioLevel(averageLevel);
    
    // Check for shot detection
    checkForShot(averageLevel);
  }, [shotThreshold]);

  const checkForShot = useCallback((level: number) => {
    const now = new Date();
    
    // Check if we're in cooldown period
    if (lastShotTime && (now.getTime() - lastShotTime.getTime()) < COOLDOWN_PERIOD) {
      return;
    }
    
    // Check if level exceeds threshold
    if (level > shotThreshold) {
      console.log(`Shot detected! Level: ${level.toFixed(1)}, Threshold: ${shotThreshold.toFixed(1)}`);
      
      setLastShotTime(now);
      onShotDetected(now, level);
      
      // Visual feedback - brief flash
      document.body.style.backgroundColor = '#ef4444';
      setTimeout(() => {
        document.body.style.backgroundColor = '';
      }, 100);
    }
  }, [shotThreshold, lastShotTime, onShotDetected]);

  const startAnalysis = useCallback(() => {
    const analyze = () => {
      analyzeAudio();
      animationFrameRef.current = requestAnimationFrame(analyze);
    };
    analyze();
  }, [analyzeAudio]);

  // Effect to handle activation/deactivation
  useEffect(() => {
    if (isActive && permissionGranted !== false) {
      initializeAudioContext();
    } else {
      stopAudioContext();
    }
    
    return () => {
      stopAudioContext();
    };
  }, [isActive, initializeAudioContext, stopAudioContext, permissionGranted]);

  const handleToggle = async () => {
    if (!isActive && permissionGranted === null) {
      // First time - request permission
      const stream = await requestMicrophonePermission();
      if (stream) {
        stream.getTracks().forEach(track => track.stop()); // Stop immediately after permission check
        onToggle(true);
      }
    } else {
      onToggle(!isActive);
    }
  };

  return (
    <div className="bg-black bg-opacity-60 text-white rounded-lg p-4 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
          Skottdetektor
        </h3>
        <button
          onClick={handleToggle}
          className={`p-2 rounded-full transition-colors ${
            isActive 
              ? 'bg-green-600 hover:bg-green-700' 
              : 'bg-gray-600 hover:bg-gray-700'
          }`}
        >
          {isActive ? (
            <Mic className="w-4 h-4 text-white" />
          ) : (
            <MicOff className="w-4 h-4 text-white" />
          )}
        </button>
      </div>
      
      {permissionGranted === false && (
        <div className="text-red-400 text-xs mb-2">
          Mikrofontillstånd krävs för skottdetektering
        </div>
      )}
      
      {isActive && (
        <>
          {/* Audio level indicator */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span>Ljudnivå</span>
              <span>{audioLevel.toFixed(0)} dB</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-100 ${
                  audioLevel > shotThreshold ? 'bg-red-500' : 'bg-green-500'
                }`}
                style={{ width: `${Math.min(100, (audioLevel / 100) * 100)}%` }}
              />
            </div>
          </div>
          
          {/* Sensitivity control */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span>Känslighet</span>
              <span>{sensitivity}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="100"
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
          </div>
          
          {/* Status */}
          <div className="flex items-center text-xs">
            {isListening ? (
              <>
                <Volume2 className="w-3 h-3 mr-1 text-green-400" />
                <span className="text-green-400">Lyssnar efter skott...</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3 h-3 mr-1 text-gray-400" />
                <span className="text-gray-400">Inaktiv</span>
              </>
            )}
          </div>
          
          {lastShotTime && (
            <div className="text-xs text-orange-400 mt-2">
              Senaste skott: {lastShotTime.toLocaleTimeString('sv-SE')}
            </div>
          )}
        </>
      )}
      
      {!isActive && (
        <div className="text-xs text-gray-400">
          Tryck för att aktivera skottdetektering.
          <br />
          <span className="text-yellow-400">Observera:</span> Mikrofonen aktiveras endast när du väljer detta.
        </div>
      )}
    </div>
  );
}