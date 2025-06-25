import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import type { Hunt, HuntImage } from "@shared/schema";
import { SPECIES_OPTIONS, DOG_ROLES } from "@shared/schema";
import { Trash2, Plus, Star, StarOff, X } from "lucide-react";
import LeafletHuntDetailMap from "@/components/leaflet-hunt-detail-map";
import HuntInteractions from "@/components/hunt-interactions";
import BackButton from "@/components/back-button";


// Function to clean up location address format
function formatLocation(location: string): string {
  if (!location) return 'Ej registrerat';
  
  // Split by comma and clean up each part
  const parts = location.split(',').map(part => part.trim());
  
  // Remove only län, postnummer, and country - keep place name and kommun
  const cleanedParts = parts.filter(part => {
    // Remove if it contains "län"
    if (part.toLowerCase().includes('län')) return false;
    // Remove if it's a postal code (numbers with spaces)
    if (/^\d+\s*\d*$/.test(part)) return false;
    // Remove if it's "Sverige" or other countries
    if (part.toLowerCase() === 'sverige' || part.toLowerCase() === 'sweden') return false;
    return true;
  });
  
  return cleanedParts.join(', ') || 'Ej registrerat';
}

export default function HuntDetail() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Hunt> & { huntImage?: File }>({});
  const [isShared, setIsShared] = useState(false);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [showImageUpload, setShowImageUpload] = useState(false);
  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Obehörig",
        description: "Du är utloggad. Loggar in igen...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: hunt, isLoading: isHuntLoading } = useQuery<Hunt>({
    queryKey: [`/api/hunts/${id}`],
    enabled: isAuthenticated && !!id,
  });

  const { data: huntImages = [], isLoading: isImagesLoading } = useQuery<HuntImage[]>({
    queryKey: [`/api/hunts/${id}/images`],
    enabled: isAuthenticated && !!id,
  });

  // Get custom background for hunt list (same as hunt list page)
  const { data: backgroundData } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-list-background'],
  });

  // Fetch user's hunting properties for edit form
  const { data: properties = [] } = useQuery<Array<{ id: number; name: string }>>({
    queryKey: ["/api/properties"],
    enabled: isAuthenticated,
  });

  const updateHuntMutation = useMutation({
    mutationFn: async (data: Partial<Hunt> & { huntImage?: File }) => {
      const formData = new FormData();
      
      // Add all hunt data to form
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && key !== 'huntImage') {
          formData.append(key, value.toString());
        }
      });

      // Handle image upload if present
      if (data.huntImage instanceof File) {
        formData.append('huntImage', data.huntImage);
      }

      const response = await fetch(`/api/hunts/${id}`, {
        method: 'PUT',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to update hunt');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Uppdaterat",
        description: "Jaktinformationen har sparats.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/hunts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trophy-summary'] });
      // Force immediate refetch of all hunt-related queries to update miniature maps
      queryClient.refetchQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/hunts');
        }
      });
      setIsEditing(false);
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte spara ändringarna. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Share hunt mutation
  const shareHuntMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/hunts/${id}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to share hunt');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Delat",
        description: `Jakten har delats med ${data.friendCount} vänner.`,
      });
      setIsShared(true);
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte dela jakten. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Delete hunt mutation
  const deleteHuntMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/hunts/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to delete hunt');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Raderat",
        description: "Jakten har raderats.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/hunts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/trophy-summary'] });
      setLocation('/');
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte radera jakten. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Image upload mutation
  const uploadImageMutation = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        const formData = new FormData();
        formData.append('image', file);
        
        const response = await fetch(`/api/hunts/${id}/images`, {
          method: 'POST',
          body: formData,
        });
        
        if (!response.ok) {
          throw new Error('Failed to upload image');
        }
      }
    },
    onSuccess: () => {
      toast({
        title: "Uppladdning lyckades",
        description: "Bilderna har laddats upp.",
      });
      setNewImages([]);
      setShowImageUpload(false);
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${id}/images`] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte ladda upp bilderna. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Delete image mutation
  const deleteImageMutation = useMutation({
    mutationFn: async (imageId: number) => {
      const response = await fetch(`/api/hunt-images/${imageId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete image');
      }
    },
    onSuccess: () => {
      toast({
        title: "Raderat",
        description: "Bilden har raderats.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${id}/images`] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte radera bilden. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Set primary image mutation
  const setPrimaryImageMutation = useMutation({
    mutationFn: async (imageId: number) => {
      const response = await fetch(`/api/hunt-images/${imageId}/primary`, {
        method: 'PUT',
      });
      if (!response.ok) {
        throw new Error('Failed to set primary image');
      }
    },
    onSuccess: () => {
      toast({
        title: "Uppdaterat",
        description: "Huvudbilden har uppdaterats.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${id}/images`] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte sätta huvudbild. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = () => {
    if (hunt) {
      setEditData({ ...hunt });
      setIsEditing(true);
    }
  };

  const handleSave = () => {
    updateHuntMutation.mutate(editData);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({});
  };

  const handleShare = () => {
    shareHuntMutation.mutate();
  };

  const handleDelete = () => {
    if (window.confirm('Är du säker på att du vill radera denna jakt? Detta kan inte ångras.')) {
      deleteHuntMutation.mutate();
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditData({ ...editData, huntImage: file });
    }
  };

  const handleMultipleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewImages(files);
  };

  const handleUploadImages = () => {
    if (newImages.length > 0) {
      uploadImageMutation.mutate(newImages);
    }
  };

  const handleDeleteImage = (imageId: number) => {
    if (window.confirm('Är du säker på att du vill radera denna bild?')) {
      deleteImageMutation.mutate(imageId);
    }
  };

  const handleSetPrimaryImage = (imageId: number) => {
    setPrimaryImageMutation.mutate(imageId);
  };

  const getWindDirection = (degrees: number): string => {
    const directions = [
      'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
      'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
    ];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  };

  if (isLoading || !isAuthenticated) {
    return null;
  }

  // Use only uploaded background, no fallback
  const backgroundImage = backgroundData?.imageUrl;

  return (
    <div 
      className="min-h-screen relative"
      style={backgroundImage ? {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : {
        backgroundColor: '#f8fafc'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <BackButton text="Tillbaka" />
          <h1 className="text-3xl font-bold text-charcoal mb-2">
            {hunt ? `${hunt.species.charAt(0).toUpperCase() + hunt.species.slice(1)} - ${(() => {
              const date = new Date(hunt.huntDate);
              const months = [
                'januari', 'februari', 'mars', 'april', 'maj', 'juni',
                'juli', 'augusti', 'september', 'oktober', 'november', 'december'
              ];
              return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
            })()}` : 'Laddar...'}
          </h1>
        </div>
        
        {isHuntLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-32 mb-4" />
                <div className="space-y-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="grid grid-cols-2 gap-4">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-24 mb-4" />
                <Skeleton className="w-full h-64 rounded-lg" />
              </CardContent>
            </Card>
          </div>
        ) : hunt ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Hunt Information */}
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-xl text-charcoal">Jaktinformation</h3>
                  {!isEditing ? (
                    <Button 
                      onClick={handleShare}
                      disabled={shareHuntMutation.isPending || isShared}
                      variant="outline"
                      size="sm"
                      className={isShared 
                        ? "text-green-600 border-green-600 hover:bg-green-50" 
                        : "text-black border-black hover:bg-black hover:text-white"
                      }
                    >
                      {isShared ? (
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                        </svg>
                      )}
                      {shareHuntMutation.isPending ? "Delar..." : isShared ? "Delad" : "Dela"}
                    </Button>
                  ) : (
                    <div className="space-x-2">
                      <Button 
                        onClick={handleSave}
                        disabled={updateHuntMutation.isPending}
                        size="sm"
                        className="bg-forest hover:bg-hunter text-white"
                      >
                        {updateHuntMutation.isPending ? "Sparar..." : "Spara"}
                      </Button>
                      <Button 
                        onClick={handleCancel}
                        variant="outline"
                        size="sm"
                      >
                        Avbryt
                      </Button>
                    </div>
                  )}
                </div>
{!isEditing ? (
                  <>
                    {/* Rad 1: Art, Djurtyp, Ålder, Vikt */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Art</p>
                        <p className="text-charcoal">{hunt.species.charAt(0).toUpperCase() + hunt.species.slice(1)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Djurtyp</p>
                        <p className="text-charcoal">{hunt.animalType ? hunt.animalType.charAt(0).toUpperCase() + hunt.animalType.slice(1) : 'Ej registrerat'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Ålder</p>
                        <p className="text-charcoal">{hunt.animalAge ? `${hunt.animalAge} år` : 'Ej registrerat'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Vikt</p>
                        <p className="text-charcoal">{hunt.animalWeight ? `${hunt.animalWeight} kg` : 'Ej registrerat'}</p>
                      </div>
                    </div>

                    {/* Rad 2: Plats, Jaktmark och Pass */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Plats</p>
                        <p className="text-charcoal">{formatLocation(hunt.location)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Jaktmark</p>
                        <p className="text-charcoal">{hunt.property?.name || 'Ej registrerat'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Pass</p>
                        <p className="text-charcoal">{hunt.pass || 'Ej registrerat'}</p>
                      </div>
                    </div>

                    {/* Rad 3: Avstånd, Vapen, Ammunition */}
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Avstånd</p>
                        <p className="text-charcoal">
                          {hunt.shootingDistance ? `${hunt.shootingDistance} m` : 'Ej registrerat'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Vapen</p>
                        <p className="text-charcoal">{hunt.weapon || 'Ej registrerat'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Ammunition</p>
                        <p className="text-charcoal">
                          {hunt.ammunitionType ? hunt.ammunitionType.charAt(0).toUpperCase() + hunt.ammunitionType.slice(1) : 'Ej registrerat'}
                        </p>
                      </div>
                    </div>

                    {/* Rad 4: Antal skott, Antal träff i vital del */}
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Antal skott</p>
                        <p className="text-charcoal">{hunt.shotsFired || 1}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 font-medium">Antal träff i vital del</p>
                        <p className="text-charcoal">{hunt.hitLocation || 'Ej registrerat'}</p>
                      </div>
                      <div></div>
                    </div>



                    {/* Dog Information */}
                    {(hunt.dogName || hunt.dogOwner || hunt.dogBreed || hunt.dogAge || hunt.dogRole) && (
                      <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-gray-200 shadow-sm">
                        <h4 className="font-semibold text-charcoal mb-3 flex items-center">
                          <svg className="w-5 h-5 mr-2 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          Hundinformation
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          {hunt.dogName && (
                            <div>
                              <p className="text-gray-600">Namn</p>
                              <p className="font-medium text-charcoal">{hunt.dogName}</p>
                            </div>
                          )}
                          {hunt.dogOwner && (
                            <div>
                              <p className="text-gray-600">Ägare</p>
                              <p className="font-medium text-charcoal">{hunt.dogOwner}</p>
                            </div>
                          )}
                          {hunt.dogBreed && (
                            <div>
                              <p className="text-gray-600">Ras</p>
                              <p className="font-medium text-charcoal">{hunt.dogBreed}</p>
                            </div>
                          )}
                          {hunt.dogAge !== null && (
                            <div>
                              <p className="text-gray-600">Ålder</p>
                              <p className="font-medium text-charcoal">{hunt.dogAge} år</p>
                            </div>
                          )}
                          {hunt.dogRole && (
                            <div>
                              <p className="text-gray-600">Roll</p>
                              <p className="font-medium text-charcoal capitalize">{hunt.dogRole}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Weather Information */}
                    {(hunt.weatherTemp !== null || hunt.weatherDescription) && (
                      <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-gray-200 shadow-sm">
                        <h4 className="font-semibold text-charcoal mb-3 flex items-center">
                          <svg className="w-5 h-5 mr-2 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                          </svg>
                          Väderförhållanden
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                          {hunt.weatherTemp !== null && (
                            <div>
                              <p className="text-gray-600">Temperatur</p>
                              <p className="font-medium text-charcoal">{hunt.weatherTemp}°C</p>
                            </div>
                          )}
                          {hunt.weatherDescription && (
                            <div>
                              <p className="text-gray-600">Väder</p>
                              <p className="font-medium text-charcoal capitalize">{hunt.weatherDescription}</p>
                            </div>
                          )}
                          {hunt.weatherWindSpeed !== null && (
                            <div>
                              <p className="text-gray-600">Vind</p>
                              <p className="font-medium text-charcoal">
                                {hunt.weatherWindSpeed} m/s
                                {hunt.weatherWindDirection !== null && (
                                  <span className="text-gray-500 ml-1">
                                    ({(() => {
                                      const directions = [
                                        'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                                        'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'
                                      ];
                                      const index = Math.round(hunt.weatherWindDirection / 22.5) % 16;
                                      return directions[index];
                                    })()})
                                  </span>
                                )}
                              </p>
                            </div>
                          )}
                          {hunt.weatherHumidity !== null && (
                            <div>
                              <p className="text-gray-600">Luftfuktighet</p>
                              <p className="font-medium text-charcoal">{hunt.weatherHumidity}%</p>
                            </div>
                          )}
                          {hunt.weatherPressure !== null && (
                            <div>
                              <p className="text-gray-600">Lufttryck</p>
                              <p className="font-medium text-charcoal">{hunt.weatherPressure} hPa</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                    {hunt.notes && (
                      <div className="mt-6">
                        <p className="text-sm text-gray-500 font-medium mb-2">Anteckningar</p>
                        <p className="text-charcoal">{hunt.notes}</p>
                      </div>
                    )}
                    
                    {/* Hunt Images */}
                    <div className="mt-6">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm text-gray-500 font-medium">Jaktbilder</h4>
                        {!isEditing && (
                          <Button
                            onClick={() => setShowImageUpload(!showImageUpload)}
                            variant="outline"
                            size="sm"
                            className="text-forest border-forest hover:bg-forest hover:text-white"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Lägg till bilder
                          </Button>
                        )}
                      </div>

                      {/* Image Upload Section */}
                      {showImageUpload && (
                        <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleMultipleImageChange}
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent mb-2"
                          />
                          {newImages.length > 0 && (
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-600">
                                {newImages.length} bild(er) valda
                              </span>
                              <div className="space-x-2">
                                <Button
                                  onClick={handleUploadImages}
                                  disabled={uploadImageMutation.isPending}
                                  size="sm"
                                  className="bg-forest hover:bg-orange-500"
                                >
                                  {uploadImageMutation.isPending ? "Laddar upp..." : "Ladda upp"}
                                </Button>
                                <Button
                                  onClick={() => {
                                    setNewImages([]);
                                    setShowImageUpload(false);
                                  }}
                                  variant="outline"
                                  size="sm"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Images Grid */}
                      {isImagesLoading ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {[...Array(3)].map((_, i) => (
                            <Skeleton key={i} className="aspect-square rounded-lg" />
                          ))}
                        </div>
                      ) : huntImages.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {huntImages.map((image) => (
                            <div key={image.id} className="relative group">
                              <img
                                src={image.imageUrl}
                                alt={image.caption || "Jaktbild"}
                                className="w-full aspect-square object-cover rounded-lg shadow-md"
                              />
                              
                              {/* Image Controls */}
                              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="flex space-x-1">
                                  <Button
                                    onClick={() => handleSetPrimaryImage(image.id)}
                                    disabled={setPrimaryImageMutation.isPending}
                                    size="sm"
                                    variant="outline"
                                    className={`bg-white/90 hover:bg-white ${
                                      image.isPrimary ? 'text-yellow-600' : 'text-gray-600'
                                    }`}
                                    title={image.isPrimary ? "Huvudbild" : "Sätt som huvudbild"}
                                  >
                                    {image.isPrimary ? <Star className="w-3 h-3 fill-current" /> : <StarOff className="w-3 h-3" />}
                                  </Button>
                                  <Button
                                    onClick={() => handleDeleteImage(image.id)}
                                    disabled={deleteImageMutation.isPending}
                                    size="sm"
                                    variant="outline"
                                    className="bg-white/90 hover:bg-red-50 text-red-600"
                                    title="Radera bild"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>

                              {/* Primary Badge */}
                              {image.isPrimary && (
                                <div className="absolute top-2 left-2">
                                  <span className="bg-yellow-500 text-white text-xs px-2 py-1 rounded-full shadow">
                                    Huvudbild
                                  </span>
                                </div>
                              )}

                              {/* Caption */}
                              {image.caption && (
                                <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs p-2 rounded-b-lg">
                                  {image.caption}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : hunt.huntImageUrl ? (
                        // Fallback to legacy single image
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          <div className="relative">
                            <img 
                              src={hunt.huntImageUrl} 
                              alt="Jaktbild" 
                              className="w-full aspect-square object-cover rounded-lg shadow-md"
                            />
                            <div className="absolute top-2 left-2">
                              <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full shadow">
                                Legacy
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p>Inga bilder uppladdade än</p>
                        </div>
                      )}
                    </div>
                    
                    {/* Comments Section */}
                    {!isEditing && (
                      <div className="mt-8">
                        <HuntInteractions huntId={hunt.id} />
                      </div>
                    )}

                    {/* Edit and Delete buttons at bottom */}
                    {!isEditing && (
                      <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end space-x-2">
                        <Button 
                          onClick={handleEdit}
                          variant="outline"
                          size="sm"
                          className="text-forest border-forest hover:bg-forest hover:text-white"
                        >
                          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Redigera
                        </Button>
                        <Button 
                          onClick={handleDelete}
                          disabled={deleteHuntMutation.isPending}
                          variant="outline"
                          size="sm"
                          className="text-red-600 border-red-600 hover:bg-red-600 hover:text-white"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          {deleteHuntMutation.isPending ? "Raderar..." : "Radera"}
                        </Button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Datum */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Datum</label>
                        <input
                          type="date"
                          value={editData.huntDate || hunt.huntDate}
                          onChange={(e) => setEditData({...editData, huntDate: e.target.value})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                        />
                      </div>

                      {/* Art */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Art</label>
                        <select
                          value={editData.species || hunt.species}
                          onChange={(e) => setEditData({...editData, species: e.target.value})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                        >
                          {SPECIES_OPTIONS.map(option => (
                            <option key={option} value={option}>
                              {option.charAt(0).toUpperCase() + option.slice(1)}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Jaktmark */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Jaktmark</label>
                        <select
                          value={editData.propertyId?.toString() || hunt.propertyId?.toString() || ""}
                          onChange={(e) => setEditData({...editData, propertyId: e.target.value ? parseInt(e.target.value) : null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                        >
                          <option value="">Ingen jaktmark</option>
                          {properties.map(property => (
                            <option key={property.id} value={property.id}>
                              {property.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Plats */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Plats</label>
                        <input
                          type="text"
                          value={editData.location || hunt.location}
                          onChange={(e) => setEditData({...editData, location: e.target.value})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="Ange plats"
                        />
                      </div>

                      {/* Pass */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Pass</label>
                        <input
                          type="text"
                          value={editData.pass || hunt.pass || ''}
                          onChange={(e) => setEditData({...editData, pass: e.target.value || null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="t.ex. Tallpasset, Stenen"
                        />
                      </div>

                      {/* Skottavstånd */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Avstånd (meter)</label>
                        <input
                          type="number"
                          value={editData.shootingDistance ?? hunt.shootingDistance ?? ''}
                          onChange={(e) => setEditData({...editData, shootingDistance: e.target.value ? parseInt(e.target.value) : null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="Avstånd i meter"
                        />
                      </div>

                      {/* Antal skott */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Antal skott</label>
                        <input
                          type="number"
                          value={editData.shotsFired ?? hunt.shotsFired ?? ''}
                          onChange={(e) => setEditData({...editData, shotsFired: e.target.value ? parseInt(e.target.value) : null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="Antal skott"
                        />
                      </div>

                      {/* Antal träff i vital del */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Antal träff i vital del</label>
                        <input
                          type="number"
                          min="0"
                          max="10"
                          value={editData.hitLocation ?? hunt.hitLocation ?? ''}
                          onChange={(e) => setEditData({...editData, hitLocation: e.target.value ? parseInt(e.target.value) : null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="Antal träffar"
                        />
                      </div>

                      {/* Vapen */}
                      <div>
                        <label className="text-sm text-gray-500 font-medium block mb-1">Vapen</label>
                        <input
                          type="text"
                          value={editData.weapon || hunt.weapon || ''}
                          onChange={(e) => setEditData({...editData, weapon: e.target.value || null})}
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                          placeholder="Vapen som användes"
                        />
                      </div>
                    </div>

                    {/* Anteckningar */}
                    <div>
                      <label className="text-sm text-gray-500 font-medium block mb-1">Anteckningar</label>
                      <textarea
                        rows={3}
                        value={editData.notes || hunt.notes || ''}
                        onChange={(e) => setEditData({...editData, notes: e.target.value || null})}
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                        placeholder="Lägg till anteckningar..."
                      />
                    </div>

                    {/* Interactive Location Editing */}
                    <div className="space-y-4">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h4 className="text-sm font-medium text-blue-800 mb-2">Redigera platser interaktivt</h4>
                        <p className="text-sm text-blue-700 mb-3">
                          Dra markerarna på kartan för att justera Skottplats (röd) och Viltplats (grön). 
                          Du kan också ange exakta koordinater nedan.
                        </p>
                        
                        {/* Coordinate inputs as backup */}
                        <details className="text-sm">
                          <summary className="cursor-pointer text-blue-600 hover:text-blue-800 font-medium">
                            Ange exakta koordinater
                          </summary>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Viltplats (latitude)</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={editData.latitude ?? hunt.latitude ?? ''}
                                onChange={(e) => setEditData({...editData, latitude: e.target.value ? parseFloat(e.target.value) : null})}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                                placeholder="59.273567"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Viltplats (longitude)</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={editData.longitude ?? hunt.longitude ?? ''}
                                onChange={(e) => setEditData({...editData, longitude: e.target.value ? parseFloat(e.target.value) : null})}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                                placeholder="18.395437"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Skottplats (latitude)</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={editData.shotLatitude ?? hunt.shotLatitude ?? ''}
                                onChange={(e) => setEditData({...editData, shotLatitude: e.target.value ? parseFloat(e.target.value) : null})}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                                placeholder="59.273000"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-gray-500 block mb-1">Skottplats (longitude)</label>
                              <input
                                type="number"
                                step="0.000001"
                                value={editData.shotLongitude ?? hunt.shotLongitude ?? ''}
                                onChange={(e) => setEditData({...editData, shotLongitude: e.target.value ? parseFloat(e.target.value) : null})}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                                placeholder="18.395000"
                              />
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>

                    {/* Bilduppladdning */}
                    <div>
                      <label className="text-sm text-gray-500 font-medium block mb-1">Ny bild (valfritt)</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent"
                      />
                      {hunt.huntImageUrl && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500 mb-1">Nuvarande bild:</p>
                          <img 
                            src={hunt.huntImageUrl} 
                            alt="Nuvarande jaktbild" 
                            className="w-24 h-24 object-cover rounded-md"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Map Location */}
            {hunt.latitude && hunt.longitude ? (
              <LeafletHuntDetailMap
                huntLatitude={isEditing ? (editData.latitude ?? hunt.latitude) : hunt.latitude}
                huntLongitude={isEditing ? (editData.longitude ?? hunt.longitude) : hunt.longitude}
                shotLatitude={isEditing ? (editData.shotLatitude ?? hunt.shotLatitude) || undefined : hunt.shotLatitude || undefined}
                shotLongitude={isEditing ? (editData.shotLongitude ?? hunt.shotLongitude) || undefined : hunt.shotLongitude || undefined}
                shootingDistance={hunt.shootingDistance || undefined}
                location={hunt.location}
                className="w-full"
                isEditing={isEditing}
                onLocationChange={(type, lat, lng) => {
                  if (type === 'hunt') {
                    setEditData({...editData, latitude: lat, longitude: lng});
                  } else if (type === 'shot') {
                    setEditData({...editData, shotLatitude: lat, shotLongitude: lng});
                  }
                }}
              />
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center">
                    <p className="text-gray-500">Ingen platsdata tillgänglig</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Jakt hittades inte</h3>
            <p className="text-gray-500">Jakten du letar efter finns inte eller så har du inte tillgång till den.</p>
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
