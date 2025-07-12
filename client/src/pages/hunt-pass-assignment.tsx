import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation, useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import BackButton from "@/components/back-button";
import Navigation from "@/components/navigation";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Users, MapPin, Calendar, CheckCircle, AlertCircle } from "lucide-react";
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

  const { data: invitation, isLoading } = useQuery({
    queryKey: ["/api/hunt-invitations", id],
    enabled: !!id,
  });

  const { data: property } = useQuery({
    queryKey: ["/api/properties", invitation?.propertyId],
    enabled: !!invitation?.propertyId,
  });

  const { data: huntingStands = [] } = useQuery({
    queryKey: ["/api/properties", invitation?.propertyId, "stands"],
    enabled: !!invitation?.propertyId,
  });

  const assignStandMutation = useMutation({
    mutationFn: async ({ recipientId, standIds }: { recipientId: number; standIds: string[] }) => {
      return await apiRequest(`/api/hunt-invitations/${id}/assign-stands`, "POST", {
        recipientId,
        standIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations", id] });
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-sage">
        <Navigation />
        <div className="flex items-center justify-center pt-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar jaktinbjudan...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-sage">
        <Navigation />
        <div className="flex items-center justify-center pt-32">
          <div className="text-center">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Jaktinbjudan hittades inte</h2>
            <p className="text-gray-600 mb-4">Den begärda jaktinbjudan kunde inte hittas.</p>
            <Button onClick={() => navigate("/hunt-invitations")}>
              Tillbaka till jaktinbjudningar
            </Button>
          </div>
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

  return (
    <div className="min-h-screen bg-sage">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <BackButton text="Tillbaka till Jaktinbjudningar" />
        
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">{invitation.title}</h1>
          <p className="text-gray-600 mt-1">Tilldela jaktpass till accepterade deltagare</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 h-[calc(100vh-200px)]">
          {/* Map Section - 4/5 width */}
          <div className="lg:col-span-4">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Karta - {property?.name || 'Jaktmark'}
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[calc(100%-80px)]">
                {property && (
                  <MapContainer
                    center={property.centerLatitude && property.centerLongitude 
                      ? [property.centerLatitude, property.centerLongitude] 
                      : [59.3293, 18.0686]}
                    zoom={15}
                    style={{ height: '100%', width: '100%' }}
                    className="rounded-lg"
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    
                    {/* Property boundaries */}
                    {property.boundaries && (
                      <Polygon
                        positions={property.boundaries}
                        color="#f97316"
                        weight={2}
                        fillOpacity={0.1}
                      />
                    )}
                    
                    {/* Hunting areas */}
                    {property.huntingAreas && property.huntingAreas.map((area: any, index: number) => (
                      <Polygon
                        key={index}
                        positions={area.coordinates}
                        color="#16a34a"
                        weight={2}
                        fillOpacity={0.2}
                      />
                    ))}
                    
                    {/* Hunting stands */}
                    {huntingStands.map((stand: any) => (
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
                  </MapContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Assignment Panel - 1/5 width */}
          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Deltagare ({acceptedHunters.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 overflow-y-auto max-h-[calc(100vh-300px)]">
                {acceptedHunters.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">Inga accepterade deltagare ännu</p>
                  </div>
                ) : (
                  acceptedHunters.map((hunter: any) => (
                    <div key={hunter.id} className="border rounded-lg p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-gray-900">{hunter.recipientName}</p>
                          <p className="text-sm text-gray-500">{hunter.recipientEmail}</p>
                        </div>
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Accepterad
                        </Badge>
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
                        
                        <Select
                          onValueChange={(value) => {
                            const currentStands = hunter.assignedStands || [];
                            const newStands = currentStands.includes(value) 
                              ? currentStands.filter((s: string) => s !== value)
                              : [...currentStands, value];
                            handleAssignStand(hunter.id, newStands);
                          }}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Välj pass" />
                          </SelectTrigger>
                          <SelectContent>
                            {huntingStands.map((stand: any) => (
                              <SelectItem key={stand.id} value={stand.id.toString()}>
                                {stand.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Hunt Details */}
        <div className="mt-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {invitation.huntDate ? new Date(invitation.huntDate).toLocaleDateString('sv-SE') : 'Inget datum'}
                    {invitation.huntEndDate && 
                      ` - ${new Date(invitation.huntEndDate).toLocaleDateString('sv-SE')}`
                    }
                    {invitation.huntTime && ` kl. ${invitation.huntTime}`}
                  </span>
                </div>
                {invitation.meetingPoint && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    <span>{invitation.meetingPoint}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}