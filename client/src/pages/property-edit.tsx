import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Save, Plus, Edit3 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import StableMap from "@/components/stable-map";
import FullscreenMapEditor from "@/components/fullscreen-map-editor";


interface PropertyData {
  id: number;
  name: string;
  description?: string;
  boundaryCoordinates: number[][];
  centerLatitude: number;
  centerLongitude: number;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export default function PropertyEdit() {
  const [, params] = useRoute("/properties/:id/edit");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [boundaryCoordinates, setBoundaryCoordinates] = useState<number[][]>([]);
  const [showAreaDialog, setShowAreaDialog] = useState(false);
  const [areaBoundary, setAreaBoundary] = useState<number[][]>([]);
  const [areaName, setAreaName] = useState("");
  const [editingStand, setEditingStand] = useState<any>(null);
  const [standEditName, setStandEditName] = useState("");
  const [showMapEditor, setShowMapEditor] = useState(false);

  const { data: property, isLoading } = useQuery<PropertyData>({
    queryKey: ['/api/properties', params?.id],
    queryFn: () => fetch(`/api/properties/${params?.id}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: areas = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'areas'],
    queryFn: () => fetch(`/api/properties/${params?.id}/areas`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch areas');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: huntingStands = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunting stands');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  useEffect(() => {
    if (property) {
      setName(property.name);
      setDescription(property.description || "");
      setBoundaryCoordinates(property.boundaryCoordinates || []);
    }
  }, [property]);

  const updatePropertyMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; boundaryCoordinates: number[][] }) => {
      const response = await fetch(`/api/properties/${params?.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        throw new Error('Failed to update property');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Jaktmark uppdaterad",
        description: "Jaktmarken har uppdaterats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id], exact: true });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte uppdatera jaktmarken.",
        variant: "destructive",
      });
    },
  });

  const updateStandMutation = useMutation({
    mutationFn: async (stand: any) => {
      return apiRequest(`/api/properties/${params?.id}/stands/${stand.id}`, 'PATCH', {
        name: stand.name,
        latitude: stand.latitude,
        longitude: stand.longitude,
      });
    },
    onSuccess: () => {
      toast({
        title: "Jaktpass uppdaterat",
        description: "Jaktpasset har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte uppdatera jaktpass.",
        variant: "destructive",
      });
    },
  });

  const deleteStandMutation = useMutation({
    mutationFn: async (standId: number) => {
      return apiRequest(`/api/properties/${params?.id}/stands/${standId}`, 'DELETE');
    },
    onSuccess: () => {
      toast({
        title: "Jaktpass raderat",
        description: "Jaktpasset har tagits bort framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte radera jaktpass.",
        variant: "destructive",
      });
    },
  });

