import { useState, useEffect } from "react";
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
import { Users, MapPin, CheckCircle, AlertCircle, ChevronRight, X, Target, Mountain, User, Search, Plus, Trash2, Wind } from "lucide-react";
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
      background-color: white; 
      border-radius: 50%;
    "></div>
  </div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

// Custom hunting stand icon - assigned (orange)
const createAssignedStandIcon = (areaNumber: number, isFlashing: boolean = false) => {
  const flashAnimation = isFlashing ? 'animation: flash 0.5s ease-in-out 3;' : '';
  
  return new L.DivIcon({
    className: 'hunting-stand-icon-assigned',
    html: `<div style="
      background-color: #f97316; 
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
        background-color: white; 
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
      ">${areaNumber}</div>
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



// Helper function to find which hunter is assigned to a specific pass
const findAssignedHunter = (standName: string, passFields: any, recipients: any[]) => {
  for (const [hunterId, hunterData] of Object.entries(passFields)) {
    for (const [dayIndex, standNames] of Object.entries(hunterData as any)) {
      if ((standNames as string[]).includes(standName)) {
        const hunter = recipients.find(r => r.id === parseInt(hunterId));
        return hunter;
      }
    }
  }
  return null;
};

// Helper function to find which area number this pass belongs to
const findPassAreaNumber = (standName: string, huntingAreas: any[], passFields: any, hunterId: string): number => {
  // Find which day/såt this pass was assigned to for this hunter
  const hunterData = passFields[hunterId];
  if (!hunterData) return 1;
  
  // The data structure is: passFields[hunterId][dayIndex] = array of stand names
  // Each position in the array represents a different "Såt" (area)
  // We need to find which position (field index) contains this stand name
  
  for (const [dayIndex, standNames] of Object.entries(hunterData)) {
    const standArray = standNames as string[];
    
    // Check each field/såt position to see if it contains this stand
    for (let fieldIndex = 0; fieldIndex < standArray.length; fieldIndex++) {
      if (standArray[fieldIndex] === standName) {
        // Return the field number (fieldIndex + 1 = Såt 1, Såt 2, etc.)
        return fieldIndex + 1;
      }
    }
  }
  
  // Fallback to simple numbering
  return 1;
};

export default function HuntPassAssignment() {
  const { invitationId } = useParams<{ invitationId: string }>();
  const id = invitationId; // Keep compatibility with existing code
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSidebar, setShowSidebar] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showStands, setShowStands] = useState(true);
  const [showStandNames, setShowStandNames] = useState(false);
  const [standSearchTerm, setStandSearchTerm] = useState("");
  const [showParticipants, setShowParticipants] = useState(true);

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

  const { data: property, isLoading: isPropertyLoading } = useQuery({
    queryKey: ["/api/properties", invitation?.propertyId],
    enabled: !!invitation?.propertyId,
  });

  const { data: huntingStands = [], isLoading: isStandsLoading } = useQuery({
    queryKey: [`/api/properties/${invitation?.propertyId}/stands`],
    enabled: !!invitation?.propertyId,
  });

  const { data: huntingAreas = [], isLoading: isAreasLoading } = useQuery({
    queryKey: [`/api/properties/${invitation?.propertyId}/areas`],
    enabled: !!invitation?.propertyId,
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
  } else {
    console.log("❌ No hunting areas found or empty array");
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
  const calculateHuntDays = (huntStartDate: string, huntEndDate: string) => {
    if (!huntStartDate || !huntEndDate) return 1;
    
    const start = new Date(huntStartDate);
    const end = new Date(huntEndDate);
    const timeDiff = end.getTime() - start.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    
    return Math.max(1, daysDiff);
  };

  const huntDays = calculateHuntDays(invitation?.huntStartDate, invitation?.huntEndDate);

  // State for dynamic pass fields
  const [passFields, setPassFields] = useState<{[hunterId: number]: {[dayIndex: number]: string[]}}>({});
  const [selectedHunter, setSelectedHunter] = useState<number | null>(null);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState<number | null>(null);
  const [awaitingAssignment, setAwaitingAssignment] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [savedPassFields, setSavedPassFields] = useState<{[hunterId: number]: {[dayIndex: number]: string[]}}>({});
  const [hunterPassVisibility, setHunterPassVisibility] = useState<{[hunterId: string]: boolean}>({});
  const [flashingHunter, setFlashingHunter] = useState<string | null>(null);
  
  // Determine current phase based on invitation status
  const currentPhase = invitation?.status === 'active' || invitation?.status === 'aktiv' ? 'execute' : 'plan';
  
  // Load existing pass assignments when invitation data is loaded
  useEffect(() => {
    if (invitation?.recipients) {
      const loadedPassFields: {[hunterId: number]: {[dayIndex: number]: string[]}} = {};
      
      invitation.recipients.forEach((recipient: any) => {
        if (recipient.assignedStands && recipient.assignedStands.length > 0) {
          loadedPassFields[recipient.id] = {};
          
          recipient.assignedStands.forEach((stand: any) => {
            const dayIndex = (stand.day || 1) - 1; // Convert 1-based to 0-based
            if (!loadedPassFields[recipient.id][dayIndex]) {
              loadedPassFields[recipient.id][dayIndex] = [];
            }
            loadedPassFields[recipient.id][dayIndex].push(stand.standName);
          });
        }
      });
      
      setPassFields(loadedPassFields);
      setSavedPassFields(JSON.parse(JSON.stringify(loadedPassFields)));
      console.log('📋 Loaded existing pass assignments:', loadedPassFields);
    }
  }, [invitation]);
  
  // Check if there are any actual pass assignments
  const hasPassAssignments = () => {
    return Object.values(passFields).some(hunterFields => 
      Object.values(hunterFields).some(dayFields => 
        dayFields.some(field => field.trim() !== '')
      )
    );
  };
  
  // Check if current state differs from saved state
  const hasUnsavedPassAssignments = () => {
    return JSON.stringify(passFields) !== JSON.stringify(savedPassFields);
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

  // Debug logging
  console.log('Debug: hunt invitation data:', invitation);
  console.log('Debug: property data:', property);
  console.log('Debug: hunting stands data:', huntingStands);
  console.log('Debug: accepted hunters:', acceptedHunters);
  console.log('Debug: propertyId from invitation:', invitation?.propertyId);
  console.log('Debug: property loading enabled:', !!invitation?.propertyId);
  console.log('Debug: isPropertyLoading:', isPropertyLoading);
  console.log('Debug: isStandsLoading:', isStandsLoading);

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
              }
              
              // Choose icon based on assignment status
              const icon = assignedHunter 
                ? createAssignedStandIcon(areaNumber, flashingHunter === assignedHunter.id.toString())
                : huntingStandIcon;

              return (
                <div key={stand.id}>
                  <Marker
                    position={[stand.latitude, stand.longitude]}
                    icon={icon}
                    eventHandlers={{
                      click: (e) => {
                        if (awaitingAssignment && selectedHunter !== null && selectedDay !== null && selectedFieldIndex !== null) {
                          // Prevent popup from opening when assigning pass
                          e.target.closePopup();
                          
                          setPassFields(prev => {
                            const newFields = { ...prev };
                            if (!newFields[selectedHunter]) {
                              newFields[selectedHunter] = {};
                            }
                            if (!newFields[selectedHunter][selectedDay]) {
                              newFields[selectedHunter][selectedDay] = [];
                            }
                            newFields[selectedHunter][selectedDay][selectedFieldIndex] = stand.name;
                            return newFields;
                          });
                          
                          // Clear selection after assigning
                          setSelectedHunter(null);
                          setSelectedDay(null);
                          setSelectedFieldIndex(null);
                          setAwaitingAssignment(false);
                          // Only mark as unsaved if there are actual assignments
                          setHasUnsavedChanges(hasPassAssignments());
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
                      font-size: 10px;
                      font-weight: bold;
                      color: #16a34a;
                      text-align: center;
                      white-space: nowrap;
                      border: 1px solid #16a34a;
                      box-shadow: 0 1px 2px rgba(0,0,0,0.2);
                      width: auto;
                      display: inline-block;
                      transform: translateX(-50%);
                    ">${stand.name}</div>`,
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
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="mb-4">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">
                    {currentPhase === 'execute' ? 'Redigera pass' : 'Passfördelning'}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {invitation?.title || propertyData?.name || 'Jaktmark'}
                  </p>
                  {currentPhase === 'execute' && (
                    <p className="text-xs text-orange-600 mt-1">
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

            <div className="space-y-6">
              {/* Layer toggles */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Lager</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mountain className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Område</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowBoundaries(!showBoundaries)}
                      className="h-8 w-8 p-0"
                    >
                      {showBoundaries ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-green-500" />
                      <span className="text-sm">Såt</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAreas(!showAreas)}
                      className="h-8 w-8 p-0"
                    >
                      {showAreas ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-green-600" />
                      <span className="text-sm">Jaktpass</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowStands(!showStands)}
                      className="h-8 w-8 p-0"
                    >
                      {showStands ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                  </div>
                  {showStands && (
                    <div className="mt-2 pl-6 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">Visa namn</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowStandNames(!showStandNames)}
                          className="h-6 w-6 p-0"
                        >
                          {showStandNames ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </Button>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Sök pass..."
                          value={standSearchTerm}
                          onChange={(e) => setStandSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    <Users className="h-4 w-4" />
                    Skyttar ({acceptedHunters.length})
                  </h4>
                  {showParticipants ? (
                    <ChevronUp className="h-4 w-4 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  )}
                </div>
                
                {showParticipants && (
                  <div className="space-y-3">
                  {acceptedHunters.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Inga accepterade deltagare ännu</p>
                    </div>
                  ) : (
                    acceptedHunters
                      .sort((a: any, b: any) => {
                        const roleOrder = { "Skytt": 1, "Hundförare": 2, "Drev": 3 };
                        const roleA = roleOrder[a.recipientRole as keyof typeof roleOrder] || 4;
                        const roleB = roleOrder[b.recipientRole as keyof typeof roleOrder] || 4;
                        return roleA - roleB;
                      })
                      .map((hunter: any) => (
                      <div key={hunter.id} className="border rounded-lg p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center cursor-pointer hover:bg-gray-300 transition-colors"
                              onClick={() => flashHunterPasses(hunter.id.toString())}
                            >
                              {hunter.profilePicture ? (
                                <img src={hunter.profilePicture} alt={hunter.recipientName} className="w-8 h-8 rounded-full object-cover" />
                              ) : (
                                <User className="h-4 w-4 text-gray-500" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p 
                                  className="font-bold text-sm text-gray-900 cursor-pointer hover:text-orange-600 transition-colors"
                                  onClick={() => flashHunterPasses(hunter.id.toString())}
                                >
                                  {hunter.recipientName}
                                </p>
                                <Badge variant="secondary" className="text-xs">
                                  {hunter.recipientRole || "Skytt"}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const hunterId = hunter.id.toString();
                              setHunterPassVisibility(prev => ({
                                ...prev,
                                [hunterId]: prev[hunterId] === false ? true : false
                              }));
                            }}
                            className="h-8 w-8 p-0"
                          >
                            {hunterPassVisibility[hunter.id.toString()] === false ? 
                              <EyeOff className="h-4 w-4" /> : 
                              <Eye className="h-4 w-4" />
                            }
                          </Button>
                        </div>
                        
                        {/* Pass assignment - dynamic based on hunt days */}
                        <div className="border rounded p-2 space-y-2">
                          <div className="space-y-2">
                            {Array.from({ length: huntDays }, (_, dayIndex) => {
                              const hunterFields = passFields[hunter.id] || {};
                              const dayFields = hunterFields[dayIndex] || [];
                              
                              return (
                                <div key={dayIndex} className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-gray-700">Dag {dayIndex + 1}</span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 w-6 p-0"
                                      onClick={() => {
                                        setPassFields(prev => {
                                          const newFields = { ...prev };
                                          if (!newFields[hunter.id]) {
                                            newFields[hunter.id] = {};
                                          }
                                          if (!newFields[hunter.id][dayIndex]) {
                                            newFields[hunter.id][dayIndex] = [];
                                          }
                                          const newIndex = newFields[hunter.id][dayIndex].length;
                                          newFields[hunter.id][dayIndex].push('');
                                          return newFields;
                                        });
                                        
                                        // Set up for next click assignment
                                        setSelectedHunter(hunter.id);
                                        setSelectedDay(dayIndex);
                                        setSelectedFieldIndex((passFields[hunter.id]?.[dayIndex]?.length || 0));
                                        setAwaitingAssignment(true);
                                      }}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                  </div>
                                  {awaitingAssignment && selectedHunter === hunter.id && selectedDay === dayIndex && (
                                    <p className="text-xs text-gray-600 italic">
                                      {currentPhase === 'execute' ? 'Markera nytt pass på kartan' : 'Markera ett pass på kartan'}
                                    </p>
                                  )}
                                  
                                  {dayFields.map((field, fieldIndex) => (
                                    <div key={fieldIndex}>
                                      <label className="text-xs text-gray-500">Såt {fieldIndex + 1}</label>
                                      <div className="flex items-center gap-2">
                                        <input
                                          type="text"
                                          value={field}
                                          readOnly
                                          placeholder="Inget pass markerat"
                                          className="flex-1 h-8 px-2 text-xs border border-gray-300 rounded bg-gray-50"
                                        />
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="h-8 w-8 p-0 text-black hover:text-gray-700"
                                          onClick={() => {
                                            // Set up for replacement assignment before deleting
                                            setSelectedHunter(hunter.id);
                                            setSelectedDay(dayIndex);
                                            setSelectedFieldIndex(fieldIndex);
                                            setAwaitingAssignment(true);
                                            
                                            // Clear the field value but keep the field
                                            setPassFields(prev => {
                                              const newFields = { ...prev };
                                              if (newFields[hunter.id] && newFields[hunter.id][dayIndex]) {
                                                newFields[hunter.id][dayIndex][fieldIndex] = '';
                                              }
                                              return newFields;
                                            });
                                            // Update unsaved changes after field is cleared
                                            setTimeout(() => setHasUnsavedChanges(hasPassAssignments()), 0);
                                          }}
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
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
                      
                      // passFields is structured as {hunterId: {dayIndex: [standNames]}}
                      Object.entries(passFields).forEach(([hunterId, hunterData]) => {
                        passAssignments[hunterId] = {};
                        Object.entries(hunterData).forEach(([dayIndex, standNames]) => {
                          passAssignments[hunterId][dayIndex] = standNames.filter(name => name.trim() !== '');
                        });
                      });
                      
                      console.log('💾 Saving pass assignments for', Object.keys(passAssignments).length, 'recipients');
                      const response = await apiRequest(
                        `/api/hunt-invitations/${id}/pass-assignments`,
                        'POST',
                        { passAssignments }
                      );
                      
                      if (!response.ok) {
                        const errorText = await response.text();
                        console.error('❌ Response error:', errorText);
                        throw new Error(`HTTP ${response.status}: ${errorText}`);
                      }
                      
                      const result = await response.json();
                      console.log('✅ Pass assignments saved successfully');
                      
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