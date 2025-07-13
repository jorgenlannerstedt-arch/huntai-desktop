import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Users, MapPin, CheckCircle, AlertCircle, ChevronRight, X, Target, Mountain, User, Search, Plus } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Fix Leaflet icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom hunting stand icon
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

export default function HuntPassAssignment() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSidebar, setShowSidebar] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showStands, setShowStands] = useState(true);
  const [showStandNames, setShowStandNames] = useState(false);
  const [standSearchTerm, setStandSearchTerm] = useState("");

  // Clear any cached data on mount
  useEffect(() => {
    queryClient.removeQueries({ queryKey: ["/api/hunt-invitations"] });
    queryClient.removeQueries({ queryKey: [`/api/hunt-invitations/${id}`] });
  }, [queryClient, id]);

  const { data: invitation, isLoading } = useQuery({
    queryKey: [`hunt-invitation-${id}`, id],
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: true,
    queryFn: async () => {
      console.log("🔍 Client: Fetching invitation with URL:", `/api/hunt-invitations/${id}`);
      const response = await fetch(`/api/hunt-invitations/${id}?t=${Date.now()}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      console.log("📥 Client: API response:", data);
      console.log("📥 Client: Is array?", Array.isArray(data));
      console.log("📥 Client: Property data:", data.property);
      console.log("📥 Client: Recipients:", data.recipients);
      return data;
    },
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
          ) && (
            <Polygon
              positions={propertyData.boundaryCoordinates || propertyData.boundary_coordinates}
              color="#f97316"
              weight={2}
              fillOpacity={0.1}
            />
          )}
          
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
          
          {/* Hunting stands */}
          {showStands && huntingStands && huntingStands
            .filter((stand: any) => stand.latitude && stand.longitude)
            .filter((stand: any) => 
              standSearchTerm === "" || 
              stand.name.toLowerCase().includes(standSearchTerm.toLowerCase())
            )
            .map((stand: any) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
              icon={huntingStandIcon}
            >
              <Popup>
                <div className="font-semibold">{stand.name}</div>
                {stand.description && <div className="text-sm text-gray-600">{stand.description}</div>}
              </Popup>
            </Marker>
          ))}
          
          {/* Hunting stand names */}
          {showStands && showStandNames && huntingStands && huntingStands
            .filter((stand: any) => stand.latitude && stand.longitude)
            .filter((stand: any) => 
              standSearchTerm === "" || 
              stand.name.toLowerCase().includes(standSearchTerm.toLowerCase())
            )
            .map((stand: any) => (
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
          ))}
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
                    Passfördelning
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {invitation?.title || propertyData?.name || 'Jaktmark'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/hunt-invitations")}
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
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Deltagare ({acceptedHunters.length})
                </h4>
                
                <div className="space-y-3">
                  {acceptedHunters.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm">Inga accepterade deltagare ännu</p>
                    </div>
                  ) : (
                    acceptedHunters.map((hunter: any) => (
                      <div key={hunter.id} className="border rounded-lg p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                              {hunter.profilePicture ? (
                                <img src={hunter.profilePicture} alt={hunter.recipientName} className="w-8 h-8 rounded-full object-cover" />
                              ) : (
                                <User className="h-4 w-4 text-gray-500" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-sm text-gray-900">{hunter.recipientName}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-gray-700">Tilldelade pass:</label>
                          <div className="flex flex-wrap gap-1">
                            {hunter.assignedStands && hunter.assignedStands.length > 0 ? (
                              hunter.assignedStands.map((standId: string) => {
                                const stand = huntingStands.find((s: any) => s.id === parseInt(standId));
                                return (
                                  <Badge key={standId} variant="secondary" className="text-xs">
                                    {stand?.name || standId}
                                  </Badge>
                                );
                              })
                            ) : (
                              <span className="text-xs text-gray-500">Inga pass tilldelade</span>
                            )}
                          </div>
                          
                          {/* Pass assignment - dynamic based on hunt days */}
                          <div className="border rounded p-2 space-y-2">
                            <label className="text-xs font-medium text-gray-700">Tilldelade pass</label>
                            <div className="space-y-2">
                              {huntDays === 1 ? (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-gray-700">Dag 1</span>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-6 w-6 p-0"
                                      onClick={() => {
                                        // Add pass functionality
                                      }}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                  </div>
                                  <div>
                                    <label className="text-xs text-gray-500">Förmiddag</label>
                                    <input
                                      type="text"
                                      placeholder="T.ex. T1, Björkpasset"
                                      className="w-full h-8 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      onChange={(e) => {
                                        handleAssignStand(hunter.id, [e.target.value]);
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs text-gray-500">Eftermiddag</label>
                                    <input
                                      type="text"
                                      placeholder="T.ex. T2, Tallpasset"
                                      className="w-full h-8 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                      onChange={(e) => {
                                        handleAssignStand(hunter.id, [e.target.value]);
                                      }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                Array.from({ length: huntDays }, (_, dayIndex) => (
                                  <div key={dayIndex} className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-gray-700">Dag {dayIndex + 1}</span>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 w-6 p-0"
                                        onClick={() => {
                                          // Add pass functionality
                                        }}
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                    <div>
                                      <label className="text-xs text-gray-500">Förmiddag</label>
                                      <input
                                        type="text"
                                        placeholder="T.ex. T1, Björkpasset"
                                        className="w-full h-8 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        onChange={(e) => {
                                          handleAssignStand(hunter.id, [e.target.value]);
                                        }}
                                      />
                                    </div>
                                    <div>
                                      <label className="text-xs text-gray-500">Eftermiddag</label>
                                      <input
                                        type="text"
                                        placeholder="T.ex. T2, Tallpasset"
                                        className="w-full h-8 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        onChange={(e) => {
                                          handleAssignStand(hunter.id, [e.target.value]);
                                        }}
                                      />
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}