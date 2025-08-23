import { ChevronDown, ChevronUp, Moon, Activity, Navigation, Mic, MicOff } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';


interface TheBoxProps {
  huntName: string;
  passName: string;
  userName: string;
  distanceToPass: number;
  isNavigatingToPass: boolean;
  onNavigateToPass: () => void;
  huntMode: 'briefing' | 'waiting' | 'started' | 'waiting-for-leader';
  selectedMode: 'sleep' | 'active' | null;
  onModeSelect: (mode: 'sleep' | 'active') => void;
  currentDay: number;
  totalDays: number;
  currentSat: number;
  totalSats: number;
  hasConfirmedArrival?: boolean;
  isNearPass?: boolean;
  onConfirmArrival?: () => void;
  showModeSelection?: boolean;
  isStartingNewDay?: boolean;
  isFinalDayComplete?: boolean;
  huntingDayStatus?: {[dayIndex: number]: 'active' | 'inactive'};
  currentDayStatus?: 'active' | 'inactive';
  currentDayMeetingPoint?: string;
  currentDayNavigationUrl?: string;
  currentDayTime?: string;
  nextPass?: { standName: string; description: string; isNextDay?: boolean } | null;
  firstEventMeetingPoint?: string;
  firstEventNavigationUrl?: string;
  huntTerminated?: boolean;
  devVoiceMode?: boolean;
}

