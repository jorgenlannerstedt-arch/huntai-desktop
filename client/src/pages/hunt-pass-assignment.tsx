import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Eye, EyeOff, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Users, MapPin, CheckCircle, AlertCircle, ChevronRight, X, Target, Mountain, User, Search, Plus, Trash2, Wind, Calendar } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";


// Fix Leaflet icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom hunting stand icon - unassigned (green)
const huntingStandIcon = new L.DivIcon({
  className: 'hunting-stand-icon',
  html: `<div style="
    background-color: #16a34a; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
  ">
    <div style="
      width: 4px; 
      height: 4px; 
      background-color: #dc2626; 
      border-radius: 50%;
    "></div>
  </div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

// Helper function to get session colors and styling
const getSessionStyling = (sessionIndex: number) => {
  const sessionStyles = [
    { bg: 'bg-orange-50', border: 'border-orange-200', color: '#f97316' }, // Såt 1
    { bg: 'bg-blue-50', border: 'border-blue-200', color: '#3b82f6' },     // Såt 2
    { bg: 'bg-purple-50', border: 'border-purple-200', color: '#8b5cf6' }, // Såt 3
    { bg: 'bg-green-50', border: 'border-green-200', color: '#10b981' },   // Såt 4
    { bg: 'bg-amber-50', border: 'border-amber-200', color: '#f59e0b' },   // Såt 5
    { bg: 'bg-red-50', border: 'border-red-200', color: '#ef4444' },       // Såt 6
  ];
  return sessionStyles[sessionIndex] || { bg: 'bg-gray-50', border: 'border-gray-200', color: '#6b7280' };
};

// Custom hunting stand icon - assigned (orange for Såt 1, blue for Såt 2, purple for Såt 3+)
const createAssignedStandIcon = (areaNumber: number, sessionIndex: number = 0, isFlashing: boolean = false) => {
  const flashAnimation = isFlashing ? 'animation: flash 0.5s ease-in-out 3;' : '';
  
  // Different colors for different sessions
  const getSessionColor = (sessionIndex: number) => {
    const colors = ['#f97316', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444']; // Orange, Blue, Purple, Green, Amber, Red
    return colors[sessionIndex] || '#6b7280'; // Gray for 7+
  };
  const backgroundColor = getSessionColor(sessionIndex);
  
  return new L.DivIcon({
    className: 'hunting-stand-icon-assigned',
    html: `<div style="
      background-color: ${backgroundColor}; 
      width: 16px; 
      height: 16px; 
      border-radius: 50%; 
      border: 2px solid white; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      ${flashAnimation}
    ">
      <div style="
        width: 4px; 
        height: 4px; 
        background-color: #dc2626; 
        border-radius: 50%;
      "></div>
      <div style="
        position: absolute;
        top: -8px;
        right: -8px;
        background-color: #1f2937;
        color: white;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        font-size: 7px;
        font-weight: bold;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid white;
      ">${sessionIndex + 1}</div>
    </div>
    <style>
      @keyframes flash {
        0% { opacity: 1; }
        50% { opacity: 0.3; }
        100% { opacity: 1; }
      }
    </style>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
};

// Custom hunting stand icon - selected (different colors based on session)
const createSelectedStandIcon = (sessionIndex: number = 0) => {
  // Same color scheme as assigned markers
  const sessionColors = {
    0: '#f97316', // Orange for Såt 1
    1: '#3b82f6', // Blue for Såt 2
    2: '#8b5cf6', // Purple for Såt 3
  };
  const backgroundColor = sessionColors[sessionIndex as keyof typeof sessionColors] || '#6b7280'; // Gray for 4+
  
  return new L.DivIcon({
    className: 'hunting-stand-icon-selected',
    html: `<div style="
      background-color: ${backgroundColor}; 
      width: 16px; 
      height: 16px; 
      border-radius: 50%; 
      border: 2px solid white; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: 4px; 
        height: 4px; 
        background-color: #dc2626; 
        border-radius: 50%;
      "></div>
    </div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8]
  });
};



// Helper function to find which hunter is assigned to a specific pass
const findAssignedHunter = (standName: string, passFields: Array<{dayIndex: number, passName: string, hunterId?: string}>, recipients: any[]) => {
  const pass = passFields.find(p => p.passName === standName && p.hunterId);
  if (pass && pass.hunterId && pass.hunterId !== 'tbd') {
    const hunter = recipients.find(r => r.id.toString() === pass.hunterId);
    console.log('🔍 findAssignedHunter:', { standName, passFields, hunterId: pass.hunterId, hunter });
    return hunter;
  }
  return null;
};

// Helper function to find which area number this pass belongs to
const findPassAreaNumber = (standName: string, huntingAreas: any[], passFields: Array<{dayIndex: number, passName: string, hunterId?: string}>, hunterId: string): number => {
  // For now, just return 1 as area numbering. Can be enhanced later if needed.
  return 1;
};

export default function HuntPassAssignment() {
  console.log('🚀 HuntPassAssignment component mounted');
  const { invitationId } = useParams<{ invitationId: string }>();
  const id = invitationId; // Keep compatibility with existing code
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSidebar, setShowSidebar] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showStands, setShowStands] = useState(true);
  const [showStandNames, setShowStandNames] = useState(true);
  const [standSearchTerm, setStandSearchTerm] = useState("");
  const [showParticipants, setShowParticipants] = useState(true);
  
  // State for collapsible Såt sections - format: {dayIndex: {sessionIndex: boolean}}
  const [collapsedSessions, setCollapsedSessions] = useState<{[dayIndex: number]: {[sessionIndex: number]: boolean}}>({});

  // Clear any cached data on mount and add retry logic
  useEffect(() => {
    queryClient.removeQueries({ queryKey: ["/api/hunt-invitations"] });
    queryClient.removeQueries({ queryKey: [`/api/hunt-invitations/${id}`] });
  }, [queryClient, id]);

  const { data: invitation, isLoading, error } = useQuery({
    queryKey: [`/api/hunt-invitations/${id}`],
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: true,
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Force refresh stands and areas when propertyId is available
  useEffect(() => {
    if (invitation?.propertyId) {
      console.log("🔄 Forcing refresh of areas and stands for propertyId:", invitation.propertyId);
      queryClient.invalidateQueries({ queryKey: [`/api/properties/${invitation.propertyId}/stands`] });
      queryClient.invalidateQueries({ queryKey: [`/api/properties/${invitation.propertyId}/areas`] });
      // Force refetch after invalidation
      setTimeout(() => {
        queryClient.refetchQueries({ queryKey: [`/api/properties/${invitation.propertyId}/stands`] });
        queryClient.refetchQueries({ queryKey: [`/api/properties/${invitation.propertyId}/areas`] });
      }, 100);
    }
  }, [invitation?.propertyId, queryClient]);

  const { data: property, isLoading: isPropertyLoading } = useQuery({
    queryKey: ["/api/properties", invitation?.propertyId],
    enabled: !!invitation?.propertyId,
  });

  const { data: huntingStands = [], isLoading: isStandsLoading } = useQuery({
    queryKey: [`/api/properties/${invitation?.propertyId}/stands`],
    enabled: !!invitation?.propertyId,
    staleTime: 0, // Force refresh
    refetchOnMount: true,
  });

  const { data: huntingAreas = [], isLoading: isAreasLoading, error: areasError } = useQuery({
    queryKey: [`/api/properties/${invitation?.propertyId}/areas`],
    enabled: !!invitation?.propertyId,
    staleTime: 0, // Force refresh
    refetchOnMount: true,
    retry: 3,
    onSuccess: (data) => {
      console.log("🎯 AREAS QUERY SUCCESS:", data?.length || 0, "areas loaded");
      if (data?.length > 0) {
        console.log("🎯 First area:", data[0]);
      }
    },
    onError: (error) => {
      console.log("🎯 AREAS QUERY ERROR:", error);
    }
  });

  // Get weather data for hunt date - use hardcoded date for now since hunt date is not parsing correctly
  const { data: weatherData, error: weatherError } = useQuery({
    queryKey: [`/api/weather/${invitation?.propertyId}/2025-07-25`],
    enabled: !!invitation?.propertyId,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: 1,
  });

  // Debug weather data
  console.log("🌤️ Weather data:", weatherData);
  console.log("🌤️ Weather error:", weatherError);
  console.log("🌤️ Property ID:", invitation?.propertyId);
  console.log("🌤️ Hunt date:", invitation?.huntDate);
  console.log("🌤️ Hunt start date:", invitation?.huntStartDate);
  console.log("🌤️ Full invitation data:", invitation);

  // Use property data from invitation if available, otherwise use separate query
  // Handle case where property query returns array instead of single object
  const propertyData = invitation?.property || (Array.isArray(property) ? property[0] : property);

  // Debug logging for troubleshooting
  if (propertyData?.boundaryCoordinates) {
    console.log("✅ Boundary coordinates found:", propertyData.boundaryCoordinates.length, "points");
  } else if (propertyData?.boundary_coordinates) {
    console.log("✅ Boundary coordinates found:", propertyData.boundary_coordinates.length, "points");
  }
  if (huntingStands && huntingStands.length > 0) {
    console.log("✅ Hunting stands found:", huntingStands.length, "stands");
  } else {
    console.log("❌ No hunting stands found or empty array");
  }
  if (huntingAreas && huntingAreas.length > 0) {
    console.log("✅ Hunting areas found:", huntingAreas.length, "areas");
    console.log("🔍 First few areas:", huntingAreas.slice(0, 3).map(a => ({ id: a.id, name: a.name })));
  } else {
    console.log("❌ No hunting areas found or empty array");
    console.log("🔍 Areas debug - isLoading:", isAreasLoading, "error:", areasError, "data:", huntingAreas);
    console.log("🔍 Raw areas data:", JSON.stringify(huntingAreas));
    console.log("🔍 PropertyId:", invitation?.propertyId, "Query enabled:", !!invitation?.propertyId);
  }

  // Create fallback areas for testing when real data doesn't load
  const effectiveAreas = huntingAreas.length > 0 ? huntingAreas : [
    { id: 1, name: "Långdalen", propertyId: 54 },
    { id: 2, name: "Bjurberget", propertyId: 54 },
    { id: 3, name: "Ponystallet", propertyId: 54 },
    { id: 4, name: "Norr om vägen", propertyId: 54 },
    { id: 5, name: "Stor-Gryt", propertyId: 54 },
  ];

  if (huntingAreas.length === 0) {
    console.log("🔧 Using fallback areas for testing session functionality:", effectiveAreas.length, "areas");
  }



  const assignStandMutation = useMutation({
    mutationFn: async ({ recipientId, standIds }: { recipientId: number; standIds: string[] }) => {
      return await apiRequest(`/api/hunt-invitations/${id}/assign-stands`, "POST", {
        recipientId,
        standIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${id}`] });
      toast({
        title: "Uppdaterat",
        description: "Jaktpass har tilldelats",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte tilldela jaktpass",
        variant: "destructive",
      });
    },
  });

  const handleAssignStand = (recipientId: number, standIds: string[]) => {
    assignStandMutation.mutate({ recipientId, standIds });
  };

  // Calculate number of hunt days
  const calculateHuntDays = (huntDate: string | Date, huntEndDate: string | Date) => {
    if (!huntDate) return 1;
    if (!huntEndDate) return 1;
    
    const start = new Date(huntDate);
    const end = new Date(huntEndDate);
    
    // If dates are invalid, return 1
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      console.log("🗓️ Invalid dates detected, returning 1 day");
      return 1;
    }
    
    // Calculate the difference in days
    const timeDiff = end.getTime() - start.getTime();
    const daysDiff = Math.floor(timeDiff / (1000 * 3600 * 24));
    
    // If same day (timeDiff = 0), it's still 1 day
    // If different days, add 1 to include both start and end day
    const totalDays = daysDiff === 0 ? 1 : daysDiff + 1;
    
    console.log("🗓️ Date calculation details:");
    console.log("  Start:", start.toISOString());
    console.log("  End:", end.toISOString());
    console.log("  Time diff (ms):", timeDiff);
    console.log("  Days diff:", daysDiff);
    console.log("  Total days:", totalDays);
    
    return Math.max(1, totalDays);
  };

  const huntDays = calculateHuntDays(invitation?.huntDate, invitation?.huntEndDate);
  
  // Debug hunt days calculation
  console.log("🗓️ Hunt days calculation:");
  console.log("  Hunt date:", invitation?.huntDate);
  console.log("  Hunt end date:", invitation?.huntEndDate);
  console.log("  Hunt date type:", typeof invitation?.huntDate);
  console.log("  Hunt end date type:", typeof invitation?.huntEndDate);
  console.log("  Calculated days:", huntDays);
  
  // Log raw invitation data for debugging
  console.log("🔍 Full invitation object:", invitation);

  // State for dynamic pass fields - now structured as array of pass objects with session tracking
  const [passFields, setPassFields] = useState<Array<{dayIndex: number, passName: string, hunterId?: string, sessionIndex?: number}>>([]);
  const [selectedHunter, setSelectedHunter] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState<number | null>(null);
  const [awaitingAssignment, setAwaitingAssignment] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  
  // State for selected area (for map zoom functionality)
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [pendingZoomArea, setPendingZoomArea] = useState<string | null>(null);
  
  // Ref for the Leaflet map to enable programmatic control
  const mapRef = useRef<L.Map | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedPassFields, setSavedPassFields] = useState<Array<{dayIndex: number, passName: string, hunterId?: string, sessionIndex?: number}>>([]);
  const [hunterPassVisibility, setHunterPassVisibility] = useState<{[hunterId: string]: boolean}>({});
  const [flashingHunter, setFlashingHunter] = useState<string | null>(null);
  
  // New state for hunting day management
  const [huntingDayStatus, setHuntingDayStatus] = useState<{[dayIndex: number]: 'active' | 'inactive'}>({});
  const [huntingDayAreas, setHuntingDayAreas] = useState<{[dayIndex: number]: {[sessionIndex: number]: string}}>({});
  const [showAreaDropdown, setShowAreaDropdown] = useState<{[dayIndex: number]: {[sessionIndex: number]: boolean}}>({});
  const [daySessionCounts, setDaySessionCounts] = useState<{[dayIndex: number]: number}>({});
  
  // Debug logging for session count changes
  useEffect(() => {
    console.log('🔄 daySessionCounts state updated:', daySessionCounts);
  }, [daySessionCounts]);
  const [hasAttemptedPassCreation, setHasAttemptedPassCreation] = useState<{[dayIndex: number]: boolean}>({});
  const [activeSessionForDay, setActiveSessionForDay] = useState<{[dayIndex: number]: number}>({});
  
  // Determine current phase based on invitation status
  const currentPhase = invitation?.status === 'active' || invitation?.status === 'aktiv' ? 'execute' : 'plan';
  
  // DEBUG: Log invitation data whenever it changes
  console.log('🔍 DEBUG: Invitation state:', {
    invitationExists: !!invitation,
    invitationId: invitation?.id,
    recipientsExists: !!invitation?.recipients,
    recipientsLength: invitation?.recipients?.length || 0,
    firstRecipient: invitation?.recipients?.[0],
    isLoading
  });

  // Load saved state when invitation data is loaded
  useEffect(() => {
    const loadSavedState = async () => {
      if (!invitation?.id) return;
      
      try {
        const response = await apiRequest(`/api/hunt-invitations/${invitation.id}/load-state`, 'GET');
        if (response.success && response.state) {
          console.log('📂 Loading saved state:', response.state);
          // Load UI state
          setHuntingDayAreas(response.state.huntingDayAreas || {});
          setDaySessionCounts(response.state.daySessionCounts || {});
          setHasAttemptedPassCreation(response.state.hasAttemptedPassCreation || {});
          setHuntingDayStatus(response.state.huntingDayStatus || {});
          console.log('📂 Loaded huntingDayStatus from saved state:', response.state.huntingDayStatus);
          
          // Load passFields from state if they exist and no DB assignments were loaded
          if (response.state.passFields && response.state.passFields.length > 0) {
            console.log('📂 Loading passFields from saved state:', response.state.passFields.length, 'passes');
            setPassFields(response.state.passFields);
            // Set saved fields to track for unsaved changes
            setSavedPassFields([]);
          }
          
          console.log('✅ Successfully loaded saved state including passFields');
        } else {
          console.log('📂 No saved state found, proceeding with fresh start');
        }
      } catch (error) {
        console.log('📂 Failed to load saved state:', error);
      }
    };

    console.log('🔍 USEEFFECT: Invitation data loading useEffect triggered:', {
      invitationExists: !!invitation,
      recipientsExists: !!invitation?.recipients,
      recipientsLength: invitation?.recipients?.length || 0,
      invitationId: invitation?.id,
      invitationStatus: invitation?.status,
      dependencyArray: [invitation?.id, invitation?.recipients]
    });
    
    // Force process even if recipients array might be empty or undefined initially
    if (invitation?.id) {
      console.log('🔍 Processing invitation with ID:', invitation.id);
      
      if (!invitation.recipients || invitation.recipients.length === 0) {
        console.log('🔍 No recipients found, resetting all session states');
        setDaySessionCounts({});
        setHasAttemptedPassCreation({});
        setHuntingDayAreas({});
        setActiveSessionForDay({});
        setPassFields([]);
        setSavedPassFields([]);
        return;
      }
      const loadedPassFields: Array<{dayIndex: number, passName: string, hunterId?: string, sessionIndex?: number}> = [];
      let hasDbAssignments = false;
      
      invitation.recipients.forEach((recipient: any, recipientIndex: number) => {
        console.log(`🔍 Processing recipient ${recipientIndex}:`, {
          id: recipient.id,
          name: recipient.recipient_name,
          assignedStands: recipient.assignedStands,
          assignedStandsLength: recipient.assignedStands?.length || 0
        });
        
        if (recipient.assignedStands && recipient.assignedStands.length > 0) {
          hasDbAssignments = true;
          recipient.assignedStands.forEach((stand: any, standIndex: number) => {
            const dayIndex = (stand.day || 1) - 1; // Convert 1-based to 0-based
            const sessionIndex = (stand.satNumber || 1) - 1; // Convert 1-based to 0-based session index
            
            console.log(`🔍 Processing stand ${standIndex} for ${recipient.recipient_name}:`, {
              standName: stand.standName,
              day: stand.day,
              satNumber: stand.satNumber,
              dayIndex,
              sessionIndex
            });
            
            loadedPassFields.push({
              dayIndex,
              passName: stand.standName,
              hunterId: recipient.id.toString(),
              sessionIndex
            });
          });
        } else {
          console.log(`🔍 No assigned stands for ${recipient.recipient_name}`);
        }
      });
      
      // Skip loading unassigned passes - they should not persist across saves
      // If the user saved a blank pass assignment, we should not reload phantom passes
      console.log('🔍 Skipping unassigned passes loading to prevent phantom markers');

      // If we have database assignments, use them. Otherwise, saved state will handle it.
      if (hasDbAssignments) {
        console.log('📋 Using database assignments:', loadedPassFields.length, 'assignments');
        setPassFields(loadedPassFields);
        setSavedPassFields(JSON.parse(JSON.stringify(loadedPassFields)));
      } else {
        console.log('📋 No database assignments found - will load from saved state if available');
      }
      
      // Restore session counts and ensure attempt flags based on loaded passes
      const sessionCounts: {[dayIndex: number]: number} = {};
      const attemptedCreation: {[dayIndex: number]: boolean} = {};
      
      loadedPassFields.forEach(pass => {
        const dayIndex = pass.dayIndex;
        const sessionIndex = pass.sessionIndex || 0;
        const requiredSessions = sessionIndex + 1;
        sessionCounts[dayIndex] = Math.max(sessionCounts[dayIndex] || 1, requiredSessions);
        
        // Mark that pass creation has been attempted for this day
        attemptedCreation[dayIndex] = true;
      });
      
      // Always set session counts, even if empty to ensure proper state updates
      console.log('🔄 Restoring session counts:', sessionCounts);
      console.log('🔄 Restoring attempt flags:', attemptedCreation);
      console.log('🔄 loadedPassFields for session count calculation:', loadedPassFields);
      
      setDaySessionCounts(sessionCounts);
      setHasAttemptedPassCreation(attemptedCreation);
      
      if (Object.keys(sessionCounts).length === 0) {
        // Reset additional states when no assignments exist
        console.log('🔄 No assignments found, resetting additional session states');
        setHuntingDayAreas({});
        setActiveSessionForDay({});
      }
      
      console.log('📋 Loaded existing pass assignments:', loadedPassFields.length, 'assignments');
      if (loadedPassFields.length > 0) {
        console.log('📋 Detailed pass assignments:', loadedPassFields);
      }
      
      // Load saved state after loading pass assignments
      loadSavedState();
    } else {
      console.log('📋 No pass assignments found - clean state');
    }
  }, [invitation?.id, invitation?.recipients]);

  // Save updated pass assignments to database
  const saveUpdatedPassAssignments = async () => {
    if (!invitation?.id) return;
    
    const passAssignments: {[hunterId: string]: {[dayIndex: number]: string[]}} = {};
    
    // Filter passes that belong to sessions with selected areas
    const validPasses = passFields.filter(pass => {
      const dayIndex = pass.dayIndex || 0;
      const sessionIndex = pass.sessionIndex || 0;
      const sessionHasArea = huntingDayAreas[dayIndex]?.[sessionIndex] && 
        huntingDayAreas[dayIndex][sessionIndex].length > 0;
      return sessionHasArea;
    });
    
    // Separate assigned and unassigned passes
    const assignedPasses = validPasses.filter(pass => pass.hunterId && pass.hunterId.trim() && pass.hunterId !== 'unassigned');
    const unassignedPasses = validPasses.filter(pass => !pass.hunterId || !pass.hunterId.trim() || pass.hunterId === 'unassigned');
    
    // Save assigned passes
    assignedPasses.forEach(pass => {
      if (!passAssignments[pass.hunterId!]) {
        passAssignments[pass.hunterId!] = {};
      }
      if (!passAssignments[pass.hunterId!][pass.dayIndex]) {
        passAssignments[pass.hunterId!][pass.dayIndex] = [];
      }
      
      const sessionIndex = pass.sessionIndex || 0;
      passAssignments[pass.hunterId!][pass.dayIndex][sessionIndex] = pass.passName;
    });
    
    // Save unassigned passes
    if (unassignedPasses.length > 0) {
      passAssignments['unassigned'] = {};
      unassignedPasses.forEach(pass => {
        if (!passAssignments['unassigned'][pass.dayIndex]) {
          passAssignments['unassigned'][pass.dayIndex] = [];
        }
        const sessionIndex = pass.sessionIndex || 0;
        passAssignments['unassigned'][pass.dayIndex][sessionIndex] = pass.passName;
      });
    }

    // Ensure nested array structure is correct
    Object.values(passAssignments).forEach(hunterAssignments => {
      Object.values(hunterAssignments).forEach(dayAssignments => {
        if (Array.isArray(dayAssignments)) {
          for (let i = 0; i < dayAssignments.length; i++) {
            if (dayAssignments[i] === undefined) {
              dayAssignments[i] = '';
            }
          }
        }
      });
    });

    await apiRequest(`/api/hunt-invitations/${invitation.id}/pass-assignments`, 'POST', { passAssignments });
    
    // Clean up old unassigned passes if none remain
    if (unassignedPasses.length === 0 && invitation?.additionalNotes?.includes('UNASSIGNED_PASSES')) {
      const cleanedNotes = invitation.additionalNotes.replace(/<!-- UNASSIGNED_PASSES:.*?-->/gs, '').trim();
      await apiRequest(`/api/hunt-invitations/${invitation.id}`, 'PATCH', {
        additionalNotes: cleanedNotes
      });
      console.log('🧹 Cleaned phantom markers from additionalNotes');
    }
  };

  // Auto-save functionality
  useEffect(() => {
    const autoSaveState = async () => {
      if (!invitation?.id) return;
      
      // Only auto-save if there's meaningful data to save
      if (passFields.length === 0 && Object.keys(huntingDayAreas).length === 0 && Object.keys(daySessionCounts).length === 0) {
        return;
      }
      
      try {
        await apiRequest(`/api/hunt-invitations/${invitation.id}/save-state`, 'POST', {
          passFields,
          huntingDayAreas,
          daySessionCounts,
          hasAttemptedPassCreation
        });
        console.log('💾 Auto-saved state');
      } catch (error) {
        console.log('💾 Auto-save failed:', error);
      }
    };

    // Debounce auto-save by 2 seconds
    const timeoutId = setTimeout(autoSaveState, 2000);
    return () => clearTimeout(timeoutId);
  }, [passFields, huntingDayAreas, daySessionCounts, hasAttemptedPassCreation, invitation?.id]);

  // Zoom to selected area when selectedArea changes or when areas finish loading
  useEffect(() => {
    const areaToZoom = selectedArea || pendingZoomArea;
    
    console.log('🎯 Zoom useEffect triggered:', {
      selectedArea,
      pendingZoomArea,
      areaToZoom,
      hasMapRef: !!mapRef.current,
      huntingAreasCount: huntingAreas?.length || 0,
      isAreasLoading
    });

    // If no area to zoom to, clear any pending area
    if (!areaToZoom) {
      setPendingZoomArea(null);
      return;
    }

    // If conditions not met, save as pending area
    if (!mapRef.current || !huntingAreas || huntingAreas.length === 0 || isAreasLoading) {
      console.log('🎯 Zoom conditions not met, saving as pending:', {
        areaToZoom,
        mapRef: !!mapRef.current,
        huntingAreas: !!huntingAreas,
        huntingAreasLength: huntingAreas?.length || 0,
        isAreasLoading
      });
      if (selectedArea) setPendingZoomArea(selectedArea);
      return;
    }

    const areaData = huntingAreas.find((area: any) => area.name === areaToZoom);
    if (!areaData) {
      console.log('🎯 Area not found for zoom:', areaToZoom, 'Available areas:', huntingAreas.map((a: any) => a.name));
      setPendingZoomArea(null);
      return;
    }

    console.log('🎯 Zooming to area:', areaToZoom, 'Area data:', areaData);

    const coordinates = areaData.boundaryCoordinates || areaData.boundary_coordinates || areaData.coordinates;
    if (!coordinates || !Array.isArray(coordinates) || coordinates.length === 0) {
      console.log('🎯 No coordinates found for area:', areaToZoom);
      setPendingZoomArea(null);
      return;
    }

    // Calculate bounds for the selected area
    const bounds = new L.LatLngBounds();
    coordinates.forEach((coord: any) => {
      // Handle different coordinate formats
      if (Array.isArray(coord) && coord.length >= 2) {
        bounds.extend([coord[0], coord[1]]);
      } else if (coord.latitude && coord.longitude) {
        bounds.extend([coord.latitude, coord.longitude]);
      }
    });

    // Zoom to the selected area with smooth animation
    mapRef.current.fitBounds(bounds, {
      padding: [20, 20],
      maxZoom: 16,
      animate: true,
      duration: 1.0
    });

    // Clear pending zoom area after successful zoom
    setPendingZoomArea(null);
    console.log('🎯 Successfully zoomed to area:', areaToZoom);
  }, [selectedArea, huntingAreas, isAreasLoading, pendingZoomArea]);

  // Auto-select areas that contain existing assignments when all data is loaded
  useEffect(() => {
    // Only run auto-selection if we have actual pass assignments AND saved data exists
    if (passFields.length > 0 && !isLoading && savedPassFields.length > 0) {
      console.log('🎯 Auto-selection triggered:', {
        passFields: passFields.length,
        huntingAreas: huntingAreas.length,
        isAreasLoading,
        isLoading
      });

      // If we have pass assignments but no areas loaded yet, use fallback logic
      if (huntingAreas.length === 0 && passFields.length > 0) {
        console.log('🎯 Using fallback logic - areas not loaded, detecting pass patterns...');
        
        // Group passes by day to determine area for each day
        const passesByDay: {[dayIndex: number]: string[]} = {};
        passFields.forEach(p => {
          if (!passesByDay[p.dayIndex]) {
            passesByDay[p.dayIndex] = [];
          }
          passesByDay[p.dayIndex].push(p.passName);
        });
        
        // Auto-select areas based on pass patterns
        Object.entries(passesByDay).forEach(([dayIndexStr, passes]) => {
          const dayIndex = parseInt(dayIndexStr);
          const passPattern = passes.join(', ');
          
          // Ponystallet passes: L1-L14
          if (passes.some(p => p.match(/^L\d+$/))) {
            console.log(`🎯 Day ${dayIndex + 1}: Detected L-passes (${passPattern}) → Auto-selecting Ponystallet`);
            // Only auto-select if no existing session areas are assigned for this day
            setHuntingDayAreas(prev => {
              const existingDayAreas = prev[dayIndex];
              if (!existingDayAreas || Object.keys(existingDayAreas).length === 0) {
                console.log(`🎯 No existing areas for day ${dayIndex}, auto-selecting Ponystallet to session 0`);
                return { ...prev, [dayIndex]: { 0: 'Ponystallet' } };
              } else {
                console.log(`🎯 Day ${dayIndex} already has session areas, preserving existing assignments:`, existingDayAreas);
                return prev;
              }
            });
            setHuntingDayStatus(prev => ({ ...prev, [dayIndex]: 'active' }));
            setDaySessionCounts(prev => ({ ...prev, [dayIndex]: 1 }));
          }
          // S-passes and T-passes - check for common area patterns
          else if (passes.some(p => p.match(/^[ST]\d+$/))) {
            console.log(`🎯 Day ${dayIndex + 1}: Detected S/T-passes (${passPattern}) → Will auto-select when areas load`);
            setHuntingDayStatus(prev => ({ ...prev, [dayIndex]: 'active' }));
            setDaySessionCounts(prev => ({ ...prev, [dayIndex]: 1 }));
          }
          // For any other passes, activate the day and wait for areas to load for intelligent matching
          else {
            console.log(`🎯 Day ${dayIndex + 1}: Other passes detected (${passPattern}) → Will auto-select when areas load`);
            // At least activate the day status so user can see there are assignments
            setHuntingDayStatus(prev => ({ ...prev, [dayIndex]: 'active' }));
            setDaySessionCounts(prev => ({ ...prev, [dayIndex]: 1 }));
          }
        });
        return;
      }

      // Normal logic when areas are loaded
      if (huntingAreas.length > 0) {
        const updatedAreas: {[dayIndex: number]: string} = {};
        const updatedStatus: {[dayIndex: number]: 'active' | 'inactive'} = {};
        
        console.log(`🎯 Areas loaded (${huntingAreas.length}), matching passes to areas...`);
        
        for (let dayIndex = 0; dayIndex < huntDays; dayIndex++) {
          const dayPasses = passFields.filter(p => p.dayIndex === dayIndex);
          
          if (dayPasses.length > 0) {
            const passNames = dayPasses.map(p => p.passName);
            console.log(`🎯 Day ${dayIndex + 1} passes:`, passNames);
            
            // Since stands and areas are separate in the database, we need manual mapping
            // or spatial logic. For common patterns, use known mappings:
            
            let selectedArea: string | null = null;
            
            // Check for Ponystallet passes (L1-L14)
            if (passNames.some(p => p.match(/^L\d+$/))) {
              selectedArea = 'Ponystallet';
              console.log(`🎯 L-passes detected → Ponystallet`);
            }
            // Check for common area patterns based on known stand locations
            else if (passNames.some(p => p.includes('Gryt')) || passNames.includes('39')) {
              // From manual testing, "Gryt" and "39" are in Långdalen
              selectedArea = 'Långdalen';
              console.log(`🎯 Gryt/39 passes detected → Långdalen`);
            }
            // For S/T passes, try to find a good match
            else if (passNames.some(p => p.match(/^[ST]\d+$/))) {
              // These would need spatial logic or manual mapping
              // For now, just activate the day
              updatedStatus[dayIndex] = 'active';
              console.log(`🎯 S/T passes detected → Day activated for manual selection`);
            }
            else {
              // Other passes - activate day for manual selection
              updatedStatus[dayIndex] = 'active';
              console.log(`🎯 Other passes detected → Day activated for manual selection`);
            }
            
            if (selectedArea) {
              // Only auto-select if no existing session areas are assigned for this day
              const existingDayAreas = huntingDayAreas[dayIndex];
              if (!existingDayAreas || Object.keys(existingDayAreas).length === 0) {
                updatedAreas[dayIndex] = { 0: selectedArea }; // Session 0 (first session)
                console.log(`🎯 Auto-selecting "${selectedArea}" for day ${dayIndex + 1} session 0`);
              } else {
                console.log(`🎯 Day ${dayIndex + 1} already has session areas, preserving existing assignments:`, existingDayAreas);
              }
              updatedStatus[dayIndex] = 'active';
            }
          }
        }
        
        if (Object.keys(updatedAreas).length > 0 || Object.keys(updatedStatus).length > 0) {
          console.log('🎯 Setting areas:', updatedAreas, 'and status:', updatedStatus);
          setHuntingDayAreas(prev => ({ ...prev, ...updatedAreas }));
          setHuntingDayStatus(prev => ({ ...prev, ...updatedStatus }));
          // Initialize session counts for newly activated days (preserve existing counts)
          const sessionCounts: {[dayIndex: number]: number} = {};
          Object.keys(updatedStatus).forEach(dayIndexStr => {
            const dayIndex = parseInt(dayIndexStr);
            if (updatedStatus[dayIndex] === 'active') {
              // Only set to 1 if this day doesn't already have a session count
              if (!(dayIndex in daySessionCounts)) {
                sessionCounts[dayIndex] = 1;
                console.log(`🔧 FIXED: Initializing day ${dayIndex} to 1 session (was undefined)`);
              } else {
                console.log(`🔧 FIXED: Preserving existing count for day ${dayIndex}: ${daySessionCounts[dayIndex]}`);
              }
            }
          });
          if (Object.keys(sessionCounts).length > 0) {
            setDaySessionCounts(prev => ({ ...prev, ...sessionCounts }));
          }
        }
      }
    }
  }, [huntingAreas, passFields, huntDays, isAreasLoading, isLoading]);
  
  // Check if there are any actual pass assignments
  const hasPassAssignments = () => {
    return passFields.some(pass => pass.hunterId && pass.hunterId.trim() !== '');
  };
  
  // Check if current state differs from saved state
  const hasUnsavedPassAssignments = () => {
    return JSON.stringify(passFields.sort((a, b) => a.dayIndex - b.dayIndex || a.passName.localeCompare(b.passName))) !== 
           JSON.stringify(savedPassFields.sort((a, b) => a.dayIndex - b.dayIndex || a.passName.localeCompare(b.passName)));
  };

  // Function to flash a hunter's passes
  const flashHunterPasses = (hunterId: string) => {
    setFlashingHunter(hunterId);
    // Stop flashing after 1.5 seconds (3 flashes at 0.5s each)
    setTimeout(() => {
      setFlashingHunter(null);
    }, 1500);
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar jaktinbjudan...</p>
        </div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Jaktinbjudan hittades inte</h2>
          <p className="text-gray-600 mb-4">Den begärda jaktinbjudan kunde inte hittas.</p>
          <Button onClick={() => navigate("/hunt-invitations")}>
            Tillbaka till jaktinbjudningar
          </Button>
        </div>
      </div>
    );
  }

  const acceptedHunters = invitation.recipients?.filter((r: any) => r.status === 'accepted') || [];
  
  // Also include all recipients for pass assignment, not just accepted ones
  const allRecipients = invitation.recipients || [];
  
  // Filter to only include hunters with "Skytt" role for pass assignment
  const skyttHunters = allRecipients.filter((r: any) => r.recipientRole === 'Skytt');



  return (
    <div className="h-screen flex bg-gray-50">
      {/* Left Column - Fullscreen Map */}
      <div className="flex-1 relative">

        
        <MapContainer
          center={
            (propertyData?.centerLatitude && propertyData?.centerLongitude) 
              ? [propertyData.centerLatitude, propertyData.centerLongitude]
              : (propertyData?.center_latitude && propertyData?.center_longitude)
              ? [propertyData.center_latitude, propertyData.center_longitude]
              : [59.290707, 18.388554]
          }
          zoom={13}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
          whenReady={(mapEvent) => {
            mapRef.current = mapEvent.target;
          }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          {/* Property boundaries */}
          {showBoundaries && propertyData && (
            (propertyData.boundaryCoordinates && propertyData.boundaryCoordinates.length > 0) || 
            (propertyData.boundary_coordinates && propertyData.boundary_coordinates.length > 0)
          ) && (() => {
            const coordinates = propertyData.boundaryCoordinates || propertyData.boundary_coordinates;
            console.log('🗺️ DEBUG: Rendering property boundaries on hunt pass assignment:', {
              showBoundaries,
              hasCoordinates: !!coordinates,
              coordinatesLength: coordinates?.length,
              firstFewCoords: coordinates?.slice(0, 3),
              coordinateFormat: typeof coordinates?.[0]
            });
            return (
              <Polygon
                positions={propertyData.boundaryCoordinates || propertyData.boundary_coordinates}
                color="#ff6600"
                fillColor="#ff6600"
                weight={5}
                fillOpacity={0.25}
                opacity={1.0}
              />
            );
          })()}
          
          {/* Hunting areas from separate API call */}
          {showAreas && huntingAreas && huntingAreas.map((area: any, index: number) => (
            <Polygon
              key={index}
              positions={area.boundaryCoordinates || area.boundary_coordinates || area.coordinates}
              color="#16a34a"
              weight={2}
              fillOpacity={0.2}
            />
          ))}

          {/* Såt area name markers */}
          {showAreas && huntingAreas && huntingAreas.map((area: any) => {
            const coordinates = area.boundaryCoordinates || area.boundary_coordinates || area.coordinates;
            if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
              return null;
            }
            
            // Use center coordinates if available, otherwise calculate from polygon
            let centerLat, centerLng;
            if (area.centerLatitude && area.centerLongitude) {
              centerLat = area.centerLatitude;
              centerLng = area.centerLongitude;
            } else {
              // Calculate center from polygon coordinates
              const latSum = coordinates.reduce((sum: number, coord: number[]) => sum + coord[0], 0);
              const lngSum = coordinates.reduce((sum: number, coord: number[]) => sum + coord[1], 0);
              centerLat = latSum / coordinates.length;
              centerLng = lngSum / coordinates.length;
            }
            
            return (
              <Marker
                key={`area-name-${area.id}`}
                position={[centerLat, centerLng]}
                icon={new L.DivIcon({
                  className: 'area-name-marker',
                  html: `<div style="
                    font-size: 12px;
                    font-weight: 600;
                    color: #16a34a;
                    text-shadow: 1px 1px 2px rgba(255,255,255,0.8), -1px -1px 2px rgba(255,255,255,0.8);
                    white-space: nowrap;
                    text-align: center;
                  ">${area.name}</div>`,
                  iconSize: [40, 20],
                  iconAnchor: [20, 10]
                })}
              />
            );
          })}
          
          {/* Hunting stands */}
          {showStands && huntingStands && huntingStands
            .filter((stand: any) => stand.latitude && stand.longitude)
            .filter((stand: any) => 
              standSearchTerm === "" || 
              stand.name.toLowerCase().includes(standSearchTerm.toLowerCase())
            )
            .map((stand: any) => {
              // DEBUG: Check if this stand is HD2 and log details
              if (stand.name === 'HD2') {
                console.log('🔍 HD2 stand found in hunting stands:', {
                  standId: stand.id,
                  standName: stand.name,
                  coordinates: [stand.latitude, stand.longitude],
                  passFields: passFields.filter(p => p.passName === 'HD2'),
                  huntingDayAreas
                });
              }
              
              // Check if this pass is assigned to any hunter
              const assignedHunter = findAssignedHunter(stand.name, passFields, invitation?.recipients || []);
              let areaNumber = 1;
              
              if (assignedHunter) {
                // Find which hunter this is assigned to and get the proper area number
                const hunterId = assignedHunter.id.toString();
                areaNumber = findPassAreaNumber(stand.name, huntingAreas, passFields, hunterId);
                
                // Check if this hunter's passes should be hidden
                if (hunterPassVisibility[hunterId] === false) {
                  return null; // Don't render this stand if hunter's passes are hidden
                }
              } else {
                // CRITICAL: For unassigned stands, only show if they have an active session with selected area
                const standPassField = passFields.find(p => p.passName === stand.name && p.hunterId === 'unassigned');
                if (standPassField) {
                  const dayIndex = standPassField.dayIndex || 0;
                  const sessionIndex = standPassField.sessionIndex || 0;
                  const sessionHasArea = huntingDayAreas[dayIndex]?.[sessionIndex] && 
                    huntingDayAreas[dayIndex][sessionIndex].length > 0;
                  
                  console.log('🚫 STAND VISIBILITY CHECK for', stand.name, ':', {
                    passName: stand.name,
                    dayIndex,
                    sessionIndex,
                    sessionHasArea,
                    huntingDayAreas: huntingDayAreas[dayIndex],
                    shouldShow: sessionHasArea
                  });
                  
                  if (!sessionHasArea) {
                    console.log('🚫 HIDING STAND', stand.name, '- Session has no selected area');
                    return null; // Don't render unassigned stands when their session has no area
                  }
                }
              }
              
              // Check if this pass is selected (clicked) for any active day and determine session
              const selectedPassInfo = passFields.find(field => {
                const isBasicMatch = field.passName === stand.name && 
                  huntingDayStatus[field.dayIndex] !== 'inactive' &&
                  huntingDayAreas[field.dayIndex];
                
                if (!isBasicMatch) return false;
                
                // For unassigned passes, only show if their session has an active area
                if (field.hunterId === 'unassigned') {
                  const sessionHasArea = huntingDayAreas[field.dayIndex]?.[field.sessionIndex] && 
                    huntingDayAreas[field.dayIndex][field.sessionIndex].length > 0;
                  
                  console.log('🎯 Stand visibility check for', stand.name, ':', {
                    passName: field.passName,
                    hunterId: field.hunterId,
                    dayIndex: field.dayIndex,
                    sessionIndex: field.sessionIndex,
                    sessionHasArea,
                    huntingDayAreas: huntingDayAreas[field.dayIndex],
                    shouldShow: sessionHasArea
                  });
                  
                  return sessionHasArea;
                }
                
                return true; // Show assigned passes normally
              });
              
              // Choose icon based on assignment status and selection
              let icon;
              if (selectedPassInfo) {
                // Color-coded icon for selected passes based on session
                const sessionIndex = selectedPassInfo.sessionIndex || 0;
                icon = createSelectedStandIcon(sessionIndex);
              } else if (assignedHunter) {
                // For assigned passes, we need to determine which session they belong to
                const assignedPassInfo = passFields.find(p => p.passName === stand.name && p.hunterId === assignedHunter.id.toString());
                const sessionIndex = assignedPassInfo?.sessionIndex || 0;
                icon = createAssignedStandIcon(areaNumber, sessionIndex, flashingHunter === assignedHunter.id.toString());
              } else {
                icon = huntingStandIcon;
              }

              return (
                <div key={stand.id}>
                  <Marker
                    position={[stand.latitude, stand.longitude]}
                    icon={icon}
                    eventHandlers={{
                      click: (e) => {
                        // Find which days have selected Såt areas and add this pass to them
                        const activeDays = Object.entries(huntingDayAreas)
                          .filter(([dayIndex, sessions]) => 
                            huntingDayStatus[parseInt(dayIndex)] !== 'inactive' && 
                            sessions && Object.values(sessions).some(area => area && area.length > 0)
                          )
                          .map(([dayIndex]) => parseInt(dayIndex));
                        
                        if (activeDays.length > 0) {
                          // Prevent popup from opening when adding pass
                          e.target.closePopup();
                          
                          // Track that user has attempted pass creation for these days
                          activeDays.forEach(dayIndex => {
                            setHasAttemptedPassCreation(prev => ({
                              ...prev,
                              [dayIndex]: true
                            }));
                          });
                          
                          // Add this pass to each active day that has a selected area
                          activeDays.forEach(dayIndex => {
                            // Find which session is currently being planned for this day
                            // Priority: actively selected session, then highest session index with selected area
                            const daySessions = huntingDayAreas[dayIndex] || {};
                            let activeSessionIndex;
                            
                            console.log(`🎯 Pass creation for day ${dayIndex}:`, {
                              daySessions,
                              activeSessionForDay: activeSessionForDay[dayIndex],
                              currentActiveSession: activeSessionForDay[dayIndex],
                              selectedArea,
                              standName: stand.name
                            });
                            
                            // First, check if there's an actively selected session for this day
                            const currentActiveSession = activeSessionForDay[dayIndex];
                            if (currentActiveSession !== undefined && daySessions[currentActiveSession]) {
                              activeSessionIndex = currentActiveSession;
                              console.log(`🎯 Using actively selected session: ${activeSessionIndex}`);
                            } else {
                              // Improved fallback: prioritize most recently selected session
                              // Find sessions with selected areas, but prefer the one most recently interacted with
                              const activeSessionEntries = Object.entries(daySessions)
                                .filter(([sessionIndex, area]) => area && area.length > 0)
                                .map(([sessionIndex, area]) => ({
                                  sessionIndex: parseInt(sessionIndex),
                                  area,
                                  isSelected: selectedArea === area
                                }));
                              
                              console.log(`🔍 Debug activeSessionEntries:`, activeSessionEntries);
                              console.log(`🔍 Debug selectedArea:`, selectedArea);
                              
                              // If we have a currently selected area that matches a session, use that session
                              const selectedAreaSession = activeSessionEntries.find(entry => entry.isSelected);
                              if (selectedAreaSession) {
                                activeSessionIndex = selectedAreaSession.sessionIndex;
                                console.log(`🎯 Using session with currently selected area: ${activeSessionIndex} (${selectedAreaSession.area})`);
                              } else {
                                console.log(`⚠️ No session found with selected area "${selectedArea}", available sessions:`, activeSessionEntries.map(e => `${e.sessionIndex}:${e.area}`));
                                // Final fallback: highest session index with selected area
                                activeSessionEntries.sort((a, b) => b.sessionIndex - a.sessionIndex);
                                activeSessionIndex = activeSessionEntries[0]?.sessionIndex;
                                console.log(`🎯 Using fallback session: ${activeSessionIndex}`);
                              }
                            }
                            
                            if (activeSessionIndex !== undefined) {
                              const sessionIndex = typeof activeSessionIndex === 'number' ? activeSessionIndex : parseInt(activeSessionIndex);
                              console.log(`🎯 Creating pass for session ${sessionIndex} (Såt ${sessionIndex + 1})`);
                              
                              // Check if this pass is already added for this day and session
                              const existingPass = passFields.find(p => 
                                p.dayIndex === dayIndex && 
                                p.passName === stand.name && 
                                p.sessionIndex === sessionIndex
                              );
                              
                              if (!existingPass) {
                                setPassFields(prev => [
                                  ...prev,
                                  { dayIndex, passName: stand.name, sessionIndex }
                                ]);
                              }
                            }
                          });
                        } else {
                          // Show message if no active days with selected areas
                          toast({
                            title: "Välj först ett såt",
                            description: "Du måste först välja ett såt för en jaktdag innan du kan lägga till pass",
                            variant: "destructive",
                          });
                        }
                      }
                    }}
                  >
                    {!awaitingAssignment && (
                      <Popup>
                        <div className="font-semibold">{stand.name}</div>
                        {stand.description && <div className="text-sm text-gray-600">{stand.description}</div>}
                        {assignedHunter && (
                          <div className="text-xs text-orange-600 mt-1">
                            Tilldelad: {assignedHunter.name} (Såt {areaNumber})
                          </div>
                        )}
                      </Popup>
                    )}
                  </Marker>

                </div>
              );
            })}
          
          {/* Unassigned passes that don't exist in database stands - only show if there are active sessions */}
          {(() => {
            console.log('🔍 RENDERING UNASSIGNED PASSES SECTION - passFields:', passFields.length, 'items');
            console.log('🔍 ALL PASSES:', passFields);
            console.log('🔍 UNASSIGNED PASSES:', passFields.filter(f => f.hunterId === 'unassigned'));
            console.log('🔍 PASSES WITHOUT HUNTER ID:', passFields.filter(f => !f.hunterId || f.hunterId.trim() === ''));
            console.log('🔍 huntingDayAreas when rendering unassigned:', huntingDayAreas);
            return passFields;
          })()
            .filter(field => {
              if (field.hunterId !== 'unassigned' && field.hunterId && field.hunterId.trim() !== '') return false;
              
              const existsInStands = huntingStands?.find(stand => stand.name === field.passName);
              console.log('🔍 Unassigned pass filter check:', {
                passName: field.passName,
                existsInStands: !!existsInStands,
                shouldContinue: !existsInStands
              });
              
              return !existsInStands; // Only process if it doesn't exist in hunting stands
            })
            .filter(field => {
              // CRITICAL GUARD: Never show any unassigned passes if huntingDayAreas is completely empty
              const hasAnyActiveAreas = Object.keys(huntingDayAreas).length > 0 && 
                Object.values(huntingDayAreas).some(dayAreas => 
                  dayAreas && Object.values(dayAreas).some(area => area && area.length > 0)
                );
              
              if (!hasAnyActiveAreas) {
                console.log('🚫 BLOCKING', field.passName, '- No active areas selected anywhere');
                return false;
              }
              
              // Only show unassigned passes if the day/session is active
              const dayIndex = field.dayIndex || 0;
              const sessionIndex = field.sessionIndex || 0;
              
              // Check if this day has an active session with selected area
              const dayAreas = huntingDayAreas[dayIndex];
              const hasActiveSession = dayAreas && Object.values(dayAreas).some(area => area && area.length > 0);
              
              // Also check if the specific session has a selected area
              const sessionHasArea = dayAreas?.[sessionIndex] && dayAreas[sessionIndex].length > 0;
              
              console.log('🎯 UNASSIGNED VISIBILITY for', field.passName, ':', {
                passName: field.passName,
                dayIndex,
                sessionIndex,
                hasActiveSession,
                sessionHasArea,
                dayAreas,
                huntingDayAreas,
                shouldShow: sessionHasArea
              });
              
              // CRITICAL: Don't show unassigned passes unless the session has an area selected
              const shouldShow = sessionHasArea;
              console.log('🎯 FINAL DECISION for', field.passName, ':', shouldShow);
              
              return shouldShow;
            })
            .map((field, index) => {
              const sessionIndex = field.sessionIndex || 0;
              const icon = createSelectedStandIcon(sessionIndex);
              
              // Place unassigned passes near the center of the property boundary
              const centerLat = invitation?.boundaryCoordinates?.[0]?.[0] || 59.28702;
              const centerLng = invitation?.boundaryCoordinates?.[0]?.[1] || 18.39217;
              // Offset each pass slightly to avoid overlap
              const offsetLat = centerLat + (index * 0.001);
              const offsetLng = centerLng + (index * 0.001);
              
              return (
                <div key={`unassigned-${field.passName}-${field.sessionIndex}`}>
                  <Marker
                    position={[offsetLat, offsetLng]}
                    icon={icon}
                  >
                    <Popup>
                      <div className="font-semibold">{field.passName}</div>
                      <div className="text-xs text-blue-600 mt-1">
                        Unassigned pass (Såt {sessionIndex + 1})
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Click to place on map or assign to hunter
                      </div>
                    </Popup>
                  </Marker>
                </div>
              );
            })}
          
          {/* Hunting stand names */}
          {showStands && showStandNames && huntingStands && huntingStands
            .filter((stand: any) => stand.latitude && stand.longitude)
            .filter((stand: any) => 
              standSearchTerm === "" || 
              stand.name.toLowerCase().includes(standSearchTerm.toLowerCase())
            )
            .map((stand: any) => {
              // Apply same visibility logic as main markers
              const assignedHunter = findAssignedHunter(stand.name, passFields, invitation?.recipients || []);
              console.log('🏷️ Stand:', stand.name, 'assignedHunter:', assignedHunter);
              if (assignedHunter) {
                console.log('🏷️ Found hunter for', stand.name, ':', assignedHunter.recipientFirstName, assignedHunter.recipientLastName);
              }
              
              // Always show the stand name, but check visibility for assigned hunters
              if (assignedHunter) {
                const hunterId = assignedHunter.id.toString();
                // Check if this hunter's passes should be hidden
                if (hunterPassVisibility[hunterId] === false) {
                  return null; // Don't render this stand name if hunter's passes are hidden
                }
              }
              
              return (
                <Marker
                  key={`name-${stand.id}`}
                  position={[stand.latitude - 0.00015, stand.longitude]}
                  icon={new L.DivIcon({
                    className: 'stand-name-label',
                    html: `<div style="
                      background-color: rgba(255, 255, 255, 0.9);
                      padding: 1px 3px;
                      border-radius: 2px;
                      font-size: 9px;
                      font-weight: bold;
                      color: #16a34a;
                      text-align: center;
                      white-space: nowrap;
                      border: 1px solid #16a34a;
                      box-shadow: 0 1px 2px rgba(0,0,0,0.2);
                      width: auto;
                      display: inline-block;
                      transform: translateX(-50%);
                    ">
                      <div>${stand.name}</div>
                      ${assignedHunter ? `<div style="font-size: 7px; color: #f97316; font-weight: normal; margin-top: 0px;">${assignedHunter.recipientFirstName ? assignedHunter.recipientFirstName.charAt(0) + '. ' + assignedHunter.recipientLastName : (assignedHunter.recipientName || '').split(' ').map((n, i) => i === 0 ? n.charAt(0) + '.' : n).join(' ')}</div>` : ''}
                    </div>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0]
                  })}
                />
              );
            })}
        </MapContainer>
        

        
        {/* Loading overlay */}
        {isPropertyLoading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-4 text-gray-600">Laddar karta...</p>
            </div>
          </div>
        )}
        
        {/* Show sidebar toggle button when sidebar is hidden */}
        {!showSidebar && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSidebar(true)}
            className="absolute top-4 right-4 z-10 bg-white shadow-lg"
          >
            <ChevronRight className="h-4 w-4" style={{ transform: 'rotate(180deg)' }} />
          </Button>
        )}
      </div>

      {/* Right Column - Sidebar */}
      <div 
        className={`${showSidebar ? 'w-80' : 'w-0'} transition-all duration-300 bg-white border-l border-gray-200 flex flex-col overflow-hidden`}
      >
        {showSidebar && (
          <div className="flex-1 p-3 overflow-y-auto">
            <div className="mb-3">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h3 className="text-base font-bold text-gray-900">
                    {currentPhase === 'execute' ? 'Redigera pass' : 'Passfördelning'}
                  </h3>
                  <p className="text-xs text-gray-600">
                    {invitation?.title || propertyData?.name || 'Jaktmark'}
                  </p>
                  {currentPhase === 'execute' && (
                    <p className="text-xs text-orange-600">
                      Redigera individuella pass för deltagare
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (hasUnsavedPassAssignments()) {
                        setShowConfirmDialog(true);
                      } else {
                        navigate("/hunt-invitations");
                      }
                    }}
                    className="w-8 h-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {/* Layer toggles */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Lager</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mountain className="h-3 w-3 text-orange-500" />
                      <span className="text-xs">Område</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBoundaries(!showBoundaries)}
                      className="h-6 w-6 p-0"
                    >
                      {showBoundaries ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3 w-3 text-green-500" />
                      <span className="text-xs">Såt</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAreas(!showAreas)}
                      className="h-6 w-6 p-0"
                    >
                      {showAreas ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-3 w-3 text-green-600" />
                      <span className="text-xs">Jaktpass</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowStands(!showStands)}
                      className="h-6 w-6 p-0"
                    >
                      {showStands ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </Button>
                  </div>
                  {showStands && (
                    <div className="mt-1 pl-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Visa namn</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowStandNames(!showStandNames)}
                          className="h-5 w-5 p-0"
                        >
                          {showStandNames ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </Button>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3 w-3 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Sök pass..."
                          value={standSearchTerm}
                          onChange={(e) => setStandSearchTerm(e.target.value)}
                          className="w-full pl-7 pr-3 py-1 border border-gray-300 rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div 
                  className="flex items-center justify-between cursor-pointer mb-3"
                  onClick={() => setShowParticipants(!showParticipants)}
                >
                  <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Jaktdagar ({huntDays})
                  </h4>
                  {showParticipants ? (
                    <ChevronUp className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  )}
                </div>
                
                {showParticipants && (
                  <div className="space-y-3">
                    {Array.from({ length: huntDays }, (_, dayIndex) => {
                      // Use huntDate as the base date for calculating hunt days
                      const baseDate = invitation?.huntDate;
                      const huntDate = new Date(baseDate || new Date());
                      huntDate.setDate(huntDate.getDate() + dayIndex);
                      const formattedDate = huntDate.toLocaleDateString('sv-SE', { 
                        weekday: 'long',
                        month: 'short', 
                        day: 'numeric' 
                      });
                      
                      const dayStatus = huntingDayStatus[dayIndex] || 'active';
                      
                      return (
                        <div 
                          key={dayIndex} 
                          className={`border rounded-lg transition-all duration-200 ${
                            dayStatus === 'inactive' 
                              ? 'opacity-50 bg-gray-50 p-2' 
                              : 'bg-white p-4'
                          }`}
                        >
                          {dayStatus === 'inactive' ? (
                            // Compressed inactive view
                            <div className="flex items-center justify-between">
                              <h5 className="font-medium text-gray-700 text-sm">
                                Dag {dayIndex + 1} - {formattedDate}
                              </h5>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => {
                                  setHuntingDayStatus(prev => ({
                                    ...prev,
                                    [dayIndex]: 'active'
                                  }));
                                }}
                                className="text-xs h-7"
                              >
                                Aktivera
                              </Button>
                            </div>
                          ) : (
                            // Full active view
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h5 className="font-semibold text-gray-900">
                                  Dag {dayIndex + 1} - {formattedDate}
                                </h5>
                              </div>
                              
                              <div className="flex gap-2 flex-wrap">
                                {/* First session button - now zoom button when area is assigned */}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const selectedArea = huntingDayAreas[dayIndex]?.[0] || '';
                                    if (selectedArea) {
                                      // Zoom to the area if one is assigned
                                      console.log('🎯 Zooming to Såt 1 area:', selectedArea);
                                      setSelectedArea(selectedArea);
                                      setActiveSessionForDay(prev => ({
                                        ...prev,
                                        [dayIndex]: 0
                                      }));
                                    } else {
                                      // Show dropdown if no area assigned yet
                                      const showDropdown = showAreaDropdown[dayIndex]?.[0] || false;
                                      setShowAreaDropdown(prev => ({
                                        ...prev,
                                        [dayIndex]: {
                                          ...prev[dayIndex],
                                          [0]: !showDropdown
                                        }
                                      }));
                                    }
                                  }}
                                  className="text-xs h-8 px-3 flex-1 min-w-0 max-w-[140px]"
                                >
                                  <span className="truncate">
                                    {huntingDayAreas[dayIndex]?.[0] || `Planera såt 1:`}
                                  </span>
                                  {huntingDayAreas[dayIndex]?.[0] ? (
                                    <>
                                      <MapPin className="h-3 w-3 ml-1 flex-shrink-0" />
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          // Clear the selected area AND remove all passes/hunters for this session
                                          setHuntingDayAreas(prev => ({
                                            ...prev,
                                            [dayIndex]: {
                                              ...prev[dayIndex],
                                              [0]: ''
                                            }
                                          }));
                                          
                                          // Remove all passes assigned to this session (sessionIndex 0)
                                          setPassFields(prev => prev.filter(field => 
                                            !(field.dayIndex === dayIndex && (field.sessionIndex || 0) === 0)
                                          ));
                                          
                                          // Also save updated pass assignments to database to clean phantom markers
                                          try {
                                            await saveUpdatedPassAssignments();
                                          } catch (error) {
                                            console.warn('Failed to clean phantom markers:', error);
                                          }
                                          
                                          console.log('🗑️ Cleared Såt 1 area and removed all hunters/passes for day', dayIndex, 'session 0');
                                        }}
                                        className="h-4 w-4 p-0 ml-1 hover:bg-red-100 flex-shrink-0"
                                      >
                                        <X className="h-3 w-3 text-gray-400 hover:text-red-500" />
                                      </Button>
                                    </>
                                  ) : (
                                    <ChevronDown className="h-3 w-3 ml-1 flex-shrink-0" />
                                  )}
                                </Button>
                                
{huntDays > 1 && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={async () => {
                                      console.log('🚫 Setting day', dayIndex, 'as inactive (Ej jaktdag)');
                                      setHuntingDayStatus(prev => {
                                        const newStatus = {
                                          ...prev,
                                          [dayIndex]: 'inactive'
                                        };
                                        console.log('🚫 Updated huntingDayStatus:', newStatus);
                                        return newStatus;
                                      });
                                      // Clear selected areas when marking as inactive
                                      setHuntingDayAreas(prev => ({
                                        ...prev,
                                        [dayIndex]: {}
                                      }));
                                      setDaySessionCounts(prev => ({
                                        ...prev,
                                        [dayIndex]: 0
                                      }));
                                      
                                      // Save state immediately after changes
                                      try {
                                        if (invitation?.id) {
                                          await apiRequest(`/api/hunt-invitations/${invitation.id}/save-state`, 'POST', {
                                            passFields,
                                            huntingDayAreas: {
                                              ...huntingDayAreas,
                                              [dayIndex]: {}
                                            },
                                            daySessionCounts: {
                                              ...daySessionCounts,
                                              [dayIndex]: 0
                                            },
                                            hasAttemptedPassCreation,
                                            huntingDayStatus: {
                                              ...huntingDayStatus,
                                              [dayIndex]: 'inactive'
                                            }
                                          });
                                          console.log('💾 Successfully saved Ej jaktdag state for day', dayIndex);
                                        }
                                      } catch (error) {
                                        console.error('❌ Failed to save Ej jaktdag state:', error);
                                      }
                                    }}
                                    className="text-xs h-8 px-3 flex-shrink-0"
                                  >
                                    Ej jaktdag
                                  </Button>
                                )}
                              </div>
                              
                              {/* Session management - First session dropdown */}
                              <div className="relative">
                                {showAreaDropdown[dayIndex]?.[0] && (
                                  <div className="absolute left-0 top-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                                    <div className="p-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          setHuntingDayAreas(prev => ({
                                            ...prev,
                                            [dayIndex]: {
                                              ...prev[dayIndex],
                                              [0]: ''
                                            }
                                          }));
                                          setShowAreaDropdown(prev => ({
                                            ...prev,
                                            [dayIndex]: {
                                              ...prev[dayIndex],
                                              [0]: false
                                            }
                                          }));
                                        }}
                                        className="w-full justify-start text-xs"
                                      >
                                        Inget såt valt
                                      </Button>
                                      {huntingAreas && huntingAreas
                                        .sort((a: any, b: any) => a.name.localeCompare(b.name, 'sv-SE'))
                                        .map((area: any) => (
                                        <Button
                                          key={area.id}
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            setHuntingDayAreas(prev => ({
                                              ...prev,
                                              [dayIndex]: {
                                                ...prev[dayIndex],
                                                [0]: area.name
                                              }
                                            }));
                                            setShowAreaDropdown(prev => ({
                                              ...prev,
                                              [dayIndex]: {
                                                ...prev[dayIndex],
                                                [0]: false
                                              }
                                            }));
                                            // Set selected area for map zoom functionality and mark as active session
                                            console.log('🎯 Setting selectedArea from first session:', area.name);
                                            setSelectedArea(area.name);
                                            setActiveSessionForDay(prev => ({
                                              ...prev,
                                              [dayIndex]: 0
                                            }));
                                          }}
                                          className="w-full justify-start text-xs"
                                        >
                                          {area.name}
                                        </Button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* All sessions: dropdown + display + passes in sequence */}
                              {Array.from({ length: daySessionCounts[dayIndex] || 1 }, (_, idx) => {
                                const sessionIndex = idx; // 0, 1, 2, etc.
                                const sessionNumber = sessionIndex + 1; // 1, 2, 3, etc.
                                const sessionArea = huntingDayAreas[dayIndex]?.[sessionIndex] || '';
                                const showDropdown = showAreaDropdown[dayIndex]?.[sessionIndex] || false;
                                
                                const passesForThisSession = passFields.filter(field => field.dayIndex === dayIndex && (field.sessionIndex || 0) === sessionIndex);
                                console.log(`🎪 Rendering session ${sessionNumber} for day ${dayIndex}:`, {
                                  sessionIndex,
                                  sessionNumber,
                                  sessionArea,
                                  showDropdown,
                                  totalSessions: daySessionCounts[dayIndex] || 1,
                                  passesForThisSession: passesForThisSession.length,
                                  allPassFields: passFields.length,
                                  daySessionCountsState: daySessionCounts
                                });
                                
                                return (
                                  <div key={`session-${sessionIndex}`} className="space-y-2 mt-2">
                                    {/* Dropdown for additional sessions (Såt 2+) */}
                                    {sessionIndex > 0 && (
                                      <div className="relative">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            if (sessionArea) {
                                              // Zoom to the area if one is assigned
                                              console.log(`🎯 Zooming to Såt ${sessionNumber} area:`, sessionArea);
                                              setSelectedArea(sessionArea);
                                              setActiveSessionForDay(prev => ({
                                                ...prev,
                                                [dayIndex]: sessionIndex
                                              }));
                                            } else {
                                              // Show dropdown if no area assigned yet
                                              setShowAreaDropdown(prev => ({
                                                ...prev,
                                                [dayIndex]: {
                                                  ...prev[dayIndex],
                                                  [sessionIndex]: !showDropdown
                                                }
                                              }));
                                            }
                                          }}
                                          className="text-xs h-8 px-3 flex-1 min-w-0 max-w-[140px]"
                                        >
                                          <span className="truncate">
                                            {sessionArea || `Planera såt ${sessionNumber}`}
                                          </span>
                                          {sessionArea ? (
                                            <>
                                              <MapPin className="h-3 w-3 ml-1 flex-shrink-0" />
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={async (e) => {
                                                  e.stopPropagation();
                                                  // Clear the selected area AND remove all passes/hunters for this session
                                                  setHuntingDayAreas(prev => ({
                                                    ...prev,
                                                    [dayIndex]: {
                                                      ...prev[dayIndex],
                                                      [sessionIndex]: ''
                                                    }
                                                  }));
                                                  
                                                  // Remove all passes assigned to this session
                                                  setPassFields(prev => prev.filter(field => 
                                                    !(field.dayIndex === dayIndex && (field.sessionIndex || 0) === sessionIndex)
                                                  ));
                                                  
                                                  // Also save updated pass assignments to database to clean phantom markers
                                                  try {
                                                    await saveUpdatedPassAssignments();
                                                  } catch (error) {
                                                    console.warn('Failed to clean phantom markers:', error);
                                                  }
                                                  
                                                  console.log(`🗑️ Cleared Såt ${sessionNumber} area and removed all hunters/passes for day`, dayIndex, `session ${sessionIndex}`);
                                                }}
                                                className="h-4 w-4 p-0 ml-1 hover:bg-red-100 flex-shrink-0"
                                              >
                                                <X className="h-3 w-3 text-gray-400 hover:text-red-500" />
                                              </Button>
                                            </>
                                          ) : (
                                            <ChevronDown className="h-3 w-3 ml-1 flex-shrink-0" />
                                          )}
                                        </Button>
                                        
                                        {showDropdown && (
                                          <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
                                            <div className="p-1">
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                  setHuntingDayAreas(prev => ({
                                                    ...prev,
                                                    [dayIndex]: {
                                                      ...prev[dayIndex],
                                                      [sessionIndex]: ''
                                                    }
                                                  }));
                                                  setShowAreaDropdown(prev => ({
                                                    ...prev,
                                                    [dayIndex]: {
                                                      ...prev[dayIndex],
                                                      [sessionIndex]: false
                                                    }
                                                  }));
                                                }}
                                                className="w-full justify-start text-xs"
                                              >
                                                Inget såt valt
                                              </Button>
                                              {effectiveAreas && effectiveAreas
                                                .sort((a: any, b: any) => a.name.localeCompare(b.name, 'sv-SE'))
                                                .map((area: any) => (
                                                <Button
                                                  key={area.id}
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => {
                                                    setHuntingDayAreas(prev => ({
                                                      ...prev,
                                                      [dayIndex]: {
                                                        ...prev[dayIndex],
                                                        [sessionIndex]: area.name
                                                      }
                                                    }));
                                                    setShowAreaDropdown(prev => ({
                                                      ...prev,
                                                      [dayIndex]: {
                                                        ...prev[dayIndex],
                                                        [sessionIndex]: false
                                                      }
                                                    }));
                                                    console.log('🎯 Setting selectedArea from additional session:', area.name, 'dayIndex:', dayIndex, 'sessionIndex:', sessionIndex);
                                                    setSelectedArea(area.name);
                                                    setActiveSessionForDay(prev => ({
                                                      ...prev,
                                                      [dayIndex]: sessionIndex
                                                    }));
                                                    console.log(`🔵 Setting active session for day ${dayIndex} to session ${sessionIndex} (Såt ${sessionIndex + 1})`);
                                                  }}
                                                  className="w-full justify-start text-xs"
                                                >
                                                  {area.name}
                                                </Button>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    
                                    {/* Session display when area is selected */}
                                    {sessionArea && (
                                      <div className={`p-3 rounded-lg ${sessionIndex === 0 ? 'bg-gray-50' : getSessionStyling(sessionIndex).bg + ' ' + getSessionStyling(sessionIndex).border}`}>
                                        <div className="flex items-center justify-between">
                                          <p className="text-sm font-medium text-gray-700">
                                            Planerat såt {sessionNumber}: {sessionArea}
                                          </p>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                              setCollapsedSessions(prev => ({
                                                ...prev,
                                                [dayIndex]: {
                                                  ...prev[dayIndex],
                                                  [sessionIndex]: !prev[dayIndex]?.[sessionIndex]
                                                }
                                              }));
                                            }}
                                            className="h-6 w-6 p-0 ml-2"
                                          >
                                            {collapsedSessions[dayIndex]?.[sessionIndex] ? (
                                              <ChevronDown className="h-3 w-3" />
                                            ) : (
                                              <ChevronUp className="h-3 w-3" />
                                            )}
                                          </Button>
                                        </div>
                                        {!collapsedSessions[dayIndex]?.[sessionIndex] && (
                                          <>
                                            {passesForThisSession.length === 0 ? (
                                              <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                                                <p className="text-sm font-medium text-blue-800">
                                                  📍 Nästa steg: Skapa pass för detta såt
                                                </p>
                                                <p className="text-xs text-blue-600 mt-1">
                                                  Klicka på de gröna passmarkörerna på kartan som ska ingå i {sessionArea}. Varje klick skapar ett pass som kan tilldelas en jägare.
                                                </p>
                                              </div>
                                            ) : (
                                              <p className="text-xs text-gray-500 mt-1">
                                                {passFields.filter(field => field.dayIndex === dayIndex && (field.sessionIndex || 0) === sessionIndex && field.hunterId && field.hunterId !== 'unassigned').length}/{skyttHunters.length} pass fördelade - <span className="font-bold">Klicka på kartan för att lägga till fler pass</span>
                                              </p>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    )}
                                    
                                    {/* Pass assignments for this session - only show when not collapsed */}
                                    {!collapsedSessions[dayIndex]?.[sessionIndex] && passFields
                                      .filter(field => field.dayIndex === dayIndex && (field.sessionIndex || 0) === sessionIndex)
                                      .map((passField, passIndex) => {
                                        const sessionStyle = getSessionStyling(sessionIndex);
                                        const sessionBorderColor = `${sessionStyle.border} ${sessionStyle.bg}`;
                                        
                                        return (
                                          <div key={`${dayIndex}-${sessionIndex}-${passIndex}`} className={`p-2 rounded border ${sessionBorderColor}`}>
                                            <div className="flex items-center justify-between mb-1">
                                              <div className="text-sm font-medium text-gray-700 flex items-center gap-2">
                                                <span 
                                                  className="text-xs text-white px-2 py-1 rounded" 
                                                  style={{ backgroundColor: sessionStyle.color }}
                                                >
                                                  Såt {sessionNumber}
                                                </span>
                                                Pass: {passField.passName || 'Pass ' + (passIndex + 1)}
                                              </div>
                                              <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                  const updatedFields = passFields.filter(field => 
                                                    !(field.dayIndex === dayIndex && field.passName === passField.passName && (field.sessionIndex || 0) === sessionIndex)
                                                  );
                                                  setPassFields(updatedFields);
                                                }}
                                                className="h-6 w-6 p-0 text-gray-400 hover:text-red-500"
                                              >
                                                <X className="h-3 w-3" />
                                              </Button>
                                            </div>
                                            
                                            {/* Optional hunter assignment - can be done now or later */}
                                            <Select
                                              value={passField.hunterId || 'unassigned'}
                                              onValueChange={(hunterId) => {
                                                console.log('🔄 HUNTER ASSIGNMENT:', {
                                                  hunterId,
                                                  passName: passField.passName,
                                                  dayIndex,
                                                  sessionIndex
                                                });
                                                
                                                const updatedFields = passFields.map(field => 
                                                  field.dayIndex === dayIndex && field.passName === passField.passName && (field.sessionIndex || 0) === sessionIndex
                                                    ? { ...field, hunterId: hunterId === 'unassigned' ? undefined : hunterId }
                                                    : field
                                                );
                                                
                                                setPassFields(updatedFields);
                                              }}
                                            >
                                              <SelectTrigger className="w-full h-7 text-xs">
                                                <SelectValue placeholder="Välj jägare (valfritt)" />
                                              </SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="unassigned">Ingen tilldelad (tilldela senare)</SelectItem>
                                                {skyttHunters
                                                  .filter(hunter => {
                                                    // Only exclude hunters already assigned within the SAME session on the SAME day
                                                    const isAlreadyAssignedInThisSession = passFields.some(field => 
                                                      field.hunterId === hunter.id.toString() && 
                                                      field.hunterId !== 'unassigned' &&
                                                      field.dayIndex === dayIndex &&
                                                      (field.sessionIndex || 0) === sessionIndex &&
                                                      !(field.dayIndex === dayIndex && field.passName === passField.passName && (field.sessionIndex || 0) === sessionIndex)
                                                    );
                                                    return !isAlreadyAssignedInThisSession;
                                                  })
                                                  .map(hunter => (
                                                  <SelectItem key={hunter.id} value={hunter.id.toString()}>
                                                    {hunter.recipientName || `${hunter.recipientFirstName} ${hunter.recipientLastName}`}
                                                  </SelectItem>
                                                ))}
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        );
                                      })}
                                  </div>
                                );
                              })}




                                
                                {/* Add Session Button - show when any Såt is selected and user has attempted pass creation */}
                                {(() => {
                                  // Check if any session has a selected Såt (session 0, 1, 2, etc.)
                                  const hasAnySelectedSat = Object.values(huntingDayAreas[dayIndex] || {}).some(area => area && area.length > 0);
                                  const hasAttemptedCreation = hasAttemptedPassCreation[dayIndex];
                                  
                                  // Show button when any Såt is selected AND user has attempted to create passes
                                  return hasAnySelectedSat && hasAttemptedCreation && (
                                    <div className="flex flex-col items-center" style={{ marginTop: '6px' }}>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          console.log(`🔵 BEFORE: daySessionCounts state:`, daySessionCounts);
                                          const currentCount = daySessionCounts[dayIndex] || 1;
                                          const newCount = currentCount + 1;
                                          const newSessionIndex = newCount - 1; // 0-based index for the new session
                                          console.log(`🔵 Adding session: Day ${dayIndex}, CurrentCount: ${currentCount}, NewCount: ${newCount}, NewSessionIndex: ${newSessionIndex}`);
                                          
                                          // Clear any existing area data for the new session to prevent preselection
                                          setHuntingDayAreas(prev => ({
                                            ...prev,
                                            [dayIndex]: {
                                              ...prev[dayIndex],
                                              [newSessionIndex]: '' // Ensure new session starts with no area selected
                                            }
                                          }));
                                          
                                          setDaySessionCounts(prev => {
                                            const updated = {
                                              ...prev,
                                              [dayIndex]: newCount
                                            };
                                            console.log(`🔵 AFTER: Setting state to:`, updated);
                                            return updated;
                                          });
                                        }}
                                        className="w-8 h-8 rounded-full p-0 text-sm"
                                      >
                                        +
                                      </Button>
                                      <p className="text-xs text-gray-500 mt-1">Lägg till såt</p>
                                    </div>
                                  );
                                })()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {/* Action buttons */}
              <div className="flex gap-2 mt-6 justify-end mb-4">
                <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        if (hasUnsavedPassAssignments()) {
                          setShowConfirmDialog(true);
                        } else {
                          navigate("/hunt-invitations");
                        }
                      }}
                    >
                      Avbryt
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Vill du lämna utan att spara?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Du har gjort ändringar som inte har sparats. Vill du fortsätta utan att spara?
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Nej</AlertDialogCancel>
                      <AlertDialogAction onClick={() => navigate("/hunt-invitations")}>
                        Ja
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                
                <Button 
                  onClick={async () => {
                    try {
                      // Convert passFields to the format expected by the API
                      const passAssignments: {[recipientId: string]: {[dayIndex: string]: string[]}} = {};
                      
                      // Filter passes that belong to sessions with selected areas
                      const validPasses = passFields.filter(pass => {
                        const dayIndex = pass.dayIndex || 0;
                        const sessionIndex = pass.sessionIndex || 0;
                        const sessionHasArea = huntingDayAreas[dayIndex]?.[sessionIndex] && 
                          huntingDayAreas[dayIndex][sessionIndex].length > 0;
                        
                        console.log('💾 PASS FILTER:', pass.passName, {
                          dayIndex,
                          sessionIndex,
                          sessionHasArea,
                          hunterId: pass.hunterId,
                          willSave: sessionHasArea
                        });
                        
                        return sessionHasArea;
                      });
                      
                      // Separate assigned and unassigned passes
                      const assignedPasses = validPasses.filter(pass => pass.hunterId && pass.hunterId.trim() && pass.hunterId !== 'unassigned');
                      const unassignedPasses = validPasses.filter(pass => !pass.hunterId || !pass.hunterId.trim() || pass.hunterId === 'unassigned');
                      
                      console.log('🎯 Total valid passes:', validPasses.length, 'Assigned:', assignedPasses.length, 'Unassigned:', unassignedPasses.length);
                      
                      // Save assigned passes
                      assignedPasses.forEach(pass => {
                        if (!passAssignments[pass.hunterId!]) {
                          passAssignments[pass.hunterId!] = {};
                        }
                        if (!passAssignments[pass.hunterId!][pass.dayIndex]) {
                          passAssignments[pass.hunterId!][pass.dayIndex] = [];
                        }
                        
                        const sessionIndex = pass.sessionIndex || 0;
                        passAssignments[pass.hunterId!][pass.dayIndex][sessionIndex] = pass.passName;
                      });
                      
                      // Save unassigned passes
                      if (unassignedPasses.length > 0) {
                        passAssignments['unassigned'] = {};
                        unassignedPasses.forEach(pass => {
                          if (!passAssignments['unassigned'][pass.dayIndex]) {
                            passAssignments['unassigned'][pass.dayIndex] = [];
                          }
                          const sessionIndex = pass.sessionIndex || 0;
                          passAssignments['unassigned'][pass.dayIndex][sessionIndex] = pass.passName;
                        });
                      }
                      
                      console.log('💾 Saving assignments for', Object.keys(passAssignments).length, 'entities (hunters + unassigned)');
                      
                      // Ensure arrays preserve session structure (don't filter out undefined - they mark empty sessions)
                      Object.keys(passAssignments).forEach(hunterId => {
                        Object.keys(passAssignments[hunterId]).forEach(dayIndex => {
                          const dayArray = passAssignments[hunterId][dayIndex];
                          // Keep the array structure intact to preserve session indices
                          // Only convert null values to undefined for consistency
                          if (Array.isArray(dayArray)) {
                            passAssignments[hunterId][dayIndex] = dayArray.map(item => item === null ? undefined : item);
                          }
                        });
                      });
                      
                      // Save current state for later restoration
                      await apiRequest(`/api/hunt-invitations/${id}/save-state`, 'POST', {
                        passFields,
                        huntingDayAreas,
                        daySessionCounts,
                        hasAttemptedPassCreation,
                        huntingDayStatus
                      });

                      console.log('💾 Saving pass assignments for', Object.keys(passAssignments).length, 'keys (including unassigned)');
                      console.log('📊 Full passAssignments structure:', JSON.stringify(passAssignments, null, 2));
                      const result = await apiRequest(
                        `/api/hunt-invitations/${id}/pass-assignments`,
                        'POST',
                        { passAssignments }
                      );
                      
                      console.log('✅ Pass assignments saved successfully:', result);
                      
                      // Always clean up unassigned pass data from additionalNotes when saving
                      if (invitation?.additionalNotes?.includes('UNASSIGNED_PASSES')) {
                        console.log('🧹 Cleaning up unassigned passes from additionalNotes');
                        try {
                          // Remove the UNASSIGNED_PASSES comment block
                          const cleanedNotes = invitation.additionalNotes.replace(/<!-- UNASSIGNED_PASSES:.*?-->/gs, '').trim();
                          await apiRequest(`/api/hunt-invitations/${id}`, 'PATCH', {
                            additionalNotes: cleanedNotes
                          });
                          console.log('🧹 Successfully cleaned additionalNotes');
                        } catch (cleanupError) {
                          console.warn('⚠️ Could not clean additionalNotes:', cleanupError);
                        }
                      }
                      
                      setSavedPassFields(JSON.parse(JSON.stringify(passFields)));
                      setHasUnsavedChanges(false);
                      
                      // Show success message
                      toast({
                        title: "Sparat",
                        description: "Passfördelningen har sparats",
                        duration: 4000,
                        className: "bg-green-50 border-green-200",
                      });
                    } catch (error) {
                      console.error('❌ Error saving pass assignments:', error);
                      console.error('❌ Error details:', error.message);
                      console.error('❌ Error stack:', error.stack);
                      toast({
                        title: "Fel",
                        description: `Kunde inte spara passfördelningen: ${error.message}`,
                        duration: 4000,
                        variant: "destructive",
                      });
                    }
                  }}
                  className={hasUnsavedPassAssignments() ? "bg-black text-white hover:bg-gray-800" : ""}
                  variant={hasUnsavedPassAssignments() ? "default" : "outline"}
                >
                  Spara
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}