import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save, Plus, Maximize, Minimize } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import { Link } from "wouter";
import BackButton from "@/components/back-button";
import PropertyBoundaryDrawerStable from "@/components/property-boundary-drawer-stable";
import forestBackground from "@assets/forest_1749141956319.jpg";

interface PropertyData {
  id: number;
  name: string;
  description?: string;
  boundaryCoordinates: number[][];
  centerLatitude: number;
  centerLongitude: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
}

export default function PropertyEditPage() {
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
  const [huntingStandSearch, setHuntingStandSearch] = useState<string>("");
  const [showStandNames, setShowStandNames] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMapFullscreen, setIsMapFullscreen] = useState<boolean>(false);
  const [editingStand, setEditingStand] = useState<any>(null);
  const [standEditName, setStandEditName] = useState<string>("");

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

  const { data: huntingStands = [], refetch: refetchStands } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunting stands');
      return res.json();
    }),
    enabled: !!params?.id,
    refetchOnWindowFocus: false,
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
      // Don't navigate away or invalidate stand queries to preserve positions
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

  const createAreaMutation = useMutation({
    mutationFn: async (areaData: { name: string; boundaryCoordinates: number[][]; centerLatitude: number; centerLongitude: number }) => {
      return apiRequest(`/api/properties/${params?.id}/areas`, "POST", areaData);
    },
    onSuccess: () => {
      toast({
        title: "Framgång",
        description: "Jaktområdet har skapats",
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

  const updateAreaMutation = useMutation({
    mutationFn: async ({ areaId, boundaryCoordinates }: { areaId: number; boundaryCoordinates: number[][] }) => {
      // Calculate new center coordinates
      const latSum = boundaryCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = boundaryCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const centerLat = latSum / boundaryCoordinates.length;
      const centerLng = lngSum / boundaryCoordinates.length;

      return apiRequest(`/api/areas/${areaId}`, "PATCH", {
        boundaryCoordinates,
        centerLatitude: centerLat,
        centerLongitude: centerLng,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: "Kunde inte uppdatera jaktområdet",
        variant: "destructive",
      });
    },
  });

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

    // Calculate center from boundary coordinates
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

  const handleSave = () => {
    if (!name.trim()) {
      toast({
        title: "Fel",
        description: "Namn krävs för jaktmarken.",
        variant: "destructive",
      });
      return;
    }

    // Update property without navigating away to preserve stand positions
    const updateData = {
      name: name.trim(),
      description: description.trim(),
      boundaryCoordinates,
    };

    fetch(`/api/properties/${params?.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData),
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to update property');
      }
      return response.json();
    })
    .then(() => {
      toast({
        title: "Jaktmark uppdaterad",
        description: "Jaktmarken har uppdaterats framgångsrikt.",
      });
      // Invalidate all property-related queries to ensure fresh data on main view
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      // Also invalidate stands cache to ensure fresh data
      queryClient.removeQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
    })
    .catch(error => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte uppdatera jaktmarken.",
        variant: "destructive",
      });
    });
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar jaktmarksinformation...</p>
          </div>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold text-gray-600 mb-2">Jaktmark hittades inte</h2>
            <p className="text-gray-500 mb-6">Den begärda jaktmarken kunde inte hittas.</p>
            <Link href="/properties">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Tillbaka till jaktmarker
              </Button>
            </Link>
          </div>
        </div>
      </>
    );
  }

  // Hide navbar and apply fullscreen styles
  useEffect(() => {
    if (isFullscreen) {
      // Create a style element to override all possible navbar styles
      const style = document.createElement('style');
      style.id = 'fullscreen-navbar-hide';
      style.innerHTML = `
        nav, header, .navbar, [role="navigation"] {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          z-index: -1 !important;
        }
        body {
          overflow: hidden !important;
        }
        #root {
          height: 100vh !important;
          overflow: hidden !important;
        }
      `;
      document.head.appendChild(style);
      
      // Also directly manipulate the navbar element
      const navbar = document.querySelector('nav');
      if (navbar) {
        (navbar as HTMLElement).style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important; z-index: -1 !important;';
      }
    } else {
      // Remove the style override
      const style = document.getElementById('fullscreen-navbar-hide');
      if (style) {
        style.remove();
      }
      
      // Restore navbar
      const navbar = document.querySelector('nav');
      if (navbar) {
        (navbar as HTMLElement).style.cssText = '';
      }
      
      document.body.style.overflow = '';
      const root = document.getElementById('root');
      if (root) {
        root.style.cssText = '';
      }
    }
    
    // Cleanup on unmount
    return () => {
      const style = document.getElementById('fullscreen-navbar-hide');
      if (style) {
        style.remove();
      }
      const navbar = document.querySelector('nav');
      if (navbar) {
        (navbar as HTMLElement).style.cssText = '';
      }
      document.body.style.overflow = '';
      const root = document.getElementById('root');
      if (root) {
        root.style.cssText = '';
      }
    };
  }, [isFullscreen, isMapFullscreen]);



  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[99999] bg-white p-4 overflow-auto" style={{ zIndex: 99999 }}>
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Redigera jaktmark - Helskärm</h1>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFullscreen(false)}
            >
              <Minimize className="h-4 w-4 mr-2" />
              Minimera
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.href = `/property/${params?.id}`}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Avsluta
            </Button>
          </div>
        </div>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle>Karta</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              <Maximize className="h-4 w-4 mr-2" />
              Helskärm
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            {property && (
              <div className={isMapFullscreen ? "fixed inset-0 z-50 bg-white" : "w-full h-[calc(100vh-200px)] relative"}>
                {isMapFullscreen && (
                  <div className="absolute top-4 right-4 z-[1000] flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsMapFullscreen(false)}
                      className="bg-white/90 backdrop-blur-sm"
                    >
                      <Minimize className="h-4 w-4 mr-2" />
                      Stäng fullskärm
                    </Button>
                  </div>
                )}
                {!isMapFullscreen && (
                  <div className="absolute top-4 right-4 z-[1000]">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsMapFullscreen(true)}
                      className="bg-white/90 backdrop-blur-sm"
                    >
                      <Maximize className="h-4 w-4 mr-2" />
                      Fullskärm
                    </Button>
                  </div>
                )}
                <PropertyBoundaryDrawer
                  key={`property-${property.id}-${property.boundaryCoordinates?.length || 0}`}
                  initialBoundary={property.boundaryCoordinates || []}
                  initialCenter={property.centerLatitude && property.centerLongitude ? [property.centerLatitude, property.centerLongitude] : undefined}
                  onBoundaryComplete={(coordinates: number[][], center: { lat: number; lng: number }) => {
                    setBoundaryCoordinates(coordinates);
                    if (property) {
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
                      }).catch((error) => {
                        console.error('Error updating property:', error);
                      });
                    }
                  }}
                  editMode={true}
                  showAddAreaButton={true}
                  onAddHuntingArea={() => setShowAreaDialog(true)}
                  existingAreas={areas}
                  onAreaUpdate={(areaId, newBoundary) => {
                    updateAreaMutation.mutate({ areaId, boundaryCoordinates: newBoundary });
                  }}
                  huntingStands={huntingStands}
                  onStandUpdate={(standId, newPosition) => {
                    const updateData = {
                      latitude: newPosition.lat,
                      longitude: newPosition.lng
                    };
                    apiRequest(`/api/hunting-stands/${standId}`, 'PATCH', updateData)
                      .then(() => {
                        queryClient.setQueryData(['/api/properties', params?.id, 'stands'], (oldData: any) => {
                          if (!oldData) return oldData;
                          return oldData.map((stand: any) => 
                            stand.id === standId 
                              ? { ...stand, latitude: newPosition.lat, longitude: newPosition.lng }
                              : stand
                          );
                        });
                        
                        toast({
                          title: "Pass flyttat",
                          description: "Pass position uppdaterad framgångsrikt.",
                        });
                      })
                      .catch((error) => {
                        toast({
                          title: "Fel",
                          description: "Kunde inte flytta pass.",
                          variant: "destructive",
                        });
                      });
                  }}
                  onStandDelete={(standId) => {
                    apiRequest(`/api/hunting-stands/${standId}`, 'DELETE')
                      .then(() => {
                        refetchStands();
                        toast({
                          title: "Pass borttaget",
                          description: "Pass har tagits bort framgångsrikt.",
                        });
                      })
                      .catch((error) => {
                        toast({
                          title: "Fel",
                          description: "Kunde inte ta bort pass.",
                          variant: "destructive",
                        });
                      });
                  }}
                  onStandAdd={(position) => {
                    const standName = window.prompt(
                      "Vad vill du döpa det nya passet?", 
                      `Pass ${(huntingStands?.length || 0) + 1}`
                    );
                    
                    if (!standName || standName.trim() === "") {
                      toast({
                        title: "Avbrutet",
                        description: "Inget pass skapades.",
                      });
                      return;
                    }
                    
                    const standData = {
                      name: standName.trim(),
                      description: "",
                      latitude: position.lat,
                      longitude: position.lng,
                      standType: "pass"
                    };
                    
                    apiRequest(`/api/properties/${params?.id}/stands/manual`, 'POST', standData)
                      .then(() => {
                        refetchStands();
                        toast({
                          title: "Pass tillagt",
                          description: `${standName.trim()} har lagts till framgångsrikt.`,
                        });
                      })
                      .catch((error) => {
                        toast({
                          title: "Fel",
                          description: "Kunde inte lägga till pass.",
                          variant: "destructive",
                        });
                      });
                  }}
                  huntingStandSearch={huntingStandSearch}
                  onHuntingStandSearchChange={setHuntingStandSearch}
                  showStandNames={showStandNames}
                  onShowStandNamesChange={setShowStandNames}
                  className="h-full w-full"
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <Navigation />
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: `url(${forestBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Overlay for better readability */}
        <div className="absolute inset-0 bg-sage/90"></div>
        <div className="relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <div className="flex justify-start mb-4">
            <BackButton text="Tillbaka" onClick={() => window.location.href = `/property/${params?.id}`} className="text-gray-900 hover:text-gray-700 flex items-center" />
          </div>
          <div className="text-left">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Redigera jaktmark</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Uppdatera information och gränser för jaktmarken
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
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
              <CardContent className="p-6">
                {property && (
                  <div className="h-[700px] w-full">
                    <PropertyBoundaryDrawer
                      key={`property-${property.id}-${property.boundaryCoordinates?.length || 0}`}
                      initialBoundary={property.boundaryCoordinates || []}
                      initialCenter={property.centerLatitude && property.centerLongitude ? [property.centerLatitude, property.centerLongitude] : undefined}
                      onBoundaryComplete={(coordinates: number[][], center: { lat: number; lng: number }) => {
                        setBoundaryCoordinates(coordinates);
                        // Auto-update property center when boundary changes
                        if (property) {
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
                            // Only invalidate property data, not stands to preserve positions
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id], exact: true });
                          }).catch((error) => {
                            console.error('Error updating property:', error);
                          });
                        }
                      }}
                      editMode={true}
                      showAddAreaButton={true}
                      onAddHuntingArea={() => setShowAreaDialog(true)}
                      existingAreas={areas}
                      onAreaUpdate={(areaId, newBoundary) => {
                        updateAreaMutation.mutate({ areaId, boundaryCoordinates: newBoundary });
                      }}
                      huntingStands={huntingStands}
                      onStandUpdate={(standId, newPosition) => {
                        console.log('Updating hunting stand position:', standId, newPosition);
                        // Update hunting stand position
                        const updateData = {
                          latitude: newPosition.lat,
                          longitude: newPosition.lng
                        };
                        apiRequest(`/api/hunting-stands/${standId}`, 'PATCH', updateData)
                          .then(() => {
                            console.log('Successfully updated hunting stand position');
                            // Update the cache immediately with optimistic update
                            queryClient.setQueryData(['/api/properties', params?.id, 'stands'], (oldData: any) => {
                              if (!oldData) return oldData;
                              const updatedStands = oldData.map((stand: any) => 
                                stand.id === standId 
                                  ? { ...stand, latitude: newPosition.lat, longitude: newPosition.lng }
                                  : stand
                              );
                              console.log('Updated stands cache:', updatedStands.find((s: any) => s.id === standId));
                              return updatedStands;
                            });
                            
                            toast({
                              title: "Pass flyttat",
                              description: "Pass position uppdaterad framgångsrikt.",
                            });
                          })
                          .catch((error) => {
                            console.error('Error updating hunting stand position:', error);
                            toast({
                              title: "Fel",
                              description: "Kunde inte flytta pass.",
                              variant: "destructive",
                            });
                          });
                      }}
                      onStandDelete={(standId) => {
                        console.log('Deleting hunting stand:', standId);
                        // Delete hunting stand
                        apiRequest(`/api/hunting-stands/${standId}`, 'DELETE')
                          .then(() => {
                            console.log('Successfully deleted hunting stand');
                            refetchStands();
                            toast({
                              title: "Pass borttaget",
                              description: "Pass har tagits bort framgångsrikt.",
                            });
                          })
                          .catch((error) => {
                            console.error('Error deleting hunting stand:', error);
                            toast({
                              title: "Fel",
                              description: "Kunde inte ta bort pass.",
                              variant: "destructive",
                            });
                          });
                      }}
                      onStandEdit={(stand) => {
                        setEditingStand(stand);
                        setStandEditName(stand.name);
                      }}
                      onStandAdd={(position) => {
                        console.log('Creating new hunting stand at:', position);
                        
                        // Prompt user for stand name
                        const standName = window.prompt(
                          "Vad vill du döpa det nya passet?", 
                          `Pass ${(huntingStands?.length || 0) + 1}`
                        );
                        
                        if (!standName || standName.trim() === "") {
                          toast({
                            title: "Avbrutet",
                            description: "Inget pass skapades.",
                          });
                          return;
                        }
                        
                        // Add new hunting stand
                        const standData = {
                          name: standName.trim(),
                          description: "",
                          latitude: position.lat,
                          longitude: position.lng,
                          standType: "pass"
                        };
                        
                        apiRequest(`/api/properties/${params?.id}/stands/manual`, 'POST', standData)
                          .then(() => {
                            console.log('Successfully created hunting stand');
                            refetchStands();
                            toast({
                              title: "Pass tillagt",
                              description: `${standName.trim()} har lagts till framgångsrikt.`,
                            });
                          })
                          .catch((error) => {
                            console.error('Error creating hunting stand:', error);
                            toast({
                              title: "Fel",
                              description: "Kunde inte lägga till pass.",
                              variant: "destructive",
                            });
                          });
                      }}
                      huntingStandSearch={huntingStandSearch}
                      onHuntingStandSearchChange={setHuntingStandSearch}
                      showStandNames={showStandNames}
                      onShowStandNamesChange={setShowStandNames}
                      className="h-full w-full"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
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
                  <PropertyBoundaryDrawer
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
                  placeholder="Ange passnamn..."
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
        </div>
        </div>
      </div>
    </>
  );
}