export default function TheBox({
  huntName,
  passName,
  userName,
  distanceToPass,
  isNavigatingToPass,
  onNavigateToPass,
  huntMode,
  selectedMode,
  onModeSelect,
  currentDay,
  totalDays,
  currentSat,
  totalSats,
  hasConfirmedArrival = false,
  isNearPass = false,
  onConfirmArrival,
  showModeSelection = false,
  isStartingNewDay = false,
  isFinalDayComplete = false,
  huntingDayStatus = {},
  currentDayStatus = 'active',
  currentDayMeetingPoint,
  currentDayNavigationUrl,
  currentDayTime,
  nextPass,
  firstEventMeetingPoint,
  firstEventNavigationUrl,
  huntTerminated = false,
  devVoiceMode = false
}: TheBoxProps) {
  const { toast } = useToast();
  const [isMinimized, setIsMinimized] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [countdown, setCountdown] = useState<string>('');
  const prevContentRef = useRef<string>('');
  
  // Voice recognition states
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [isVoiceSupported, setIsVoiceSupported] = useState(false);
  const [showVoicePopup, setShowVoicePopup] = useState(false);
  const [editableText, setEditableText] = useState('');
  const [isUserInitiated, setIsUserInitiated] = useState(false); // Track if user actually clicked button
  const recognitionRef = useRef<any>(null);

  // Wildlife observation states (Viltobs)
  const [isRecordingWildlife, setIsRecordingWildlife] = useState(false);
  const [wildlifeText, setWildlifeText] = useState('');
  const [showWildlifePopup, setShowWildlifePopup] = useState(false);
  const [editableWildlifeText, setEditableWildlifeText] = useState('');
  const [isSavingWildlifeObs, setIsSavingWildlifeObs] = useState(false);
  const wildlifeRecognitionRef = useRef<any>(null);

  const toggleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  // Create a content identifier to detect changes
  const currentContent = `${huntMode}-${currentDayStatus}-${isNavigatingToPass}`;
  
  // Countdown timer for briefing
  useEffect(() => {
    if (huntMode === 'briefing') {
      // Use actual hunt time from invitation data, fallback to 07:00
      const briefingTime = currentDayTime || '07:00';
      
      const updateCountdown = () => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const [hours, minutes] = briefingTime.split(':').map(Number);
        const briefingDateTime = new Date(today.getTime() + hours * 60 * 60 * 1000 + minutes * 60 * 1000);
        
        // If briefing time has passed today, assume it's tomorrow
        if (briefingDateTime <= now) {
          briefingDateTime.setDate(briefingDateTime.getDate() + 1);
        }
        
        const timeDiff = briefingDateTime.getTime() - now.getTime();
        
        if (timeDiff <= 0) {
          setCountdown('Nu!');
          return;
        }
        
        const hoursLeft = Math.floor(timeDiff / (1000 * 60 * 60));
        const minutesLeft = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
        const secondsLeft = Math.floor((timeDiff % (1000 * 60)) / 1000);
        
        if (hoursLeft > 0) {
          setCountdown(`${hoursLeft}h ${minutesLeft}m`);
        } else {
          setCountdown(`${minutesLeft}m`);
        }
      };
      
      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);
      
      return () => clearInterval(interval);
    }
  }, [huntMode, currentDayTime]);

  // Check voice recognition support
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const isSupported = !!SpeechRecognition;
      const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost';
      
      console.log('🎤 Voice recognition support check:');
      console.log('🎤 SpeechRecognition available:', !!SpeechRecognition);
      console.log('🎤 Is HTTPS or localhost:', isSecure);
      console.log('🎤 User agent:', navigator.userAgent);
      console.log('🎤 Final support status:', isSupported && isSecure);
      
      setIsVoiceSupported(isSupported && isSecure);
    }
  }, []);

  // Trigger animation when content changes
  useEffect(() => {
    if (prevContentRef.current && prevContentRef.current !== currentContent && !isMinimized) {
      setIsAnimating(true);
      const timer = setTimeout(() => {
        setIsAnimating(false);
      }, 400); // Animation duration
      
      return () => clearTimeout(timer);
    }
    prevContentRef.current = currentContent;
  }, [currentContent, isMinimized]);

  // Voice recognition functions
  const clearVoiceStates = () => {
    setVoiceText('');
    setEditableText('');
    setShowVoicePopup(false);
    setIsUserInitiated(false);
  };

  const startVoiceRecording = () => {
    console.log('🎤 startVoiceRecording called, isVoiceSupported:', isVoiceSupported);
    
    if (!isVoiceSupported) {
      console.log('🎤 Voice recognition not supported, returning');
      return;
    }
    
    console.log('🎤 Voice recognition supported, proceeding...');
    
    // Cleanup any existing recognition
    if (recognitionRef.current) {
      try {
        console.log('🎤 Aborting existing recognition...');
        recognitionRef.current.abort();
      } catch (e) {
        console.log('🎤 No active recognition to abort:', e);
      }
      recognitionRef.current = null;
    }
    
    // Wait a bit before creating new instance to avoid conflicts
    setTimeout(() => {
      try {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;  // Single phrase mode for better reliability  
        recognition.interimResults = true;   // Get interim results
        recognition.lang = 'sv-SE';
        recognition.maxAlternatives = 1;
        
        // Add a longer timeout to prevent quick cutoffs
        const timeoutId = setTimeout(() => {
          if (recognitionRef.current) {
            console.log('🎤 Recognition timeout after 15 seconds');
            recognition.stop();
          }
        }, 15000);
        
        recognition.onstart = () => {
          console.log('🎤 Voice recognition started successfully');
          console.log('🎤 Recognition settings - lang:', recognition.lang, 'continuous:', recognition.continuous, 'interimResults:', recognition.interimResults);
          setIsRecording(true);
        };
        
        recognition.onresult = (event: any) => {
          console.log('🎤 Voice recognition got result event:', event);
          console.log('🎤 Results length:', event.results.length);
          
          // Build complete transcript from all results
          let fullTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              fullTranscript += event.results[i][0].transcript + ' ';
            }
          }
          
          if (fullTranscript.trim()) {
            console.log('🎤 Voice recognition result transcript:', fullTranscript.trim());
            
            // Update the states but DON'T stop recording - wait for user to press mic button again
            setVoiceText(fullTranscript.trim());
            setEditableText(fullTranscript.trim());
            console.log('🎤 States updated - continuing to record until user stops manually');
          }
        };
        
        recognition.onerror = (event: any) => {
          console.log('🎤 Voice recognition error:', event.error, 'Event:', event);
          clearTimeout(timeoutId); // Clear timeout on error
          setIsRecording(false);
          recognitionRef.current = null;
          
          // Show user-friendly error message
          if (event.error === 'not-allowed') {
            toast({
              title: "Mikrofon nekad",
              description: "Tillåt mikrofon-åtkomst för röstigenkänning.",
              variant: "destructive"
            });
          } else if (event.error === 'network') {
            toast({
              title: "Nätverksfel",
              description: "Kontrollera internetanslutningen.",
              variant: "destructive"
            });
          } else if (event.error === 'no-speech') {
            toast({
              title: "Inget tal upptäckt",
              description: "Försök igen och tala tydligare.",
              variant: "destructive"
            });
          } else {
            toast({
              title: "Röstigenkänning misslyckades",
              description: `Fel: ${event.error}. Använd manuell text istället.`,
              variant: "destructive"
            });
          }
        };
        
        recognition.onend = () => {
          console.log('🎤 Voice recognition ended');
          console.log('🎤 Final state - voiceText captured:', voiceText);
          console.log('🎤 Final state - editableText captured:', editableText);
          clearTimeout(timeoutId);
          setIsRecording(false);
          recognitionRef.current = null;
          
          // Show popup if we have captured text
          if ((voiceText && voiceText.trim()) || (editableText && editableText.trim())) {
            console.log('🎤 Showing voice popup with transcript:', editableText);
            setShowVoicePopup(true);
          } else {
            console.log('🎤 NOT showing voice popup - no text captured');
          }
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
    if (recognitionRef.current && isRecording) {
      console.log('🎤 Stopping voice recording...');
      recognitionRef.current.stop();
    }
  };

  const toggleVoiceRecording = () => {
    console.log('🎤 BUTTON CLICKED - Toggle voice recording');
    console.log('🎤 Current state - isRecording:', isRecording, 'voiceText:', voiceText, 'isVoiceSupported:', isVoiceSupported);
    
    if (isRecording) {
      console.log('🎤 Stopping recording...');
      stopVoiceRecording();
    } else {
      console.log('🎤 Starting recording...');
      // Clear previous states when starting a new recording
      if (voiceText) {
        console.log('🎤 Clearing previous voice text for new recording');
        clearVoiceStates();
      }
      startVoiceRecording();
    }
  };

  // Wildlife observation functions
  const clearWildlifeStates = () => {
    setWildlifeText('');
    setEditableWildlifeText('');
    setShowWildlifePopup(false);
  };

  const startWildlifeRecording = () => {
    console.log('🦌 startWildlifeRecording called, isVoiceSupported:', isVoiceSupported);
    
    if (!isVoiceSupported) {
      console.log('🦌 Voice recognition not supported, returning');
      return;
    }
    
    // Cleanup any existing recognition
    if (wildlifeRecognitionRef.current) {
      try {
        console.log('🦌 Aborting existing wildlife recognition...');
        wildlifeRecognitionRef.current.abort();
      } catch (e) {
        console.log('🦌 No active wildlife recognition to abort:', e);
      }
      wildlifeRecognitionRef.current = null;
    }
    
    setTimeout(() => {
      try {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'sv-SE';
        recognition.maxAlternatives = 1;
        
        const timeoutId = setTimeout(() => {
          if (wildlifeRecognitionRef.current) {
            console.log('🦌 Wildlife recognition timeout after 15 seconds');
            recognition.stop();
          }
        }, 15000);
        
        recognition.onstart = () => {
          console.log('🦌 Wildlife voice recognition started');
          setIsRecordingWildlife(true);
        };
        
        recognition.onresult = (event: any) => {
          console.log('🦌 Wildlife voice recognition got result:', event);
          
          let fullTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              fullTranscript += event.results[i][0].transcript + ' ';
            }
          }
          
          if (fullTranscript.trim()) {
            console.log('🦌 Wildlife voice result:', fullTranscript.trim());
            setWildlifeText(fullTranscript.trim());
            setEditableWildlifeText(fullTranscript.trim());
          }
        };
        
        recognition.onerror = (event: any) => {
          console.log('🦌 Wildlife voice recognition error:', event.error);
          clearTimeout(timeoutId);
          setIsRecordingWildlife(false);
          wildlifeRecognitionRef.current = null;
          
          if (event.error === 'not-allowed') {
            toast({
              title: "Mikrofon nekad",
              description: "Tillåt mikrofon-åtkomst för röstigenkänning.",
              variant: "destructive"
            });
          }
        };
        
        recognition.onend = () => {
          console.log('🦌 Wildlife voice recognition ended');
          clearTimeout(timeoutId);
          setIsRecordingWildlife(false);
          wildlifeRecognitionRef.current = null;
          
          if ((wildlifeText && wildlifeText.trim()) || (editableWildlifeText && editableWildlifeText.trim())) {
            console.log('🦌 Showing wildlife popup with transcript:', editableWildlifeText);
            setShowWildlifePopup(true);
          }
        };
        
        wildlifeRecognitionRef.current = recognition;
        
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices.getUserMedia({ audio: true })
            .then(() => {
              recognition.start();
            })
            .catch(() => {
              recognition.start();
            });
        } else {
          recognition.start();
        }
      } catch (error) {
        console.error('Failed to create wildlife speech recognition:', error);
        setIsRecordingWildlife(false);
      }
    }, 300);
  };

  const stopWildlifeRecording = () => {
    if (wildlifeRecognitionRef.current && isRecordingWildlife) {
      console.log('🦌 Stopping wildlife recording...');
      wildlifeRecognitionRef.current.stop();
    }
  };

  const toggleWildlifeRecording = () => {
    console.log('🦌 BUTTON CLICKED - Toggle wildlife recording');
    
    if (isRecordingWildlife) {
      stopWildlifeRecording();
    } else {
      if (wildlifeText) {
        clearWildlifeStates();
      }
      startWildlifeRecording();
    }
  };

  const saveWildlifeObservation = async () => {
    setIsSavingWildlifeObs(true);
    
    try {
      // Get current location for the observation
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported');
      }
      
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
      });

      const observationData = {
        voiceText: editableWildlifeText,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        standName: passName,
        sessionNumber: currentSat,
        huntId: null, // Will be handled by backend if available
        propertyId: null // Will be handled by backend if available
      };

      console.log('🦌 Saving wildlife observation:', observationData);

      const response = await apiRequest('/api/wildlife-observations', 'POST', observationData);
      
      if (response) {
        console.log('🦌 Wildlife observation saved successfully:', response);
        
        toast({
          title: "Viltobservation sparad",
          description: "Din observation har sparats och analyserats.",
          variant: "default"
        });
        
        // Show parsed animals if available
        if (response && (response as any).parsed && (response as any).parsed.animals && (response as any).parsed.animals.length > 0) {
          const animalSummary = (response as any).parsed.animals.map((animal: any) => 
            `${animal.count} ${animal.species}${animal.type ? ` (${animal.type})` : ''}`
          ).join(', ');
          
          setTimeout(() => {
            toast({
              title: "Analys klar",
              description: `Upptäckt: ${animalSummary}`,
              variant: "default"
            });
          }, 1000);
        }
        
        clearWildlifeStates();
      } else {
        throw new Error('Failed to save wildlife observation');
      }
    } catch (error) {
      console.error('🦌 Error saving wildlife observation:', error);
      toast({
        title: "Fel vid sparande",
        description: "Kunde inte spara viltobservationen. Försök igen.",
        variant: "destructive"
      });
    } finally {
      setIsSavingWildlifeObs(false);
      setShowWildlifePopup(false);
    }
  };



  if (isMinimized) {
    // When minimized, show only a small round button with chevron down
    return (
      <div className="absolute top-0 left-0 right-0 z-40">
        <div className="flex justify-end px-4 pt-12"> {/* Align to right side like the close button */}
          <button
            onClick={toggleMinimize}
            className="w-12 h-12 bg-gray-600 bg-opacity-90 rounded-full flex items-center justify-center hover:bg-opacity-100 transition-all shadow-lg"
          >
            <ChevronDown className="w-6 h-6 text-gray-800" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute top-0 left-0 right-0 z-40">
      {/* Full-width box that spans edge to edge */}
      <div 
        className={`w-full text-white transition-all duration-300 ${
          isAnimating ? 'animate-slide-up-down' : ''
        }`}
        style={{
          backgroundColor: '#452f19', // Brown background color
          paddingTop: '48px', // Safe spacing from dynamic island
          minHeight: isNavigatingToPass ? '100px' : (huntMode === 'waiting' || huntMode === 'briefing' ? '140px' : '180px') // Reduced height for waiting/briefing states
        }}
      >
        {/* Top bar with minimize button */}
        <div className="flex items-center justify-between px-4 py-3">
          {/* Show hunt info only when not navigating */}
          {!isNavigatingToPass && (
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">{huntName}</h2>
                {/* Minimize button inline with hunt name */}
                <button
                  onClick={toggleMinimize}
                  className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors"
                >
                  <ChevronUp className="w-6 h-6" />
                </button>
              </div>
              {huntMode === 'waiting' && (
                <div className="-mt-1">
                  <span className="text-orange-300 text-base">Välkommen {userName}</span>
                </div>
              )}
              <p className="text-sm text-gray-300">
                {huntMode === 'waiting' ? (
                  <div>
                    {(() => {
                      // Show navigation to first event (social event) in waiting mode
                      const meetingPoint = firstEventMeetingPoint;
                      
                      return meetingPoint ? (
                        <button 
                          className="w-full text-yellow-300 text-lg flex items-center justify-center gap-2 cursor-pointer hover:text-yellow-200 hover:bg-yellow-300 hover:bg-opacity-10 px-4 rounded-lg transition-colors" 
                          style={{ 
                            border: '1px solid rgba(253, 224, 71, 0.5)',
                            paddingTop: '12px',
                            paddingBottom: '8px',
                            marginTop: '16px'
                          }}
                          onClick={() => {
                            // Use navigation URL from first event config if available, otherwise generate Google Maps URL
                            const navigationUrl = firstEventNavigationUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meetingPoint)}`;
                            window.open(navigationUrl, '_blank');
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ transform: 'translateY(-1px)' }}>directions</span>
                          <span style={{ transform: 'translateY(2px)' }}>{meetingPoint}</span>
                        </button>
                      ) : null;
                    })()}
                  </div>
                ) : huntMode === 'waiting-for-leader' ? (
                  <span className="text-yellow-300 text-lg">Väntar på jaktledaren...</span>
                ) : huntMode === 'briefing' ? (
                  <div>
                    <span className="text-orange-300 text-base">Jaktgenomgång om: {countdown}</span>
                    {(() => {
                      // Use hunt day meeting point from invitation data instead of localStorage
                      const meetingPoint = currentDayMeetingPoint || localStorage.getItem('briefingGatheringLocation');

                      return meetingPoint ? (
                        <button 
                          className="w-full text-yellow-300 text-lg flex items-center justify-center gap-2 cursor-pointer hover:text-yellow-200 hover:bg-yellow-300 hover:bg-opacity-10 px-4 rounded-lg transition-colors" 
                          style={{ 
                            border: '1px solid rgba(253, 224, 71, 0.5)',
                            paddingTop: '12px',
                            paddingBottom: '8px',
                            marginTop: '16px'
                          }}
                          onClick={() => {
                            // Use navigation URL from hunt day config if available, otherwise generate Google Maps URL
                            const navigationUrl = currentDayNavigationUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meetingPoint)}`;
                            window.open(navigationUrl, '_blank');
                          }}
                        >
                          <span className="material-symbols-outlined" style={{ transform: 'translateY(-1px)' }}>directions</span>
                          <span style={{ transform: 'translateY(2px)' }}>{meetingPoint}</span>
                        </button>
                      ) : null;
                    })()}
                  </div>
                ) : (
                  <>
                    {userName} • Dag {currentDay}/{totalDays}
                    {currentDayStatus === 'inactive' ? (
                      <span className="text-orange-300 font-medium"> (Ej jaktdag)</span>
                    ) : (
                      <></>
                    )}
                  </>
                )}
              </p>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pb-4">
          
          {/* Hunt started - Show mode selection after blink completes */}
          {huntMode === 'started' && hasConfirmedArrival && showModeSelection && currentDayStatus === 'active' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-lg text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                  Hur vill du använda Huntbase?
                </div>
                {/* Minimize button */}
                <button
                  onClick={toggleMinimize}
                  className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors"
                >
                  <ChevronUp className="w-6 h-6" />
                </button>
              </div>
              
              {/* Mode selection buttons */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => onModeSelect('sleep')}
                  className={`px-3 rounded-lg font-bold text-lg transition-colors flex flex-col items-center justify-center ${
                    selectedMode === 'sleep' 
                      ? 'bg-orange-700 text-white' 
                      : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '20px',
                    paddingBottom: '20px',
                    minHeight: '80px'
                  }}
                >
                  <div className="w-6 h-6 mb-1">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
                      <path d="M280-440h400v-80H280v80ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/>
                    </svg>
                  </div>
                  <span>Stör ej</span>
                </button>
                
                <button
                  onClick={() => onModeSelect('active')}
                  className={`px-3 rounded-lg font-bold text-lg transition-colors flex flex-col items-center justify-center ${
                    selectedMode === 'active' 
                      ? 'bg-orange-700 text-white' 
                      : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '20px',
                    paddingBottom: '20px',
                    minHeight: '80px'
                  }}
                >
                  <div className="w-6 h-6 mb-1">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor">
                      <path d="m300-300 280-80 80-280-280 80-80 280Zm180-120q-25 0-42.5-17.5T420-480q0-25 17.5-42.5T480-540q25 0 42.5 17.5T540-480q0 25-17.5 42.5T480-420Zm0 340q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Zm0-320Z"/>
                    </svg>
                  </div>
                  <span>Visa aktivitet</span>
                </button>
              </div>
            </div>
          )}



          {/* Distance display with chevron on same line when navigating and hunt not started, or hunt started but mode selection not shown yet - but NEVER during briefing */}
          {isNavigatingToPass && (huntMode === 'waiting' || huntMode === 'waiting-for-leader' || (huntMode === 'started' && !showModeSelection)) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pt-4">
                <div className="flex items-baseline space-x-2">
                  <span className="text-sm text-gray-300">Avstånd till pass:</span>
                  <span className="text-5xl font-bold text-orange-400 leading-tight py-1">
                    {distanceToPass >= 1000 
                      ? `${(distanceToPass / 1000).toFixed(1)} km` 
                      : `${Math.round(distanceToPass)} m`}
                  </span>
                </div>
                {/* Minimize button inline with distance */}
                <button
                  onClick={toggleMinimize}
                  className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors"
                >
                  <ChevronUp className="w-6 h-6" />
                </button>
              </div>
              
              {/* Arrival confirmation section - PURE DISTANCE CHECK */}
              {distanceToPass < 11 && !hasConfirmedArrival && onConfirmArrival && (
                <div className="space-y-2">
                  <div className="text-sm text-gray-300" style={{ fontFamily: 'Rockwell, serif' }}>
                    Bekräfta din ankomst till: {passName}
                  </div>
                  <button
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white px-4 rounded-lg font-bold text-base shadow-lg"
                    onClick={onConfirmArrival}
                    style={{ 
                      fontFamily: 'Rockwell, serif',
                      paddingTop: '22px', // Move text down 2px more from current 20px
                      paddingBottom: '18px' // Increase bottom padding for bigger button
                    }}
                  >
                    Jag är på plats och redo för jakt
                  </button>
                </div>
              )}
              
              {/* Status display after arrival confirmation */}
              {hasConfirmedArrival && (
                <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg space-y-4">
                  <div 
                    className={`text-xl text-white text-center ${huntMode === 'waiting' ? 'breathe' : 'hunt-started-blink'}`}
                    style={{ 
                      fontFamily: 'Rockwell, serif',
                      paddingTop: '8px'
                    }}
                  >
                    Status: {huntMode === 'started' ? 'Jakten har startat' : 'Avvaktar jaktstart'}
                  </div>
                  
                  {/* Wildlife observation button - show when hunt is started */}
                  {huntMode === 'started' && isVoiceSupported && (
                    <div className="flex flex-col items-center space-y-2">
                      <button
                        onClick={toggleWildlifeRecording}
                        disabled={!isVoiceSupported || isSavingWildlifeObs}
                        className={`px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 ${
                          isRecordingWildlife 
                            ? 'bg-red-600 hover:bg-red-700 text-white' 
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        } ${!isVoiceSupported || isSavingWildlifeObs ? 'opacity-50 cursor-not-allowed' : 'shadow-lg'}`}
                        style={{
                          animation: isRecordingWildlife ? 'pulse-slow 2s infinite' : 'none'
                        }}
                      >
                        {isRecordingWildlife ? (
                          <>
                            <MicOff className="w-5 h-5" />
                            <span>Stoppa inspelning</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-5 h-5" />
                            <span>Viltobs</span>
                          </>
                        )}
                      </button>
                      
                      <div 
                        className="text-xs text-gray-300 text-center max-w-xs"
                        style={{ fontFamily: 'Rockwell, serif' }}
                      >
                        {isRecordingWildlife ? (
                          'Säg vad du ser, t.ex. "Jag såg två rådjur"'
                        ) : (
                          'Rapportera viltobservationer med rösten'
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Hunt end screens with voice recognition - ONLY show on "Patron ur" end screen */}
          {(() => {
            // Voice interface should ONLY appear when:
            // 1. Hunt is completely terminated (huntTerminated === true) OR dev mode
            // 2. Not navigating to pass
            // DO NOT show during active hunt mode or while hunt is in progress
            const shouldShowVoice = !isNavigatingToPass && huntTerminated && !devVoiceMode;
            console.log('🎤 VOICE INTERFACE VISIBILITY CHECK (End Screen Only):', {
              isNavigatingToPass,
              huntMode,
              hasConfirmedArrival,
              huntTerminated,
              devVoiceMode,
              shouldShowVoice
            });
            return shouldShowVoice;
          })() && (
                <div className="bg-white/10 backdrop-blur-sm p-6 rounded-lg space-y-6">
                  {/* Hunt completion header */}
                  <div className="text-center">
                    <div 
                      className="text-lg text-white font-bold mb-2"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Jakten är avslutad
                    </div>
                  </div>

                  {/* Voice recognition section */}
                  <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                    <div 
                      className="text-base text-white text-center mb-4 font-medium"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Rapportera gärna observationer och fällt vilt
                    </div>
                    
                    {/* Voice recording button */}
                    <div className="flex flex-col items-center space-y-4">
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
                      
                      <div 
                        className="text-sm text-gray-300 text-center max-w-xs"
                        style={{ fontFamily: 'Rockwell, serif' }}
                      >
                        {isVoiceSupported ? (
                          isRecording ? (
                            'Lyssnar... Tryck igen för att avsluta.'
                          ) : (
                            'Tryck för att aktivera röstigenkänning.'
                          )
                        ) : (
                          'Röstigenkänning stöds ej i denna webbläsare.'
                        )}
                      </div>


                    </div>

                    {/* Display recognized text */}
                    {voiceText && (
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

                  {/* Final completion message for final day */}
                  {isFinalDayComplete && (
                    <div 
                      className="text-center text-white leading-relaxed"
                      style={{ fontFamily: 'Rockwell, serif' }}
                    >
                      Tack för denna gång! Glöm inte att gå till{' '}
                      <a 
                        href="https://www.huntcenter.se" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-orange-300 font-bold underline hover:text-orange-200 transition-colors"
                      >
                        www.huntcenter.se
                      </a>{' '}
                      om du vill lägga till ditt vilt.
                    </div>
                  )}


                </div>
          )}
        </div>
      </div>

      {/* Voice Recognition Popup Modal */}
      {showVoicePopup && (() => {
        console.log('🎤 POPUP RENDERING - showVoicePopup:', showVoicePopup, 'editableText:', editableText);
        return true;
      })() && (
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
                    const huntId = 18;
                    const userId = "43466662";
                    
                    const voiceObservation = {
                      participantUserId: userId,
                      transcribedText: editableText,
                      sessionNumber: currentSat,
                      huntDate: new Date().toISOString().split('T')[0],
                      huntInvitationId: huntId
                    };

                    console.log('📤 Sending voice observation:', voiceObservation);
                    
                    // Use fetch directly since apiRequest might have issues
                    const response = await fetch(`/api/mobile-hunt/${huntId}/voice-observations`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(voiceObservation)
                    });
                    
                    if (!response.ok) {
                      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                    }
                    
                    const result = await response.json();
                    console.log('📥 Response received:', result);
                    
                    toast({
                      title: "Rapport skickad",
                      description: "Din röstrapport har skickats till jaktledaren."
                    });
                    
                    console.log('✅ Voice observation sent successfully');
                    
                    // Clear voice states after successful submission
                    setVoiceText('');
                    setEditableText('');
                  } catch (error) {
                    console.error('❌ Error sending voice observation:', error);
                    console.error('❌ Full error details:', JSON.stringify(error, null, 2));
                    toast({
                      title: "Kunde inte skicka rapport", 
                      description: `Ett fel uppstod: ${error}. Försök igen.`,
                      variant: "destructive"
                    });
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

      {/* Wildlife Observation Popup Modal */}
      {showWildlifePopup && (
        <div className="fixed inset-0 z-[10000] bg-black bg-opacity-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-2xl">
            <div className="text-center mb-4">
              <h3 className="text-lg font-bold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                Viltobservation inspelad
              </h3>
              <div className="bg-gray-100 p-3 rounded border text-gray-700" style={{ fontFamily: 'Rockwell, serif' }}>
                "{editableWildlifeText}"
              </div>
            </div>
            
            {/* Buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowWildlifePopup(false);
                  // Open keyboard for editing
                  const newText = prompt("Redigera observationen:", editableWildlifeText);
                  if (newText !== null) {
                    setEditableWildlifeText(newText);
                    setWildlifeText(newText);
                  }
                  setShowWildlifePopup(true);
                }}
                className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                Ändra
              </button>
              <button
                onClick={saveWildlifeObservation}
                disabled={isSavingWildlifeObs}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                {isSavingWildlifeObs ? 'Sparar...' : 'Spara observation'}
              </button>
            </div>
            
            <div className="mt-3 text-center">
              <button
                onClick={() => setShowWildlifePopup(false)}
                className="text-gray-500 hover:text-gray-700 text-sm underline"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                Avbryt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}