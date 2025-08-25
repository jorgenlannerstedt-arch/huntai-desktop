import React, { useState, useRef, ChangeEvent, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { X, Camera, ChevronDown, ChevronUp, Share2, Users, Globe, Copy, Check } from 'lucide-react';
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from '@shared/schema';
import SimpleLeafletMap from './simple-leaflet-map';
import { useHuntingMode } from '@/contexts/HuntingModeContext';
import { useAuth } from '@/hooks/useAuth';

const formSchema = z.object({
  species: z.string().min(1, 'Art är obligatoriskt'),
  huntDate: z.string().optional(),
  huntTime: z.string().optional(),
  location: z.string().optional(),
  pass: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  shootingDistance: z.number().min(1).max(1000).optional(),
  shotsFired: z.number().min(0).max(50).optional(),
  hitLocation: z.number().min(0).max(50).optional(),
  weapon: z.string().optional(),
  ammunition: z.string().optional(),
  animalType: z.string().optional(),
  animalAge: z.number().optional(),
  animalWeight: z.number().optional(),
  notes: z.string().optional(),
  propertyId: z.number().optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function HuntForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { shotSessions, clearAllSessions } = useHuntingMode();
  const [shotLocation, setShotLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [selectedShotSession, setSelectedShotSession] = useState<string | null>(null);
  const [mapKey, setMapKey] = useState(0);
  const [huntImages, setHuntImages] = useState<File[]>([]);
  
  // Debug logging for image state
  useEffect(() => {
    console.log('🖼️ IMAGES DEBUG: huntImages state:', huntImages.length, 'files');
    huntImages.forEach((file, index) => {
      console.log(`🖼️ IMAGES DEBUG: File ${index}:`, file.name, file.size, 'bytes');
    });
  }, [huntImages]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [weightEstimation, setWeightEstimation] = useState<string>("");
  const [showDetails, setShowDetails] = useState(false);
  const [positionsConfirmed, setPositionsConfirmed] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  // Close share menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setShowShareMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch user's hunting properties
  const { data: properties = [] } = useQuery<Array<{ id: number; name: string }>>({
    queryKey: ["/api/properties"],
    enabled: isAuthenticated,
  });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      huntDate: new Date().toISOString().split('T')[0],
      huntTime: new Date().toTimeString().slice(0, 5),
      species: "",
      location: "",
      pass: "",
      latitude: undefined,
      longitude: undefined,
      shootingDistance: 50,
      shotsFired: 1,
      hitLocation: undefined,
      weapon: "",
      ammunition: "",
      animalType: "",
      animalAge: undefined,
      animalWeight: undefined,
      notes: "",
    },
  });

  // Fetch property details when property is selected
  const selectedPropertyId = form.watch('propertyId');
  console.log('🏞️ HUNT-FORM: Watching propertyId:', selectedPropertyId);
  const { data: selectedPropertyDetails } = useQuery({
    queryKey: ['/api/properties', selectedPropertyId],
    queryFn: () => fetch(`/api/properties/${selectedPropertyId}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!selectedPropertyId,
  });

  // Fetch hunting stands for the selected property
  const { data: huntingStands = [] } = useQuery({
    queryKey: ['/api/properties', selectedPropertyId, 'stands'],
    queryFn: () => fetch(`/api/properties/${selectedPropertyId}/stands`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunting stands');
      return res.json();
    }),
    enabled: !!selectedPropertyId,
  });

  // Get animal types for selected species
  const getAnimalTypesForSpecies = (species: string): string[] => {
    const lowerSpecies = species.toLowerCase();
    
    if (lowerSpecies === "älg") {
      return ["tjur", "ko", "kalv"];
    } else if (["rådjur", "kronhjort", "dovhjort"].includes(lowerSpecies)) {
      return ["bock", "hondjur", "kalv", "ungdjur"];
    } else if (lowerSpecies === "vildsvin") {
      return ["galt", "sugga", "hylta", "kultingar"];
    } else if (lowerSpecies === "ren") {
      return ["hane", "hona", "kalv"];
    }
    
    return []; // No specific types for other species
  };

  // Clear animal type when species changes
  useEffect(() => {
    const currentSpecies = form.watch('species');
    if (currentSpecies && currentSpecies !== '') {
      const animalTypes = getAnimalTypesForSpecies(currentSpecies);
      if (animalTypes.length === 0) {
        // Clear animal type for species without specific types
        form.setValue('animalType', '');
      }
    } else {
      form.setValue('animalType', '');
    }
  }, [form.watch('species')]);

  // Weight estimation function
  const estimateWeight = useCallback(async (species: string, animalType?: string, animalAge?: number) => {
    // Only estimate for non-bird species
    if (!species || ['dalripa', 'fasan', 'fjällripa', 'grågås', 'gräsand', 'kanadagås', 'knipa', 'kricka', 'kråka', 'morkulla', 'nötskrika', 'orre', 'rapphöna', 'ringduva', 'sädgås', 'tjäder'].some(bird => species.toLowerCase().includes(bird.toLowerCase()))) {
      setWeightEstimation("");
      return;
    }

    try {
      console.log('Estimating weight for:', { species, animalType, animalAge });
      const response = await apiRequest('/api/estimate-weight', 'POST', { 
        species, 
        animalType: animalType || undefined, 
        animalAge: animalAge || undefined 
      });
      
      const data = response; // apiRequest already returns parsed JSON
      console.log('Weight estimation response:', data);
      if (data && (data as any).estimatedWeight) {
        setWeightEstimation(`AI estimering ${(data as any).estimatedWeight} kg`);
      } else {
        setWeightEstimation("");
      }
    } catch (error) {
      console.error('Weight estimation failed:', error);
      setWeightEstimation("");
    }
  }, []);

  // Watch form fields for weight estimation
  const watchedValues = form.watch(['species', 'animalType', 'animalAge']);
  
  // Auto-estimate weight when species, animal type, or age changes
  // TEMPORARILY DISABLED to reduce console spam during debugging
  // useEffect(() => {
  //   const [species, animalType, animalAge] = watchedValues;
  //   
  //   // Reduce console spam - only log when values actually change meaningfully
  //   if (species && species !== '') {
  //     estimateWeight(species, animalType, animalAge);
  //   } else {
  //     setWeightEstimation("");
  //   }
  // }, [watchedValues, estimateWeight]);

  // Navigate map to selected property
  useEffect(() => {
    if (selectedPropertyDetails && selectedPropertyDetails.centerLatitude && selectedPropertyDetails.centerLongitude) {
      console.log('🏞️ HUNT-FORM: Navigating map to property:', selectedPropertyDetails.name);
      console.log('🏞️ HUNT-FORM: Property coordinates:', { 
        lat: selectedPropertyDetails.centerLatitude, 
        lng: selectedPropertyDetails.centerLongitude 
      });
      setShotLocation({
        lat: selectedPropertyDetails.centerLatitude,
        lng: selectedPropertyDetails.centerLongitude,
      });
      setMapKey(prev => prev + 1); // Force map re-render to update center
    }
  }, [selectedPropertyDetails]);

  const handleLocationSelect = (shotLat: number, shotLng: number, address?: string) => {
    setShotLocation({ lat: shotLat, lng: shotLng, address });
    form.setValue('latitude', shotLat);
    form.setValue('longitude', shotLng);
    
    if (address) {
      form.setValue('location', address);
    }
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Get hunting stands sorted by distance from shot location
  const getSortedHuntingStands = () => {
    if (!huntingStands.length || !shotLocation) {
      return huntingStands;
    }

    return [...huntingStands].sort((a, b) => {
      const distanceA = calculateDistance(
        shotLocation.lat, 
        shotLocation.lng, 
        a.latitude, 
        a.longitude
      );
      const distanceB = calculateDistance(
        shotLocation.lat, 
        shotLocation.lng, 
        b.latitude, 
        b.longitude
      );
      return distanceA - distanceB;
    });
  };



  const handleImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setHuntImages(prev => [...prev, ...files]);
  };

  const removeImage = (index: number) => {
    setHuntImages(prev => prev.filter((_, i) => i !== index));
  };

  const createHuntMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // console.log('🚀 MUTATION: Starting hunt creation with data:', data); // Cleaned up debug logging
      // Handle coordinate objects properly
      let latitude = undefined;
      let longitude = undefined;
      
      if (data.latitude) {
        if (typeof data.latitude === 'object' && data.latitude && 'lat' in data.latitude) {
          latitude = (data.latitude as any).lat;
        } else if (typeof data.latitude === 'number') {
          latitude = data.latitude;
        }
      }
      
      if (data.longitude) {
        if (typeof data.longitude === 'object' && data.longitude && 'lng' in data.longitude) {
          longitude = (data.longitude as any).lng;
        } else if (typeof data.longitude === 'number') {
          longitude = data.longitude;
        }
      }

      const huntData = {
        ...data,
        huntDate: data.huntDate,
        huntImageUrl: null,
        shootingDistance: data.shootingDistance ? Number(data.shootingDistance) : undefined,
        shotsFired: data.shotsFired ? Number(data.shotsFired) : undefined,
        hitLocation: data.hitLocation ? Number(data.hitLocation) : undefined,
        latitude,
        longitude,
      };
      
      const hunt = await apiRequest("/api/hunts", "POST", huntData);
      
      console.log('🖼️ UPLOAD CHECK: huntImages.length:', huntImages.length);
      console.log('🖼️ UPLOAD CHECK: hunt:', hunt);
      console.log('🖼️ UPLOAD CHECK: hunt.id:', hunt ? (hunt as any).id : 'NO HUNT');
      
      if (huntImages.length > 0 && hunt && (hunt as any).id) {
        console.log('🖼️ UPLOAD START: Starting image upload for hunt ID:', (hunt as any).id);
        let failedUploads = 0;
        for (const file of huntImages) {
          try {
            console.log('🖼️ UPLOAD: Uploading file:', file.name, file.size, 'bytes');
            const formData = new FormData();
            formData.append('image', file);
            
            console.log('🖼️ UPLOAD: Making API call to /api/hunts/' + (hunt as any).id + '/images');
            const imageResponse = await apiRequest(`/api/hunts/${(hunt as any).id}/images`, 'POST', formData);
            console.log('🖼️ UPLOAD: Response received:', imageResponse);
            
            if (!imageResponse) {
              failedUploads++;
              console.warn('🖼️ UPLOAD FAILED: No response for image:', file.name);
            } else {
              console.log('🖼️ UPLOAD SUCCESS: Image uploaded:', file.name);
            }
          } catch (error) {
            failedUploads++;
            console.error('🖼️ UPLOAD ERROR: Failed to upload image:', file.name, error);
          }
        }
        
        if (failedUploads > 0) {
          throw new Error(`${failedUploads} av ${huntImages.length} bilder misslyckades att laddas upp`);
        }
      } else {
        console.log('🖼️ UPLOAD SKIP: Skipping image upload. Images:', huntImages.length, 'Hunt:', !!hunt, 'Hunt ID:', hunt ? (hunt as any).id : 'none');
      }
      
      return hunt;
    },
    onSuccess: (hunt) => {
      // Invalidate all hunt-related queries
      queryClient.invalidateQueries({ queryKey: ['/api/hunts'] });
      
      // If the hunt was assigned to a property, invalidate property-specific queries
      if ((hunt as any).propertyId) {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', (hunt as any).propertyId, 'hunts'] });
        queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      }
      
      const imageCount = huntImages.length;
      toast({
        title: "Jaktminne tillagt",
        description: imageCount > 0 
          ? `Ditt jaktminne med ${imageCount} bild${imageCount > 1 ? 'er' : ''} har sparats framgångsrikt.`
          : "Ditt jaktminne har sparats framgångsrikt.",
      });
      form.reset();
      setHuntImages([]);
      setShotLocation(null);
    },
    onError: (error) => {
      console.error('Hunt creation failed:', error);
      toast({
        title: "Fel",
        description: "Kunde inte spara jaktminnet. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    createHuntMutation.mutate(data);
  };

  return (
    <Card className="w-full">
      <CardContent className="p-4 sm:p-6 lg:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column - Form Fields */}
              <div className="space-y-4">
                {/* Date and Time */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="huntDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Datum</FormLabel>
                        <FormControl>
                          <Input 
                            type="date"
                            className="focus:ring-forest"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="huntTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Tid</FormLabel>
                        <FormControl>
                          <Input 
                            type="time"
                            className="focus:ring-forest"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Art and Jaktmark */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="species"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Art <span className="text-red-500">*</span></FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="focus:ring-forest">
                              <SelectValue placeholder="Välj art" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="z-[9999]">
                            {Object.entries(SPECIES_CATEGORIES).map(([categoryName, speciesList]) => (
                              <div key={categoryName}>
                                <div className="px-2 py-1.5 text-sm font-bold text-gray-900 bg-gray-50">
                                  {categoryName.charAt(0).toUpperCase() + categoryName.slice(1).toLowerCase()}
                                </div>
                                {speciesList.map((species) => (
                                  <SelectItem key={species} value={species}>
                                    {species.charAt(0).toUpperCase() + species.slice(1)}
                                  </SelectItem>
                                ))}
                              </div>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Jaktmark</FormLabel>
                        <Select onValueChange={(value) => {
                          console.log('🏞️ HUNT-FORM: Property selected:', value);
                          field.onChange(value ? Number(value) : undefined);
                        }} value={field.value?.toString() || ""}>
                          <FormControl>
                            <SelectTrigger className="focus:ring-forest">
                              <SelectValue placeholder="Välj jaktmark (valfritt)" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {properties.map((property) => (
                              <SelectItem key={property.id} value={property.id.toString()}>
                                {property.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Animal Type - Only show for relevant species */}
                {getAnimalTypesForSpecies(form.watch('species') || '').length > 0 && (
                  <FormField
                    control={form.control}
                    name="animalType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Djurtyp</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger className="focus:ring-forest">
                              <SelectValue placeholder="Välj djurtyp" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {getAnimalTypesForSpecies(form.watch('species') || '').map((type) => (
                              <SelectItem key={type} value={type}>
                                {type.charAt(0).toUpperCase() + type.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* Shooting Distance and Pass Input */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="shootingDistance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">
                          Skjutavstånd: {field.value || 50} meter
                        </FormLabel>
                        <FormControl>
                          <Slider
                            min={5}
                            max={500}
                            step={5}
                            value={[field.value || 50]}
                            onValueChange={(value) => field.onChange(value[0])}
                            className="w-full"
                          />
                        </FormControl>
                        <div className="flex justify-between text-sm text-gray-500 mt-1">
                          <span>5m</span>
                          <span>500m</span>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="pass"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Pass</FormLabel>
                        {selectedPropertyId && huntingStands.length > 0 && positionsConfirmed ? (
                          <Select onValueChange={field.onChange} value={field.value || ""}>
                            <FormControl>
                              <SelectTrigger className="focus:ring-forest">
                                <SelectValue placeholder="Välj jaktpass" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {getSortedHuntingStands().map((stand: any, index: number) => {
                                const distance = shotLocation 
                                  ? Math.round(calculateDistance(
                                      shotLocation.lat, 
                                      shotLocation.lng, 
                                      stand.latitude, 
                                      stand.longitude
                                    ))
                                  : null;
                                return (
                                  <SelectItem key={stand.id} value={stand.name}>
                                    {stand.name}
                                    {distance && ` (${distance}m)`}
                                    {index === 0 && distance && " - Närmast"}
                                  </SelectItem>
                                );
                              })}
                              <SelectItem value="custom">Annat pass...</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <FormControl>
                            <Input 
                              placeholder="T.ex. T1, Björkpasset" 
                              className="focus:ring-forest"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Shot Details */}
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="shotsFired"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">
                          Antal skott
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={50}
                            placeholder="1"
                            value={field.value || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === "" ? undefined : Number(value));
                            }}
                            className="focus:ring-forest"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hitLocation"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">
                          Antal träff i vital del
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={50}
                            placeholder="Ej registrerat"
                            value={field.value || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === "" ? undefined : Number(value));
                            }}
                            className="focus:ring-forest"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Collapsible Details Section */}
                <div className="space-y-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowDetails(!showDetails)}
                    className="flex items-center gap-2 text-charcoal hover:bg-gray-50 border-gray-300"
                  >
                    {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    Mer detaljer
                  </Button>

                  {showDetails && (
                    <div className="space-y-4 border-l-2 border-gray-200 pl-4">
                      {/* Age and Weight */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="animalAge"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-charcoal font-medium">Ålder (år)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number"
                                  placeholder="T.ex. 3" 
                                  className="focus:ring-forest"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="animalWeight"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-charcoal font-medium">Vikt (kg)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number"
                                  placeholder={weightEstimation || "T.ex. 180"} 
                                  className="focus:ring-forest"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Weapon and Ammunition */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="weapon"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-charcoal font-medium">Vapen</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="T.ex. Tikka T3x" 
                                  className="focus:ring-forest"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="ammunition"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-charcoal font-medium">Ammunition</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="T.ex. .308 Win" 
                                  className="focus:ring-forest"
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Hunt Images Upload */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Bilder av fällt vilt (valfritt)
                  </label>
                  
                  <div className="flex flex-col space-y-4">
                    {huntImages.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {huntImages.map((file, index) => (
                          <div key={index} className="relative">
                            <img
                              src={URL.createObjectURL(file)}
                              alt={`Hunt image ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-300 hover:border-forest rounded-lg p-8 cursor-pointer transition-colors bg-gray-50 hover:bg-gray-100"
                    >
                      {huntImages.length === 0 ? (
                        <div className="text-center">
                          <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-600 font-medium mb-2">
                            Klicka för att ladda upp bilder
                          </p>
                          <p className="text-sm text-gray-500">
                            Du kan välja flera bilder samtidigt. Stöder JPG, PNG upp till 5MB per bild
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-gray-600 text-sm">
                            Klicka för att ladda upp fler bilder
                          </p>
                        </div>
                      )}
                      
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Anteckningar (Valfritt)</FormLabel>
                      <FormControl>
                        <Textarea 
                          rows={4} 
                          placeholder="Ytterligare detaljer om jakten..." 
                          className="focus:ring-forest resize-none"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Submit, Share and Cancel Buttons */}
                <div className="flex justify-between w-full">
                  <div className="relative" ref={shareMenuRef}>
                    <Button 
                      type="button" 
                      variant="outline"
                      className="text-forest border-forest hover:bg-forest hover:text-white px-6 py-3"
                      onClick={() => setShowShareMenu(!showShareMenu)}
                    >
                      <Share2 className="w-4 h-4 mr-2" />
                      Dela med vänner
                    </Button>
                    
                    {/* Share Dropdown Menu */}
                    {showShareMenu && (
                      <div className="absolute left-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                        <div className="p-2 space-y-1">
                          <div className="px-3 py-2 text-sm font-semibold text-gray-900 border-b border-gray-100">
                            Dela jaktminnet
                          </div>
                          
                          <button 
                            type="button"
                            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            onClick={() => {
                              // Share with friends functionality
                              toast({
                                title: "Delar med vänner",
                                description: "Ditt jaktminne delas med dina vänner i HuntAi-gemenskapen.",
                              });
                              setShowShareMenu(false);
                            }}
                          >
                            <Users className="w-4 h-4 text-blue-500" />
                            <div>
                              <div className="font-medium">Dela med vänner</div>
                              <div className="text-xs text-gray-500">Synligt för dina HuntAi-vänner</div>
                            </div>
                          </button>
                          
                          <button 
                            type="button"
                            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            onClick={() => {
                              // Share with public community
                              toast({
                                title: "Delar offentligt",
                                description: "Ditt jaktminne delas med hela HuntAi-gemenskapen.",
                              });
                              setShowShareMenu(false);
                            }}
                          >
                            <Globe className="w-4 h-4 text-green-500" />
                            <div>
                              <div className="font-medium">Dela offentligt</div>
                              <div className="text-xs text-gray-500">Synligt för alla i HuntAi-gemenskapen</div>
                            </div>
                          </button>
                          
                          <button 
                            type="button"
                            className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-2"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(window.location.href);
                                setCopiedToClipboard(true);
                                toast({
                                  title: "Länk kopierad",
                                  description: "Länken till ditt jaktminne har kopierats till urklipp.",
                                });
                                setTimeout(() => setCopiedToClipboard(false), 2000);
                              } catch (err) {
                                toast({
                                  title: "Kunde inte kopiera länk",
                                  description: "Försök igen eller dela länken manuellt.",
                                  variant: "destructive",
                                });
                              }
                              setShowShareMenu(false);
                            }}
                          >
                            {copiedToClipboard ? (
                              <Check className="w-4 h-4 text-green-500" />
                            ) : (
                              <Copy className="w-4 h-4 text-gray-500" />
                            )}
                            <div>
                              <div className="font-medium">Kopiera länk</div>
                              <div className="text-xs text-gray-500">Dela via andra appar eller meddelanden</div>
                            </div>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-3">
                  <Button 
                    type="button" 
                    variant="outline"
                    className="text-gray-600 hover:text-gray-800 border-gray-300 hover:bg-gray-50 px-8 py-3"
                    onClick={() => {
                      window.location.href = '/';
                    }}
                  >
                    Avbryt
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-forest hover:bg-orange-500 text-white font-medium px-8 py-3"
                    disabled={createHuntMutation.isPending}
                    onClick={(e) => {
                      console.log('🔴 BUTTON CLICKED: Submit button was clicked');
                      console.log('🔴 BUTTON: Form validation state:', form.formState);
                      console.log('🔴 BUTTON: Form errors:', form.formState.errors);
                      console.log('🔴 BUTTON: Form values:', form.getValues());
      console.log('🖼️ IMAGES DEBUG: About to submit with', huntImages.length, 'images');
                      // Don't prevent default - let form handle submission
                    }}
                  >
                    {createHuntMutation.isPending ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Lägger till...
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Lägg till Jaktminne
                      </>
                    )}
                  </Button>
                  </div>
                </div>
              </div>

              {/* Right Column - Map */}
              <div>
                <SimpleLeafletMap 
                  key={mapKey}
                  onLocationSelect={handleLocationSelect}
                  initialPosition={shotLocation ? { lat: shotLocation.lat, lng: shotLocation.lng } : undefined}
                />

              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}