  const createAreaMutation = useMutation({
    mutationFn: async (data: { name: string; boundaryCoordinates: number[][]; centerLatitude: number; centerLongitude: number }) => {
      return apiRequest(`/api/properties/${params?.id}/areas`, "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Jaktområde skapat",
        description: "Nytt jaktområde har skapats framgångsrikt.",
      });
      setShowAreaDialog(false);
      setAreaName("");
      setAreaBoundary([]);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updatePropertyMutation.mutate({
      name,
      description,
      boundaryCoordinates
    });
  };

  const handleCreateArea = () => {
    if (!areaName.trim()) {
      toast({
        title: "Fel",
        description: "Namn krävs för jaktområdet.",
        variant: "destructive",
      });
      return;
    }

    if (areaBoundary.length < 3) {
      toast({
        title: "Fel", 
        description: "Minst 3 punkter krävs för att skapa ett område.",
        variant: "destructive",
      });
      return;
    }

    const latSum = areaBoundary.reduce((sum, coord) => sum + coord[0], 0);
    const lngSum = areaBoundary.reduce((sum, coord) => sum + coord[1], 0);
    const centerLat = latSum / areaBoundary.length;
    const centerLng = lngSum / areaBoundary.length;

    createAreaMutation.mutate({
      name: areaName.trim(),
      boundaryCoordinates: areaBoundary,
      centerLatitude: centerLat,
      centerLongitude: centerLng,
    });
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
          <div className="container mx-auto px-4 py-8">
            <div>Laddar...</div>
          </div>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
          <div className="container mx-auto px-4 py-8">
            <div>Jaktmark hittades inte</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div 
        className="min-h-screen bg-cover bg-center bg-no-repeat relative"
        style={{ backgroundColor: '#f8fafc' }}
      >
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="relative z-10 container mx-auto px-4 py-8">
          <BackButton href={`/property/${params?.id}`} />
          
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>Redigera jaktmark</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="name" className="text-sm">Namn</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ange namn på jaktmarken"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="description" className="text-sm">Beskrivning</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Ange beskrivning (valfritt)"
                      rows={2}
                      className="mt-1"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={handleSave}
                      disabled={updatePropertyMutation.isPending}
                      className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {updatePropertyMutation.isPending ? 'Sparar...' : 'Spara ändringar'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setLocation(`/property/${params?.id}`)}
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      Avbryt
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Karta</CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                  {property && (
                    <div className="h-[500px] w-full relative">
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg">
                        <div className="text-center">
                          <Button
                            onClick={() => setShowMapEditor(true)}
                            size="lg"
                            className="mb-2 bg-orange-600 hover:bg-orange-700 text-white"
                          >
                            <Edit3 className="h-5 w-5 mr-2" />
                            Redigera kartan
                          </Button>
                          <p className="text-sm text-gray-600">
                            Öppna fullskärms-kartredigeraren för att redigera markgränser
                          </p>
                        </div>
                      </div>
                      
                      {/* Preview of current boundary */}
                      {property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                        <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
                          <div className="text-sm font-medium text-gray-900">Nuvarande gränser</div>
                          <div className="text-xs text-gray-600 mt-1">
                            {property.boundaryCoordinates.length} punkter definierade
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Dialog för att skapa jaktområde */}
        <Dialog open={showAreaDialog} onOpenChange={setShowAreaDialog}>
          <DialogContent className="max-w-6xl max-h-[90vh] p-0">
            <DialogHeader className="p-6 pb-0">
              <DialogTitle>Skapa nytt jaktområde</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
              <div className="lg:col-span-1">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="area-name">Namn på området</Label>
                    <Input
                      id="area-name"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      placeholder="T.ex. Norra skogen"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleCreateArea}
                      disabled={createAreaMutation.isPending}
                      className="flex-1"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {createAreaMutation.isPending ? 'Skapar...' : 'Skapa område'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowAreaDialog(false)}
                    >
                      Avbryt
                    </Button>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className="h-[500px] w-full">
                  <StableMap
                    onBoundaryComplete={(coordinates: number[][], center: { lat: number; lng: number }) => {
                      setAreaBoundary(coordinates);
                    }}
                    propertyBoundary={property?.boundaryCoordinates || []}
                    initialCenter={[property?.centerLatitude || 59.3293, property?.centerLongitude || 18.0686]}
                    existingAreas={areas}
                    className="h-full"
                  />
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Hunting Stand Dialog */}
        <Dialog open={!!editingStand} onOpenChange={() => setEditingStand(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Redigera Pass</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="stand-name">Passnamn</Label>
                <Input
                  id="stand-name"
                  value={standEditName}
                  onChange={(e) => setStandEditName(e.target.value)}
                  placeholder="Ange passnamn"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (!standEditName.trim()) return;
                    
                    fetch(`/api/hunting-stands/${editingStand.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name: standEditName.trim() })
                    })
                      .then(() => {
                        queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                        toast({
                          title: "Pass uppdaterat",
                          description: `Passet har döpts om till "${standEditName.trim()}".`,
                        });
                        setEditingStand(null);
                        setStandEditName("");
                      })
                      .catch(() => {
                        toast({
                          title: "Fel",
                          description: "Kunde inte uppdatera passet.",
                          variant: "destructive",
                        });
                      });
                  }}
                  disabled={!standEditName.trim()}
                  className="flex-1"
                >
                  Spara
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingStand(null);
                    setStandEditName("");
                  }}
                >
                  Avbryt
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Fullscreen Map Editor */}
        {property && (
          <FullscreenMapEditor
            isOpen={showMapEditor}
            onClose={() => {
              console.log('FullscreenMapEditor onClose called, navigating to property detail');
              setShowMapEditor(false);
              setLocation(`/property/${params?.id}`);
            }}
            property={property}
            existingAreas={areas}
            huntingStands={huntingStands}
            onStandUpdate={(stand) => updateStandMutation.mutate(stand)}
            onStandDelete={(standId) => deleteStandMutation.mutate(standId)}
            onSave={(coordinates: number[][], center: { lat: number; lng: number }) => {
              const updateData = {
                boundaryCoordinates: coordinates,
                centerLatitude: center.lat,
                centerLongitude: center.lng,
              };
              
              fetch(`/api/properties/${property.id}`, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify(updateData),
              }).then(() => {
                queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id], exact: true });
                toast({
                  title: "Markgränser uppdaterade",
                  description: "Nya gränser har sparats framgångsrikt.",
                });
                setLocation(`/property/${params?.id}`);
              }).catch((error) => {
                console.error('Error updating property:', error);
                toast({
                  title: "Fel",
                  description: "Kunne inte uppdatera markgränser.",
                  variant: "destructive",
                });
              });
            }}
          />
        )}
      </div>
    </>
  );
}