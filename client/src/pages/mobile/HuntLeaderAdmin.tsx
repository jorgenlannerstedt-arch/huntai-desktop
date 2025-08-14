import { ChevronLeft, Users, Settings, Bell, MapPin, Shield, ChevronDown, ChevronUp, MessageCircle, MessageSquare, X, Send, Sunset, Zap, AlertTriangle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export default function HuntLeaderAdmin() {
  const [huntStatus, setHuntStatus] = useState<'waiting' | 'genomgang' | 'navigera' | 'active' | 'ended'>('waiting');
  const [currentSession, setCurrentSession] = useState(1); // Track current såt session
  const [totalSessions] = useState(2); // Total number of såt sessions for the day
  const [wildlifeStatus, setWildlifeStatus] = useState<{[key: string]: boolean}>({});
  const [showHunterDetails, setShowHunterDetails] = useState(false);
  const [showAllParticipants, setShowAllParticipants] = useState(false);
  const [notification, setNotification] = useState<{message: string, participantName: string} | null>(null);
  const [chatWindow, setChatWindow] = useState<{open: boolean, participant: string} | null>(null);

  const [huntStartWarning, setHuntStartWarning] = useState<{show: boolean, notReadyHunters: string[]} | null>(null);
  const [showPassManagement, setShowPassManagement] = useState(false);
  const [editingPasses, setEditingPasses] = useState<{[participantName: string]: string}>({});
  const [expandedParticipant, setExpandedParticipant] = useState<string | null>(null);
  const [groupChatWindow, setGroupChatWindow] = useState(false);
  const [groupChatMessage, setGroupChatMessage] = useState('');
  const [groupChatMessages, setGroupChatMessages] = useState<{sender: string, message: string, timestamp: Date}[]>([]);
  const [unreadGroupMessages, setUnreadGroupMessages] = useState(0);
  const [sunsetTime, setSunsetTime] = useState<string>('');
  const [showGatheringField, setShowGatheringField] = useState(false);
  const [gatheringLocation, setGatheringLocation] = useState('');
  const [showBriefingGatheringField, setShowBriefingGatheringField] = useState(false);
  const [briefingGatheringLocation, setBriefingGatheringLocation] = useState('');
  const [showObservations, setShowObservations] = useState(false);
  
  // Calculate sunset time for Bergvik location (59.276111, 18.385556)
  const calculateSunsetTime = () => {
    // Bergvik coordinates from hunt location
    const latitude = 59.276111;
    const longitude = 18.385556;
    const today = new Date();
    
    // Using simplified sunset calculation (SunCalc algorithm)
    const J = Math.floor(today.getTime() / 86400000) + 2440588;
    const n = J - 2451545.0009 + longitude / 360;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * Math.PI / 180;
    
    const alpha = Math.atan2(Math.cos(23.439 * Math.PI / 180) * Math.sin(lambda), Math.cos(lambda));
    const delta = Math.asin(Math.sin(23.439 * Math.PI / 180) * Math.sin(lambda));
    
    const H = Math.acos((-0.833 * Math.PI / 180 - Math.sin(latitude * Math.PI / 180) * Math.sin(delta)) / 
                       (Math.cos(latitude * Math.PI / 180) * Math.cos(delta)));
    
    const transit = (alpha + longitude * Math.PI / 180) / (2 * Math.PI);
    const sunset = (transit + H / (2 * Math.PI)) * 24;
    
    // Convert to hours and minutes, adjust for timezone (Sweden UTC+1/+2)
    const isDST = today.getMonth() >= 2 && today.getMonth() <= 9; // Rough DST approximation
    const adjustedSunset = sunset + (isDST ? 2 : 1); // UTC+1 winter, UTC+2 summer
    
    const hours = Math.floor(adjustedSunset) % 24;
    const minutes = Math.floor((adjustedSunset - hours) * 60);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  };
  
  // Calculate sunset time on component mount
  useEffect(() => {
    setSunsetTime(calculateSunsetTime());
  }, []);
  
  // Persistent chat messages - retained throughout hunt sessions, cleared only when hunt ends completely
  // Using localStorage to sync with ContactHuntLeader component
  const [chatMessages, setChatMessages] = useState<{[participantName: string]: {sender: string, message: string, timestamp: Date}[]}>(() => {
    // Load existing messages from localStorage for all participants
    const messages: {[participantName: string]: {sender: string, message: string, timestamp: Date}[]} = {};
    ['Magnus Svensson', 'Erik Johansson', 'Anna Lindström'].forEach(participant => {
      const savedMessages = localStorage.getItem(`huntLeaderChat_${participant}`);
      if (savedMessages) {
        messages[participant] = JSON.parse(savedMessages).map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    });
    return messages;
  });
  
  // Track unread messages from participants
  const [unreadMessages, setUnreadMessages] = useState<{[participantName: string]: number}>({});
  
  // Save messages to localStorage whenever they change (sync with ContactHuntLeader)
  useEffect(() => {
    Object.entries(chatMessages).forEach(([participant, messages]) => {
      localStorage.setItem(`huntLeaderChat_${participant}`, JSON.stringify(messages));
    });
  }, [chatMessages]);
  
  // Use actual fetched participant data instead of empty session data
  const sessionParticipants = {};

  // Get current session data - but prioritize actual fetched data
  const currentSessionData = sessionParticipants[currentSession as keyof typeof sessionParticipants] || {
    hunterData: [],
    allParticipants: [],
    huntersReady: 0,
    totalHunters: 0
  };

  // We'll get the actual session data after the function is defined

  // Temporarily use current session data, will be updated after function definition
  let hunterData = currentSessionData.hunterData || [];
  let allParticipants = currentSessionData.allParticipants || [];
  let huntersReady = currentSessionData.huntersReady || 0;
  let totalHunters = currentSessionData.totalHunters || 0;
  let allHuntersReady = huntersReady === totalHunters;

  // Fetch hunt invitation data for date validation
  const { data: huntInvitation } = useQuery({
    queryKey: ['/api/hunt-invitations/18'],
    staleTime: 30000,
  });

  // Fetch allowed wildlife data
  const { data: allowedWildlife, isLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/allowed-wildlife'],
    staleTime: 30000,
  });

  // Fetch shot counts for quota tracking
  const { data: shotCounts, isLoading: shotCountsLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/shot-counts'],
    enabled: true,
    refetchInterval: 5000 // Refresh every 5 seconds to get real-time updates
  });

  // Fetch hunting stands for pass management
  const { data: huntingStands } = useQuery({
    queryKey: ['/api/mobile-hunt/18/hunting-stands'],
    staleTime: 30000,
  });

  // Fetch actual participant data
  const { data: actualParticipants = [] } = useQuery({
    queryKey: ['/api/mobile-hunt/18/participants'],
    staleTime: 30000,
  });

  // Fetch voice observations for real-time updates
  const { data: voiceObservations = [], isLoading: voiceObservationsLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/voice-observations'],
    staleTime: 10000, // Refresh every 10 seconds for real-time updates
    refetchInterval: 10000, // Auto-refresh every 10 seconds
  });
  


  // Generate session data based on actual hunt invitation and participants
  const generateSessionDataFromInvitation = () => {
    if (!huntInvitation || !actualParticipants.length) {
      // Fallback to hardcoded data if real data isn't available
      return sessionParticipants;
    }

    // Extract hunt days from invitation
    const huntDays = huntInvitation.huntDayConfigs?.filter((day: any) => day.isHuntDay) || [];
    
    // Helper function to get assigned stand name from participant
    const getParticipantPass = (participant: any, sessionIndex = 0) => {
      if (participant.assignedStands && participant.assignedStands.length > 0) {
        const standAssignment = participant.assignedStands[sessionIndex] || participant.assignedStands[0];
        return standAssignment?.standName || standAssignment || 'N/A';
      }
      return 'N/A';
    };
    
    if (huntDays.length === 0) {
      // If no hunt days defined, treat as single session with all participants
      return {
        1: {
          hunterData: actualParticipants.map((p: any) => ({
            name: p.name,
            pass: getParticipantPass(p),
            distance: Math.floor(Math.random() * 500),
            isReady: Math.random() > 0.4
          })),
          allParticipants: actualParticipants.map((p: any) => ({
            name: p.name,
            role: p.role || 'Skytt',
            pass: getParticipantPass(p),
            distance: Math.floor(Math.random() * 500),
            isReady: Math.random() > 0.4
          })),
          huntersReady: Math.floor(actualParticipants.length * 0.6),
          totalHunters: actualParticipants.length
        }
      };
    }

    // Create sessions for each hunt day
    const sessions: any = {};
    huntDays.forEach((day: any, index: number) => {
      const sessionNumber = index + 1;
      sessions[sessionNumber] = {
        huntDay: day,
        hunterData: actualParticipants.map((p: any) => ({
          name: p.name,
          pass: getParticipantPass(p, index),
          distance: Math.floor(Math.random() * 500),
          isReady: Math.random() > 0.4
        })),
        allParticipants: actualParticipants.map((p: any) => ({
          name: p.name,
          role: p.role || 'Skytt',
          pass: getParticipantPass(p, index),
          distance: Math.floor(Math.random() * 500),
          isReady: Math.random() > 0.4
        })),
        huntersReady: Math.floor(actualParticipants.length * 0.6),
        totalHunters: actualParticipants.length
      };
    });

    return sessions;
  };

  // Use dynamic session data and update the variables
  const dynamicSessionData = generateSessionDataFromInvitation();
  const dynamicTotalSessions = Object.keys(dynamicSessionData).length;
  
  // Now update the variables with actual data
  const actualSessionData = dynamicSessionData[currentSession] || currentSessionData;
  hunterData = actualSessionData.hunterData || [];
  allParticipants = actualSessionData.allParticipants || [];
  huntersReady = actualSessionData.huntersReady || 0;
  totalHunters = actualSessionData.totalHunters || 0;
  allHuntersReady = huntersReady === totalHunters;



  // Initialize wildlife status from fetched data
  useEffect(() => {
    const animalQuotas = (allowedWildlife as any)?.animalQuotas;
    if (animalQuotas) {
      const initialStatus: {[key: string]: boolean} = {};
      Object.keys(animalQuotas).forEach((species: string) => {
        // Capitalize species name for consistency
        const displaySpecies = species.charAt(0).toUpperCase() + species.slice(1);
        initialStatus[displaySpecies] = true; // Default to available
      });
      setWildlifeStatus(initialStatus);
    }
  }, [allowedWildlife]);

  const handleHuntStatusChange = (newStatus: 'waiting' | 'genomgang' | 'navigera' | 'active' | 'ended') => {
    console.log(`🔧 Hunt leader admin: ${huntStatus} → ${newStatus}`);
    
    // Enforce sequential progression: waiting → genomgang → navigera → active → ended
    const phaseOrder: ('waiting' | 'genomgang' | 'navigera' | 'active' | 'ended')[] = ['waiting', 'genomgang', 'navigera', 'active', 'ended'];
    const currentIndex = phaseOrder.indexOf(huntStatus);
    const targetIndex = phaseOrder.indexOf(newStatus);
    
    // Only allow progression to next phase in sequence, or same phase (re-click)
    if (targetIndex > currentIndex + 1) {
      alert(`Måste följa ordningen: briefing → navigering → aktiv jakt → avslut`);
      return;
    }
    
    // Allow going back to previous phases for corrections
    if (targetIndex < currentIndex && targetIndex >= 0) {
      console.log(`🔄 Hunt leader correcting phase: ${huntStatus} → ${newStatus}`);
    }
    
    // When briefing starts from waiting, the hunt day officially begins
    if (newStatus === 'genomgang' && huntStatus === 'waiting') {
      console.log('🏁 Hunt day officially started with briefing');
      // Mark hunt as activated for today (for multi-day hunts)
      markHuntActivatedToday();
      // Pre-populate gathering location from invitation if available
      const invitationGatheringPoint = localStorage.getItem('invitationGatheringPoint');
      if (invitationGatheringPoint) {
        localStorage.setItem('briefingGatheringLocation', invitationGatheringPoint);
      }
    }
    
    // Set the new status
    setHuntStatus(newStatus);
    
    // If ending hunt, show gathering field
    if (newStatus === 'ended') {
      setShowGatheringField(true);
      console.log('🔄 Showing gathering location field for hunt end');
    } else {
      setShowGatheringField(false);
    }
    
    // Send phase update to mobile hunters via localStorage
    const participants = ['Magnus Svensson', 'Erik Johansson', 'Anna Lindström'];
    participants.forEach(participant => {
      const phaseKey = `huntPhase_${participant}`;
      localStorage.setItem(phaseKey, JSON.stringify({
        huntStatus: newStatus,
        timestamp: new Date().toISOString(),
        session: currentSession,
        totalSessions: totalSessions,
        huntDayActive: newStatus !== 'waiting' // Hunt day is active when not in waiting mode
      }));
      console.log(`📡 Phase update sent to ${participant}: ${newStatus}`);
    });
  };

  const confirmHuntEnd = () => {
    // Store gathering location in localStorage to pass to mobile hunters
    if (gatheringLocation.trim()) {
      localStorage.setItem('gatheringLocation', gatheringLocation.trim());
    } else {
      localStorage.removeItem('gatheringLocation');
    }
    
    // Send hunt termination notifications to all participants via localStorage
    const participants = ['Magnus Svensson', 'Erik Johansson', 'Anna Lindström'];
    const huntDurationMinutes = 45; // Mock duration - in production this would be calculated
    
    participants.forEach(participant => {
      const terminationData = {
        timestamp: new Date().toISOString(),
        gatheringLocation: gatheringLocation.trim() || null,
        huntDurationMinutes,
        sessionInfo: `Såt ${currentSession}/${totalSessions}`,
        isLastSession: currentSession >= totalSessions
      };
      
      const terminationKey = `huntTerminated_${participant}`;
      localStorage.setItem(terminationKey, JSON.stringify(terminationData));
      console.log(`🏁 Hunt termination notification sent to ${participant}`);
    });
    
    setHuntStatus('ended');
    setShowGatheringField(false);
    
    // When ending a hunt session, advance to next session if available
    if (currentSession < totalSessions) {
      // Advance to next session and reset to waiting
      setTimeout(() => {
        setCurrentSession(prev => prev + 1);
        setHuntStatus('waiting');
        // Reset participant states for new session - in production this would be handled by API
        console.log(`Advanced to next session: ${currentSession + 1}/${totalSessions} - Participant assignments updated`);
      }, 2000); // Brief delay to show "Avslutad" status
    } else {
      // All sessions completed - clear chat messages after delay
      setTimeout(() => {
        setChatMessages({});
        setUnreadMessages({});
        // Clear localStorage for all participants
        ['Magnus Svensson', 'Erik Johansson', 'Anna Lindström'].forEach(participant => {
          localStorage.removeItem(`huntLeaderChat_${participant}`);
        });
        console.log('All hunt sessions completed for the day - chat messages and unread counts cleared');
      }, 2000);
    }
    
    console.log(`Hunt status changed to: ended for session ${currentSession}/${totalSessions}`);
    // Here we would send API request to update hunt status for all participants
  };

  const handleBackClick = () => {
    // Navigate back to fold-up menu
    window.location.href = '/navigate-to-stand?menu=open';
  };

  const handleDeleteVoiceObservation = async (observationId: number) => {
    try {
      const response = await fetch(`/api/mobile-hunt/18/voice-observations/${observationId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        console.log(`✅ Voice observation ${observationId} deleted successfully`);
        // Force refetch of voice observations to update UI
        window.location.reload();
      } else {
        console.error(`❌ Failed to delete voice observation ${observationId}:`, response.statusText);
      }
    } catch (error) {
      console.error(`❌ Error deleting voice observation ${observationId}:`, error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting': return 'bg-gray-500';
      case 'genomgang': return 'bg-purple-500';
      case 'navigera': return 'bg-yellow-500';
      case 'active': return 'bg-green-500';
      case 'ended': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  // Check if today is within hunt dates
  const isHuntDay = () => {
    if (!huntInvitation) return false;
    
    const today = new Date();
    const huntStartDate = new Date(huntInvitation.huntDate);
    const huntEndDate = new Date(huntInvitation.huntEndDate || huntInvitation.huntDate);
    
    // Set time to start of day for accurate date comparison
    today.setHours(0, 0, 0, 0);
    huntStartDate.setHours(0, 0, 0, 0);
    huntEndDate.setHours(23, 59, 59, 999);
    
    return today >= huntStartDate && today <= huntEndDate;
  };

  // Check if hunt has been activated today (for multi-day hunts)
  const isHuntActivatedToday = () => {
    const today = new Date().toDateString();
    const activatedDays = JSON.parse(localStorage.getItem('huntActivatedDays') || '[]');
    return activatedDays.includes(today);
  };

  // Mark hunt as activated for today
  const markHuntActivatedToday = () => {
    const today = new Date().toDateString();
    const activatedDays = JSON.parse(localStorage.getItem('huntActivatedDays') || '[]');
    if (!activatedDays.includes(today)) {
      activatedDays.push(today);
      localStorage.setItem('huntActivatedDays', JSON.stringify(activatedDays));
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'waiting': 
        return isHuntDay() ? 'Inväntar att du Aktiverar jakt' : 'Ej jaktdag';
      case 'genomgang': return 'Genomgång pågår';
      case 'navigera': return 'Navigering till pass';
      case 'active': return 'Aktiv jakt';
      case 'ended': 
        return currentSession >= totalSessions ? 'Alla såt klara' : 'Avslutad';
      default: return 'Okänd status';
    }
  };

  const handleSendMessage = (participantName: string) => {
    // Open chat window for this participant
    setChatWindow({
      open: true,
      participant: participantName
    });
    
    // Initialize chat messages array for this participant if not exists
    if (!chatMessages[participantName]) {
      setChatMessages(prev => ({
        ...prev,
        [participantName]: []
      }));
    }
    
    // Clear unread messages when opening chat
    setUnreadMessages(prev => ({
      ...prev,
      [participantName]: 0
    }));
    
    // Scroll to chat window after a brief delay to ensure it's rendered
    setTimeout(() => {
      const chatElement = document.getElementById('chat-window');
      if (chatElement) {
        chatElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleSendChatMessage = (message: string) => {
    if (!chatWindow || !message.trim()) return;
    
    const newMessage = {
      sender: 'Jaktledare',
      message: message.trim(),
      timestamp: new Date()
    };
    
    // Add message to persistent chat storage
    setChatMessages(prev => ({
      ...prev,
      [chatWindow.participant]: [
        ...(prev[chatWindow.participant] || []),
        newMessage
      ]
    }));
    
    // In production, send message via API and show notification to participant
    setNotification({ message: message.trim(), participantName: chatWindow.participant });
    
    // Trigger phone vibration for outgoing message (mobile devices only)
    if ('vibrate' in navigator) {
      navigator.vibrate(200); // Single 200ms vibration
    }
    
    // Simulate automatic reply after 2-5 seconds (for demonstration)
    const replyDelay = Math.random() * 3000 + 2000; // 2-5 seconds
    setTimeout(() => {
      const contextualReplies = {
        "På väg": ["Okej, på väg!", "Kommer dit nu", "Redo om 5 min"],
        "Klar": ["Redo!", "Klar här", "Allt klart"],
        "Ser": ["Ja, ser det också", "Noterat", "Håller utkik"],
        "Radio": ["Hör dig bra", "Radio OK", "Klar signal"],
        "Vänta": ["Förstått", "Väntar", "OK"],
        "position": ["På plats", "I position", "Redo"],
        "default": ["Okej!", "Förstått", "Roger", "Klar", "På väg", "Redo här"]
      };
      
      // Find appropriate reply based on message content
      let replies = contextualReplies.default;
      for (const [keyword, options] of Object.entries(contextualReplies)) {
        if (keyword !== 'default' && message.toLowerCase().includes(keyword.toLowerCase())) {
          replies = options;
          break;
        }
      }
      
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      handleReceiveReply(chatWindow.participant, randomReply);
    }, replyDelay);
    
    console.log(`Message sent to ${chatWindow.participant}: ${message}`);
  };

  // Simulate receiving a reply from participant (for demonstration)
  const handleReceiveReply = (participantName: string, replyMessage: string) => {
    const newMessage = {
      sender: participantName,
      message: replyMessage,
      timestamp: new Date()
    };
    
    // Add reply to persistent chat storage
    setChatMessages(prev => ({
      ...prev,
      [participantName]: [
        ...(prev[participantName] || []),
        newMessage
      ]
    }));
    
    // Trigger phone vibration for incoming message
    if ('vibrate' in navigator) {
      navigator.vibrate(200); // Single 200ms vibration
    }
    
    // Increment unread message count if chat window not open for this participant
    if (!chatWindow || chatWindow.participant !== participantName) {
      setUnreadMessages(prev => ({
        ...prev,
        [participantName]: (prev[participantName] || 0) + 1
      }));
    }
    
    // Show notification that participant replied (different styling for incoming messages)
    setNotification({ 
      message: `📱 Svarade: "${replyMessage}"`, 
      participantName: participantName 
    });
    
    console.log(`Reply received from ${participantName}: ${replyMessage}`);
  };

  // Function to handle sending group messages to all participants
  const handleSendGroupMessage = () => {
    if (groupChatMessage.trim()) {
      const message = groupChatMessage.trim();
      const timestamp = new Date();
      
      // Add message to group chat history
      const groupMessage = {
        sender: 'Jaktledare',
        message: message,
        timestamp: timestamp
      };
      setGroupChatMessages(prev => [...prev, groupMessage]);
      
      // Send message to all participants individual chats
      allParticipants.forEach(participant => {
        const newMessage = {
          sender: 'Jaktledare',
          message: message,
          timestamp: timestamp
        };
        
        setChatMessages(prev => ({
          ...prev,
          [participant.name]: [...(prev[participant.name] || []), newMessage]
        }));
      });
      
      // Clear the message input but keep window open
      setGroupChatMessage('');
      
      // Show notification that group message was sent
      setNotification({ 
        message: `📢 Meddelande skickat till alla: "${message}"`, 
        participantName: 'Alla jägare' 
      });
      
      // Simulate replies from participants after 2-8 seconds
      allParticipants.forEach((participant, index) => {
        const replyDelay = Math.random() * 6000 + 2000 + (index * 1000); // Stagger replies
        setTimeout(() => {
          const replies = [
            "Okej, förstått!",
            "Roger!",
            "Redo här",
            "Klart besked",
            "Förstås",
            "Alright!",
            "Klar",
            "Noterat"
          ];
          const randomReply = replies[Math.floor(Math.random() * replies.length)];
          
          // Add reply to group chat
          const replyMessage = {
            sender: participant.name,
            message: randomReply,
            timestamp: new Date()
          };
          setGroupChatMessages(prev => [...prev, replyMessage]);
          
          // Increment unread count if group chat is closed
          if (!groupChatWindow) {
            setUnreadGroupMessages(prev => prev + 1);
          }
          
          // Also add to individual chat
          setChatMessages(prev => ({
            ...prev,
            [participant.name]: [...(prev[participant.name] || []), replyMessage]
          }));
        }, replyDelay);
      });
      
      // In production, this would send API request to all participants' mobile apps
      console.log(`Group message sent to all participants: ${message}`);
    }
  };

  // Get available passes for selection (excluding currently assigned ones)
  const getAvailablePasses = (currentParticipant: string) => {
    if (!huntingStands || !Array.isArray(huntingStands)) return [];
    
    const assignedPasses = allParticipants
      .filter(p => p.name !== currentParticipant)
      .map(p => editingPasses[p.name] || p.pass);
    
    return huntingStands
      .filter((stand: any) => !assignedPasses.includes(stand.name))
      .map((stand: any) => stand.name)
      .sort();
  };

  // Check if a pass is already taken by another participant
  const isPassTaken = (passName: string, currentParticipant: string) => {
    return allParticipants.some(p => 
      p.name !== currentParticipant && 
      (editingPasses[p.name] || p.pass) === passName
    );
  };

  // Handle pass change for a participant
  const handlePassChange = (participantName: string, newPass: string) => {
    setEditingPasses(prev => ({
      ...prev,
      [participantName]: newPass
    }));
  };

  // Initialize editing state when opening pass management
  const initializePassManagement = () => {
    const initialPasses: {[key: string]: string} = {};
    allParticipants.forEach(participant => {
      initialPasses[participant.name] = participant.pass;
    });
    setEditingPasses(initialPasses);
  };

  // Save pass changes (in production this would call API)
  const handleSavePassChanges = () => {
    // In production, this would update the database via API
    console.log('Pass changes saved:', editingPasses);
    setShowPassManagement(false);
    // Show notification
    setNotification({
      message: 'Passfördelningen har uppdaterats',
      participantName: 'System'
    });
  };

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#8a8a8a' }}
    >
      {/* Header */}
      <div className="flex items-center p-4 space-x-4">
        <button 
          onClick={handleBackClick}
          className="p-2 hover:bg-gray-600 rounded-lg transition-colors -mt-1"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        
        <h1 
          className="text-lg font-medium text-white mt-1"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Jaktledare admin
        </h1>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pb-8 space-y-6">
        
        {/* Hunt Status Control */}
        <div className="bg-white bg-opacity-90 rounded-lg p-4">
          <h2 
            className="text-lg font-semibold text-gray-800 mb-4 flex items-center mt-1"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <Settings className="w-5 h-5 mr-2" />
            Jaktstatus
          </h2>
          
          <div className="space-y-3">
            {/* Show completed session status when transitioning */}
            {currentSession > 1 && huntStatus === 'waiting' && (
              <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Nuvarande status för såt {currentSession - 1}/{totalSessions}:</span>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="text-sm font-medium text-gray-800">Avslutad</span>
                </div>
              </div>
            )}
            
            {/* Current/active session status */}
            <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
              <span className="text-sm font-medium text-gray-700">
                {huntStatus === 'waiting' ? 'Jaktdag status:' : `Nuvarande status för såt ${currentSession}/${totalSessions}:`}
              </span>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(huntStatus)}`} />
                <span className="text-sm font-medium text-gray-800">
                  {getStatusText(huntStatus)}
                </span>
              </div>
            </div>
            
            {/* Aktivera jakt button - shown only when hunt hasn't been activated today */}
            {isHuntDay() && huntStatus === 'waiting' && !isHuntActivatedToday() && (
              <div className="mb-4">
                <button
                  onClick={() => handleHuntStatusChange('genomgang')}
                  className="w-full py-6 px-4 rounded-lg text-lg font-semibold transition-colors border-2 bg-purple-600 text-white border-purple-600 hover:bg-purple-700"
                >
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-2xl">🎯</span>
                    Aktivera jakt
                  </div>
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              
              <button
                onClick={() => isHuntDay() && handleHuntStatusChange('navigera')}
                disabled={!isHuntDay()}
                className={`py-4 px-2 rounded-lg text-sm font-medium transition-colors border-2 relative ${
                  !isHuntDay() 
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    : huntStatus === 'navigera' 
                      ? 'bg-yellow-600 text-white border-yellow-600' 
                      : 'bg-yellow-50 text-yellow-800 border-yellow-300 hover:bg-yellow-100'
                }`}
                style={{ minHeight: '64px' }}
              >
                {huntStatus === 'navigera' && (
                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                Navigera till Pass
              </button>
              
              <button
                onClick={() => isHuntDay() && handleHuntStatusChange('active')}
                disabled={!isHuntDay()}
                className={`py-4 px-2 rounded-lg text-sm font-medium transition-colors border-2 relative ${
                  !isHuntDay() 
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    : huntStatus === 'active' 
                      ? 'bg-green-600 text-white border-green-600' 
                      : 'bg-green-50 text-green-800 border-green-300 hover:bg-green-100'
                }`}
                style={{ minHeight: '64px' }}
              >
                {huntStatus === 'active' && (
                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                Starta jakt
              </button>
              
              <button
                onClick={() => isHuntDay() && handleHuntStatusChange('ended')}
                disabled={!isHuntDay()}
                className={`py-4 px-2 rounded-lg text-sm font-medium transition-colors border-2 relative ${
                  !isHuntDay() 
                    ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                    : huntStatus === 'ended' 
                      ? 'bg-red-600 text-white border-red-600' 
                      : 'bg-red-50 text-red-800 border-red-300 hover:bg-red-100'
                }`}
                style={{ minHeight: '64px' }}
              >
                {huntStatus === 'ended' && (
                  <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                Avsluta jakt
              </button>
            </div>
            
            {/* Gathering Location Field - Fold-down when ending hunt */}
            {showGatheringField && (
              <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Återsamlingsplats:
                </label>
                <textarea
                  value={gatheringLocation}
                  onChange={(e) => setGatheringLocation(e.target.value)}
                  placeholder="Beskriv var alla ska samlas efter såten (valfritt)..."
                  className="w-full p-3 border border-gray-300 rounded-lg resize-none"
                  rows={3}
                />
                <div className="flex space-x-2 mt-3">
                  <button
                    onClick={confirmHuntEnd}
                    className="flex-1 py-2 px-4 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                  >
                    Avsluta såt
                  </button>
                  <button
                    onClick={() => setShowGatheringField(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                  >
                    Avbryt
                  </button>
                </div>
              </div>
            )}
            
            {/* Sunset Time Display */}
            <div className="mt-4 pt-3 border-t border-gray-300">
              <div className="flex items-center justify-center space-x-2 text-gray-700">
                <Sunset className="w-4 h-4" />
                <span className="text-sm">
                  Solnedgång: <span className="font-medium">{sunsetTime}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Participant Management */}
        <div className="bg-white bg-opacity-90 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 
              className="text-lg font-semibold text-gray-800 flex items-center mt-1"
              style={{ fontFamily: 'Rockwell, serif' }}
            >
              <Users className="w-5 h-5 mr-2" />
              Deltagarhantering
            </h2>
            <span className={`text-xs px-3 py-1 rounded-full font-medium ${
              allHuntersReady 
                ? 'bg-green-500 text-white' 
                : 'bg-yellow-600 text-white'
            }`}>
              {allHuntersReady ? 'Alla på plats' : 'Väntar'}
            </span>
          </div>
          
          {/* Hunter Readiness Status - Top Priority */}
          <div className="mb-4 p-4 bg-gray-50 rounded-lg mt-2">
            {/* First line: text only since status label is now in header */}
            <div className="flex items-center mb-2">
              <span className="text-sm font-medium text-gray-800">
                Jägare på plats vid pass och redo:
              </span>
            </div>
            
            {/* Second line: count and visa status button */}
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-gray-800 mt-1">
                {huntersReady}/{totalHunters}
              </span>
              <button
                onClick={() => setShowHunterDetails(!showHunterDetails)}
                className="flex items-center px-4 py-2 text-black hover:text-gray-600 font-medium transition-colors"
              >
                Visa status
                {showHunterDetails ? (
                  <ChevronUp className="w-5 h-5 ml-2" />
                ) : (
                  <ChevronDown className="w-5 h-5 ml-2" />
                )}
              </button>
            </div>
            
            {/* Collapsible Hunter Details */}
            {showHunterDetails && (
              <div className="mt-4 pt-3 px-3 pb-3 bg-gray-100 rounded-lg">
                <div className="space-y-2">
                  {hunterData.map((hunter, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${
                          hunter.isReady ? 'bg-green-500' : 'bg-red-500'
                        }`} />
                        <span className="text-sm font-medium text-gray-800">
                          {hunter.name}
                        </span>
                        <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                          {hunter.pass}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {hunter.distance === 0 ? (
                          <span className="text-green-600 font-medium">På plats</span>
                        ) : (
                          <span>{hunter.distance}m</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="space-y-3">
            <div>
              <button 
                onClick={() => setShowAllParticipants(!showAllParticipants)}
                className="w-full py-4 px-3 bg-white hover:bg-gray-50 text-black border border-black rounded-lg transition-colors text-left flex items-center justify-between"
              >
                <span className="text-sm font-semibold">Visa alla deltagare</span>
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4" />
                  {showAllParticipants ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Collapsible All Participants List - directly under its button */}
              {showAllParticipants && (
                <div className="mt-3 pt-3 px-3 pb-3 bg-gray-100 rounded-lg">
                  <div className="space-y-2">
                    {allParticipants.map((participant, index) => (
                      <div key={index}>
                        {/* Add divider before first Hundförare */}
                        {index > 0 && allParticipants[index - 1].role === 'Skytt' && participant.role === 'Hundförare' && (
                          <div className="border-t border-gray-300 my-2"></div>
                        )}
                        <div className="flex items-center justify-between p-2 bg-white rounded border">
                          <div className="flex items-center space-x-3">
                            <div className={`w-3 h-3 rounded-full ${
                              participant.isReady ? 'bg-green-500' : 'bg-yellow-600'
                            }`} />
                            <div className="flex flex-col">
                              <span className="text-sm font-medium text-gray-800">
                                {participant.name}
                              </span>
                              <div className="flex items-center space-x-2">
                                <span className="text-xs text-gray-600 bg-blue-100 px-2 py-1 rounded">
                                  {participant.role}
                                </span>
                                <span className="text-xs text-gray-600 bg-gray-200 px-2 py-1 rounded">
                                  {participant.pass}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-sm text-gray-600">
                              {participant.distance === 0 ? (
                                <span className="text-green-600 font-medium">På plats</span>
                              ) : (
                                <span>{participant.distance}m</span>
                              )}
                            </div>
                            <button
                              onClick={() => handleSendMessage(participant.name)}
                              className="relative p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors flex items-center justify-center"
                              title={`Skicka meddelande till ${participant.name}`}
                            >
                              <MessageCircle className="w-4 h-4" />
                              {unreadMessages[participant.name] > 0 && (
                                <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                                  {unreadMessages[participant.name]}
                                </div>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <button 
                onClick={() => {
                  if (!showPassManagement) {
                    initializePassManagement();
                  }
                  setShowPassManagement(!showPassManagement);
                }}
                className="w-full py-4 px-3 bg-white hover:bg-gray-50 text-black border border-black rounded-lg transition-colors text-left flex items-center justify-between"
              >
                <span className="text-sm font-semibold">Hantera passfördelning</span>
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  {showPassManagement ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
              </button>

              {/* Pass Management Interface - directly under its button */}
              {showPassManagement && (
                <div className="mt-3 bg-gray-100 rounded-lg">
                  <div className="p-4 bg-orange-50 border-b border-orange-200">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
                      Passfördelning - Såt {currentSession}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Klicka på jägare för att ändra pass. Upptagna pass visas genomstrukna.
                    </p>
                  </div>
                  
                  <div className="p-4 space-y-2">
                    {allParticipants.map((participant, index) => (
                      <div key={index} className="bg-white rounded-lg border">
                        {/* Participant Header - Clickable to expand/collapse */}
                        <button
                          onClick={() => setExpandedParticipant(
                            expandedParticipant === participant.name ? null : participant.name
                          )}
                          className="w-full p-3 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="text-sm font-medium text-gray-800">
                              {participant.name}
                            </span>
                            <span className="text-xs text-gray-600 bg-blue-100 px-2 py-1 rounded">
                              {participant.role}
                            </span>
                            <span className="text-xs text-gray-500">
                              Pass: <span className="font-medium">{editingPasses[participant.name] || participant.pass}</span>
                            </span>
                            {(editingPasses[participant.name] || participant.pass) !== participant.pass && (
                              <div className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800">
                                Ändrad
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            {expandedParticipant === participant.name ? (
                              <ChevronUp className="w-4 h-4 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                        </button>

                        {/* Pass Selection Grid - Expandable */}
                        {expandedParticipant === participant.name && (
                          <div className="p-3 border-t border-gray-200 bg-gray-50">
                            <div className="grid grid-cols-4 gap-2">
                              {huntingStands.map((stand, standIndex) => {
                                const isOccupied = allParticipants.some(p => 
                                  p.name !== participant.name && 
                                  (editingPasses[p.name] || p.pass) === stand.name
                                );
                                const isSelected = (editingPasses[participant.name] || participant.pass) === stand.name;
                                
                                return (
                                  <button
                                    key={standIndex}
                                    onClick={() => handlePassAssignment(participant.name, stand.name)}
                                    className={`p-2 text-xs rounded border transition-colors ${
                                      isSelected
                                        ? 'bg-blue-500 text-white border-blue-600'
                                        : isOccupied
                                        ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed line-through'
                                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                    }`}
                                    disabled={isOccupied}
                                    title={isOccupied ? 'Pass upptaget' : `Tilldela ${stand.name}`}
                                  >
                                    {stand.name}
                                  </button>
                                );
                              })}
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-200">
                              <button
                                onClick={() => handlePassAssignment(participant.name, 'N/A')}
                                className="px-3 py-1 text-xs bg-gray-300 hover:bg-gray-400 text-gray-700 rounded transition-colors"
                              >
                                Ingen pass
                              </button>
                              
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => {
                                    // Cancel changes for this participant
                                    const newEditing = { ...editingPasses };
                                    delete newEditing[participant.name];
                                    setEditingPasses(newEditing);
                                    setExpandedParticipant(null);
                                  }}
                                  className="px-3 py-1 text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 rounded transition-colors"
                                >
                                  Avbryt
                                </button>
                                
                                <button
                                  onClick={savePassAssignments}
                                  className="px-3 py-1 text-xs bg-green-500 hover:bg-green-600 text-white rounded transition-colors"
                                  disabled={Object.keys(editingPasses).length === 0}
                                >
                                  Spara ändringar
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
            
          {/* Voice Observations section */}
          <div className="bg-white border border-black rounded-lg mb-4">
            <div className="p-3 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Mic className="w-5 h-5 text-gray-600" />
                  <h3 className="text-sm font-semibold text-gray-800" style={{ fontFamily: 'Rockwell, serif' }}>
                    Röstobservationer ({voiceObservations?.length || 0})
                  </h3>
                </div>
              </div>
            </div>
            
            <div className="p-3">
              <div className="max-h-64 overflow-y-auto space-y-2">
                {voiceObservations && voiceObservations.length > 0 ? (
                  voiceObservations.map((obs, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded border">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full" />
                        <span className="text-sm font-medium text-gray-800">
                          {obs.participantName}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-600">
                          {new Date(obs.timestamp).toLocaleTimeString('sv-SE', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                        <button
                          onClick={() => {
                            const audioBlob = base64ToBlob(obs.audioData, 'audio/webm');
                            const audioUrl = URL.createObjectURL(audioBlob);
                            const audio = new Audio(audioUrl);
                            audio.play();
                          }}
                          className="px-2 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded transition-colors"
                        >
                          Spela upp
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    Inga röstobservationer ännu
                  </p>
                )}
              </div>
            </div>
          </div>

        {/* Navigation section */}
        <div className="mt-6 flex justify-center space-x-4">
          <button 
            onClick={goToHuntLeaderStand}
            className="px-4 py-2 bg-white hover:bg-gray-50 text-black border border-black rounded-lg transition-colors flex items-center space-x-2"
          >
            <MapPin className="w-4 h-4" />
            <span>Visa mitt pass</span>
          </button>

          <button 
            onClick={handleCloseHunt}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white border border-red-600 rounded-lg transition-colors"
          >
            Avsluta jakt
          </button>
        </div>
      </div>
    </div>

      {/* Hunt Start Warning Modal */}
      {huntStartWarning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="flex items-center space-x-2 text-orange-600 mb-4">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="font-semibold">Varning</h3>
            </div>
            <p className="text-gray-700 mb-4">
              Följande jägare har inte markerat att de är redo:
            </p>
            <ul className="list-disc list-inside mb-6 space-y-1">
              {huntStartWarning.notReadyHunters.map(hunter => (
                <li key={hunter} className="text-gray-600">{hunter}</li>
              ))}
            </ul>
            <div className="flex space-x-3">
              <button
                onClick={() => setHuntStartWarning(null)}
                className="flex-1 px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Avbryt
              </button>
              <button
                onClick={() => {
                  // Force start despite warning
                  setHuntStartWarning(null);
                  setHuntStatus('active');
                  console.log('Hunt started despite not all hunters being ready - SAFETY OVERRIDE');
                }}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors text-sm font-medium"
              >
                Starta ändå
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
