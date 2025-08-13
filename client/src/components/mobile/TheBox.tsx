import { ChevronDown, ChevronUp, Moon, Activity, Navigation } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import warHornAudio from '@assets/Figma/WAR HORN 4.wav';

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
  firstEventNavigationUrl
}: TheBoxProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [hasPlayedHorn, setHasPlayedHorn] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [countdown, setCountdown] = useState<string>('');
  const prevContentRef = useRef<string>('');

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

  // Play war horn when hunt is completed
  useEffect(() => {
    if (isFinalDayComplete && !hasPlayedHorn) {
      const audio = new Audio(warHornAudio);
      audio.play().catch(error => {
        console.log('Audio playback failed:', error);
      });
      setHasPlayedHorn(true);
    }
  }, [isFinalDayComplete, hasPlayedHorn]);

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
                          <span>{meetingPoint}</span>
                        </button>
                      ) : null;
                    })()}
                  </div>
                ) : huntMode === 'waiting-for-leader' ? (
                  <span className="text-yellow-300 text-lg">Väntar på jaktledaren...</span>
                ) : huntMode === 'briefing' ? (
                  <div>
                    <span className="text-white text-base">Jaktgenomgång om: {countdown}</span>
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
                          <span>{meetingPoint}</span>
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
                <div className="text-lg text-white font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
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
              <div className="space-y-3">
                <button
                  onClick={() => onModeSelect('sleep')}
                  className={`w-full px-4 rounded-lg font-bold text-lg transition-colors ${
                    selectedMode === 'sleep' 
                      ? 'bg-orange-700 text-white' 
                      : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '23px',
                    paddingBottom: '15px'
                  }}
                >
                  Stör ej
                </button>
                
                <button
                  onClick={() => onModeSelect('active')}
                  className={`w-full px-4 rounded-lg font-bold text-lg transition-colors ${
                    selectedMode === 'active' 
                      ? 'bg-orange-700 text-white' 
                      : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '23px',
                    paddingBottom: '15px'
                  }}
                >
                  Visa aktivitet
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
                  <span className="text-4xl font-bold text-orange-400 leading-tight py-1">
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
              
              {/* Arrival confirmation section */}
              {isNearPass && !hasConfirmedArrival && onConfirmArrival && (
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
                <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg">
                  <div 
                    className={`text-xl text-white text-center ${huntMode === 'waiting' ? 'breathe' : 'hunt-started-blink'}`}
                    style={{ 
                      fontFamily: 'Rockwell, serif',
                      paddingTop: '8px'
                    }}
                  >
                    Status: {huntMode === 'started' ? 'Jakten har startat' : 'Avvaktar jaktstart'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation button or farewell message - only show on active hunting days when not in briefing */}
          {!isNavigatingToPass && currentDayStatus === 'active' && huntMode !== 'briefing' && huntMode !== 'waiting-for-leader' && (
            <>
              {isFinalDayComplete ? (
                <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg">
                  <div 
                    className="text-lg text-white text-center leading-relaxed"
                    style={{ 
                      fontFamily: 'Rockwell, serif',
                      paddingTop: '8px'
                    }}
                  >
                    Tack för denna gång! Glöm inte att gå till{' '}
                    <span className="text-orange-300 font-bold">www.huntbase.se</span>{' '}
                    för att se dina framsteg.
                  </div>
                </div>
              ) : (
                <button
                  onClick={onNavigateToPass}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white px-4 rounded-lg font-bold transition-colors flex items-center justify-center gap-2"
                  style={{ 
                    fontFamily: 'Rockwell, serif',
                    paddingTop: '24px', // Move text down 2px more
                    paddingBottom: '18px' // Match arrival confirmation button
                  }}
                >
                  <Navigation className="w-5 h-5" />
                  {isStartingNewDay ? `Starta dag ${currentDay}` : `Navigera till ${passName}`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}