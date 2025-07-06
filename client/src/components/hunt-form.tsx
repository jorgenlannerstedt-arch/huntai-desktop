import { useState, useRef, ChangeEvent, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useHuntingMode } from "@/contexts/HuntingModeContext";
import { insertHuntSchema, SPECIES_CATEGORIES, SPECIES_OPTIONS, DOG_ROLES, AMMUNITION_TYPES, ANIMAL_TYPES } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import LeafletLocationPicker from "@/components/leaflet-location-picker";

import BackButton from "@/components/back-button";



import { Camera, X } from "lucide-react";
import { z } from "zod";

const formSchema = insertHuntSchema.extend({
  huntDate: z.string().min(1, "Hunt date is required"),
  huntTime: z.string().optional(),
  species: z.string().min(1, "Art är obligatorisk - välj vilken art du fällde"),
  animalAge: z.number().min(0, "Ålder måste vara 0 eller högre").optional(),
  animalWeight: z.number().min(0, "Vikt måste vara 0 eller högre").optional(),
  hitLocation: z.string().optional(),
  birdCount: z.number().min(1, "Antal måste vara minst 1").optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function HuntForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { shotSessions, clearAllSessions } = useHuntingMode();
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [shotLocation, setShotLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedShotSession, setSelectedShotSession] = useState<string | null>(null);
  const [mapKey, setMapKey] = useState(0); // Force map re-render when positions change


  // Debug: Log shot sessions
  console.log('HuntForm shotSessions:', shotSessions);

  // Track if form has been started (user has entered any data)
  const [formStarted, setFormStarted] = useState(false);
  const [hasValidSpecies, setHasValidSpecies] = useState(false);

  // Handle shot session selection for location import
  const handleShotSessionSelect = (sessionId: string) => {
    const session = shotSessions.find(s => s.id === sessionId);
    if (session) {
      setSelectedShotSession(sessionId);
      
      // Set game location from session if available
      if (session.gamePosition) {
        setSelectedLocation({
          lat: session.gamePosition.latitude,
          lng: session.gamePosition.longitude,
          address: `Viltplats från Skott ${session.sessionNumber}`
        });
        form.setValue("latitude", session.gamePosition.latitude);
        form.setValue("longitude", session.gamePosition.longitude);
      }
      
      // Set shot location from session if available
      if (session.shotPosition) {
        setShotLocation({
          lat: session.shotPosition.latitude,
          lng: session.shotPosition.longitude
        });
        form.setValue("shotLatitude", session.shotPosition.latitude);
        form.setValue("shotLongitude", session.shotPosition.longitude);
      }
      
      // Force map re-render to show new positions
      setMapKey(prev => prev + 1);
      
      toast({
        title: "Markering hämtad",
        description: `GPS-positioner från Skott ${session.sessionNumber} har importerats`,
      });
    }
  };

  const [huntImages, setHuntImages] = useState<File[]>([]);
  const [huntImagePreviews, setHuntImagePreviews] = useState<string[]>([]);
  const [animalTypeClassification, setAnimalTypeClassification] = useState<{ animalType: string; confidence: number; explanation: string } | null>(null);
  const [isClassifying, setIsClassifying] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch user's hunting properties
  const { data: properties = [] } = useQuery<Array<{ id: number; name: string }>>({
    queryKey: ["/api/properties"],
  });

  // Query hunting stands for the selected property
  const { data: huntingStands = [] } = useQuery({
    queryKey: [`/api/properties/${selectedPropertyId}/stands`],
    enabled: !!selectedPropertyId,
  });

  // Get general background
  const { data: backgroundData, isLoading: isBackgroundLoading } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/general-background'],
    staleTime: 0, // Always refetch to avoid cache issues
    refetchOnMount: true,
  });

  // Use ONLY the custom background if available, no fallback to avoid conflicts
  const backgroundImage = backgroundData?.imageUrl;

  // Function to get relevant animal types based on selected species
  const getAnimalTypesForSpecies = (species: string): string[] => {
    const lowerSpecies = species.toLowerCase();
    
    if (lowerSpecies === "vildsvin") {
      return ["galt", "sugga", "hylta", "kultingar"];
    } else if (["älg"].includes(lowerSpecies)) {
      return ["tjur", "ko", "kalv"];
    } else if (["rådjur", "kronhjort", "dovhjort"].includes(lowerSpecies)) {
      return ["bock", "hondjur", "kalv"];
    } else if (lowerSpecies === "ren") {
      return ["hane", "hona", "kalv"];
    } else if (SPECIES_CATEGORIES.ROVDJUR.includes(species as any)) {
      return ["hane", "hona", "ungdjur"];
    } else if (SPECIES_CATEGORIES.FÅGEL.includes(species as any)) {
      return ["hane", "hona"];
    } else if (SPECIES_CATEGORIES.SMÅVILT.includes(species as any)) {
      return ["hane", "hona", "ungdjur"];
    }
    
    // Fallback för okända arter
    return ANIMAL_TYPES.filter(type => type !== "övrig");
  };
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      species: "",
      animalType: "",
      huntDate: new Date().toISOString().split('T')[0], // Today's date in YYYY-MM-DD format
      huntTime: "",
      location: "",
      pass: "",
      latitude: undefined,
      longitude: undefined,
      propertyId: undefined,
      shootingDistance: undefined,
      shotsFired: 1,
      hitLocation: undefined,
      weapon: "",
      animalAge: undefined,
      animalWeight: undefined,
      birdCount: undefined,
      notes: "",
      dogOwner: "",
    },
  });

  // Watch for species changes to trigger automatic classification
  const selectedSpecies = form.watch("species");
  const isBird = selectedSpecies && SPECIES_CATEGORIES.FÅGEL.includes(selectedSpecies as any);
  
  // Watch for form changes to detect if user started filling it
  const watchedValues = form.watch();
  
  useEffect(() => {
    const hasAnyValue = Object.values(watchedValues).some(value => 
      value !== "" && value !== undefined && value !== null
    );
    setFormStarted(hasAnyValue);
    setHasValidSpecies(!!watchedValues.species && watchedValues.species.trim().length > 0);
  }, [watchedValues]);

  // Show subtle reminder when form is started but species is not filled
  useEffect(() => {
    if (formStarted && !hasValidSpecies) {
      // Show subtle toast reminder instead of blocking popup
      const timeoutId = setTimeout(() => {
        toast({
          title: "Påminnelse",
          description: "Glöm inte att välja art för ditt jaktminne",
          variant: "default",
        });
      }, 10000); // Show after 10 seconds of inactivity

      return () => clearTimeout(timeoutId);
    }
  }, [formStarted, hasValidSpecies, toast]);
  
  // Auto-classify animal type when species changes
  useEffect(() => {
    if (selectedSpecies && SPECIES_CATEGORIES.KLÖVVILT.includes(selectedSpecies as any)) {
      setIsClassifying(true);
      classifyAnimal(selectedSpecies);
    } else {
      setAnimalTypeClassification(null);
      form.setValue("animalType", "");
    }
  }, [selectedSpecies, form]);
  
  const classifyAnimal = async (species: string) => {
    try {
      const response = await fetch(`/api/classify-animal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ species }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      setAnimalTypeClassification(data);
      form.setValue("animalType", data.animalType);
      
      if (data.confidence < 0.7) {
        toast({
          title: "Automatisk klassificering",
          description: `AI föreslår "${data.animalType}" med ${Math.round(data.confidence * 100)}% säkerhet. Kontrollera och ändra vid behov.`,
          variant: "default",
        });
      }
    } catch (error) {
      console.error("Error classifying animal:", error);
      toast({
        title: "Klassificering misslyckades",
        description: "Kunde inte klassificera djurtyp automatiskt. Välj manuellt.",
        variant: "destructive",
      });
    } finally {
      setIsClassifying(false);
    }
  };



  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Validate file sizes
    const oversizedFiles = files.filter(file => file.size > 5 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast({
        title: "Fel",
        description: "En eller flera bilder är för stora. Max 5MB per bild tillåtet.",
        variant: "destructive",
      });
      return;
    }

    // Add new files to existing ones
    const newImages = [...huntImages, ...files];
    setHuntImages(newImages);

    // Create preview URLs for all new files
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setHuntImagePreviews(prev => [...prev, result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    const newImages = huntImages.filter((_, i) => i !== index);
    const newPreviews = huntImagePreviews.filter((_, i) => i !== index);
    setHuntImages(newImages);
    setHuntImagePreviews(newPreviews);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAllImages = () => {
    setHuntImages([]);
    setHuntImagePreviews([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleLocationSelect = (huntLat: number, huntLng: number, address?: string, shotLat?: number, shotLng?: number) => {
    console.log('Form received location data:', { huntLat, huntLng, address, shotLat, shotLng });
    
    // Use hunt location coordinates for main location (where animal was found)
    if (shotLat !== undefined && shotLng !== undefined) {
      console.log('Using hunt location as main coordinates:', { huntLat, huntLng });
      setSelectedLocation({ lat: huntLat, lng: huntLng, address });
      form.setValue('latitude', huntLat);
      form.setValue('longitude', huntLng);
      
      setShotLocation({ lat: shotLat, lng: shotLng });
      
      // Note: huntLatitude and huntLongitude will be added later
      // form.setValue('huntLatitude', huntLat);
      // form.setValue('huntLongitude', huntLng);
      
      // Save shot location coordinates 
      form.setValue('shotLatitude', shotLat);
      form.setValue('shotLongitude', shotLng);
      
      // Calculate distance and set shooting distance
      const distance = calculateDistance(huntLat, huntLng, shotLat, shotLng);
      form.setValue('shootingDistance', Math.round(distance));
      console.log('Calculated shooting distance:', Math.round(distance), 'meters');
    } else {
      // Fallback to hunt location if no shot location
      setSelectedLocation({ lat: huntLat, lng: huntLng, address });
      form.setValue('latitude', huntLat);
      form.setValue('longitude', huntLng);
    }
    
    if (address) {
      console.log('Setting location field to:', address);
      form.setValue('location', address);
    } else {
      console.log('No address provided');
    }
    

  };

  // Function to calculate distance between two points in meters
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const createHuntMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Convert string values to proper types for backend
      const huntData = {
        ...data,
        huntDate: data.huntDate, // Keep huntDate as expected by backend
        huntImageUrl: null, // We'll handle images separately
        // Convert numeric fields from strings to numbers
        shootingDistance: data.shootingDistance ? Number(data.shootingDistance) : undefined,
        shotsFired: data.shotsFired ? Number(data.shotsFired) : undefined,
        animalAge: data.animalAge ? Number(data.animalAge) : undefined,
        animalWeight: data.animalWeight ? Number(data.animalWeight) : undefined,
        hitLocation: data.hitLocation ? Number(data.hitLocation) : undefined,
        dogAge: data.dogAge ? Number(data.dogAge) : undefined,
        weatherWindDirection: data.weatherWindDirection ? Number(data.weatherWindDirection) : undefined,
        weatherHumidity: data.weatherHumidity ? Number(data.weatherHumidity) : undefined,
        latitude: data.latitude ? Number(data.latitude) : undefined,
        longitude: data.longitude ? Number(data.longitude) : undefined,
        shotLatitude: data.shotLatitude ? Number(data.shotLatitude) : undefined,
        shotLongitude: data.shotLongitude ? Number(data.shotLongitude) : undefined,
        weatherTemp: data.weatherTemp ? Number(data.weatherTemp) : undefined,
        weatherWindSpeed: data.weatherWindSpeed ? Number(data.weatherWindSpeed) : undefined,
        weatherPressure: data.weatherPressure ? Number(data.weatherPressure) : undefined,
      };
      
      // First create the hunt
      const response = await apiRequest("/api/hunts", "POST", huntData);
      const hunt = await response.json();
      
      // Then upload images if any
      if (huntImages.length > 0) {
        for (const file of huntImages) {
          const formData = new FormData();
          formData.append('image', file);
          
          const imageResponse = await fetch(`/api/hunts/${hunt.id}/images`, {
            method: 'POST',
            body: formData,
          });
          
          if (!imageResponse.ok) {
            console.warn('Failed to upload image:', file.name);
          }
        }
      }
      
      return hunt;
    },
    onSuccess: () => {
      toast({
        title: "Framgång",
        description: "Jaktregistrering tillagd framgångsrikt!",
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/hunts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trophy-summary"] });
      
      // Reset form
      form.reset();
      setSelectedLocation(null);

      setHuntImages([]);
      setHuntImagePreviews([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Redirect to jaktminnen wall
      window.location.href = "/";
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Misslyckades att lägga till jaktregistrering. Försök igen.",
        variant: "destructive",
      });
      console.error("Error creating hunt:", error);
    },
  });

  const onSubmit = (data: FormData) => {
    createHuntMutation.mutate(data);
  };

  const getSpeciesDisplayName = (species: string): string => {
    return species.charAt(0).toUpperCase() + species.slice(1);
  };



  const getDogRoleDisplayName = (role: string): string => {
    return role.charAt(0).toUpperCase() + role.slice(1);
  };



  return (
    <Card className="w-full">
          <CardContent className="p-4 sm:p-6 lg:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {/* Left Column - All Form Fields */}
              <div className="space-y-4 sm:space-y-6">
            {/* Shot Session Import */}
            {shotSessions.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-orange-800">Hämta markering</h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearAllSessions}
                    className="text-orange-600 hover:text-orange-700 text-sm"
                  >
                    Rensa alla skott
                  </Button>
                </div>
                <div className="space-y-3">
                  <p className="text-sm text-orange-700">
                    Välj ett skott för att automatiskt fylla i GPS-positioner:
                  </p>
                  <Select onValueChange={handleShotSessionSelect} value={selectedShotSession || ""}>
                    <SelectTrigger className="bg-white border-orange-300 focus:ring-orange-500">
                      <SelectValue placeholder="Välj skott att hämta positioner från" />
                    </SelectTrigger>
                    <SelectContent className="z-[9999]">
                      {shotSessions.map((session) => (
                        <SelectItem key={session.id} value={session.id}>
                          <div className="flex items-center gap-2">
                            <span>Skott {session.sessionNumber}</span>
                            <span className="text-gray-500 text-xs">
                              {session.timestamp.toLocaleTimeString('sv-SE', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            <div className="flex gap-1">
                              {session.shotPosition && (
                                <span className="bg-red-100 text-red-700 text-xs px-1 rounded">S</span>
                              )}
                              {session.gamePosition && (
                                <span className="bg-green-100 text-green-700 text-xs px-1 rounded">V</span>
                              )}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Species, Age and Weight row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {/* Species Selection */}
              <FormField
                control={form.control}
                name="species"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Art <span className="text-red-500">*</span></FormLabel>
                    <Select onValueChange={(value) => {
                      field.onChange(value);
                      // Clear animal type when species changes
                      form.setValue('animalType', '');
                      setAnimalTypeClassification(null);
                      // Auto-classify for klövvilt
                      if (SPECIES_CATEGORIES.KLÖVVILT.includes(value as any)) {
                        classifyAnimal(value);
                      }
                    }} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="focus:ring-forest">
                          <SelectValue placeholder="Välj art" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="z-[9999]">
                        {/* Klövvilt section */}
                        <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50">
                          Klövvilt
                        </div>
                        {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                          <SelectItem key={species} value={species}>
                            {getSpeciesDisplayName(species)}
                          </SelectItem>
                        ))}
                        
                        {/* Småvilt section */}
                        <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                          Småvilt
                        </div>
                        {SPECIES_CATEGORIES.SMÅVILT.map((species) => (
                          <SelectItem key={species} value={species}>
                            {getSpeciesDisplayName(species)}
                          </SelectItem>
                        ))}
                        
                        {/* Rovdjur section */}
                        <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                          Rovdjur
                        </div>
                        {SPECIES_CATEGORIES.ROVDJUR.map((species) => (
                          <SelectItem key={species} value={species}>
                            {getSpeciesDisplayName(species)}
                          </SelectItem>
                        ))}
                        
                        {/* Fågel section */}
                        <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                          Fågel
                        </div>
                        {SPECIES_CATEGORIES.FÅGEL.map((species) => (
                          <SelectItem key={species} value={species}>
                            {getSpeciesDisplayName(species)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Animal Type for Klövvilt */}
              {selectedSpecies && SPECIES_CATEGORIES.KLÖVVILT.includes(selectedSpecies as any) && (
                <FormField
                  control={form.control}
                  name="animalType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">
                        Djurtyp
                        {isClassifying && <span className="ml-2 text-sm text-gray-500">(Klassificerar...)</span>}
                        {animalTypeClassification && animalTypeClassification.confidence < 0.7 && (
                          <span className="ml-2 text-sm text-amber-600">
                            (AI-förslag: {Math.round(animalTypeClassification.confidence * 100)}% säkerhet)
                          </span>
                        )}
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""} disabled={isClassifying}>
                        <FormControl>
                          <SelectTrigger className="focus:ring-forest">
                            <SelectValue placeholder="Välj djurtyp" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {getAnimalTypesForSpecies(selectedSpecies || "").map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {animalTypeClassification && (
                        <p className="text-xs text-gray-600 mt-1">
                          {animalTypeClassification.explanation}
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Age and Weight fields positioned below Art field */}
              {!isBird && (
                <div className="grid grid-cols-2 gap-4">
                  {/* Animal Age */}
                  <FormField
                    control={form.control}
                    name="animalAge"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Uppskattad ålder (år)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0"
                            placeholder="t.ex. 3" 
                            className="focus:ring-forest h-11 text-base"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  {/* Animal Weight with AI Button */}
                  <FormField
                    control={form.control}
                    name="animalWeight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Vikt (kg)</FormLabel>
                        <FormControl>
                          <div className="flex gap-2">
                            <Input 
                              type="number" 
                              min="0"
                              step="0.1"
                              placeholder="t.ex. 75.5" 
                              className="focus:ring-forest h-11 text-base flex-1"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-11 px-3 text-sm font-medium bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700"
                              onClick={async () => {
                                if (!selectedSpecies) {
                                  toast({
                                    title: "Välj art först",
                                    description: "Du måste välja en art innan viktskattning kan göras.",
                                    variant: "destructive",
                                  });
                                  return;
                                }

                                const animalType = form.getValues("animalType");
                                const age = form.getValues("animalAge");

                                try {
                                  const response = await fetch(`/api/estimate-weight`, {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      species: selectedSpecies,
                                      animalType,
                                      age,
                                    }),
                                  });

                                  if (response.ok) {
                                    const result = await response.json();
                                    if (result.estimatedWeight) {
                                      form.setValue("animalWeight", result.estimatedWeight);
                                      toast({
                                        title: "Vikt skattad",
                                        description: `Uppskattat vikt: ${result.estimatedWeight} kg (baserat på art${animalType ? `, typ: ${animalType}` : ''}${age ? `, ålder: ${age} år` : ''})`,
                                      });
                                    }
                                  }
                                } catch (error) {
                                  console.error('Error estimating weight:', error);
                                  toast({
                                    title: "Fel vid viktskattning",
                                    description: "Kunde inte skatta vikt automatiskt. Fyll i manuellt.",
                                    variant: "destructive",
                                  });
                                }
                              }}
                            >
                              AI
                            </Button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
              
              {/* Show Bird Count for birds */}
              {isBird && (
                <FormField
                  control={form.control}
                  name="birdCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Antal</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1"
                          placeholder="t.ex. 2" 
                          className="focus:ring-forest"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Hunting Property Selection */}
                  <FormField
                    control={form.control}
                    name="propertyId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Lägg till i Jaktmark (Valfritt)</FormLabel>
                        <Select onValueChange={(value) => {
                          const propertyId = value === "none" ? undefined : parseInt(value);
                          field.onChange(propertyId);
                          setSelectedPropertyId(propertyId || null);
                          // Reset hunting stand input when property changes
                          form.setValue("pass", "");
                          // Force map re-render to prevent Leaflet errors
                          setMapKey(prev => prev + 1);
                        }} value={field.value?.toString() || "none"}>
                          <FormControl>
                            <SelectTrigger className="focus:ring-forest">
                              <SelectValue placeholder="Välj jaktmark eller lämna tom" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Ingen jaktmark</SelectItem>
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

                  {/* Hunting Stand Input - shown when property is selected */}
                  {selectedPropertyId && (
                    <FormField
                      control={form.control}
                      name="pass"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-charcoal font-medium">Pass (Valfritt)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Ange pass/ståndplats" 
                              className="focus:ring-forest"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </>
              )}
            </div>

            {/* Date and Time row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {/* Date */}
              <FormField
                control={form.control}
                name="huntDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Jaktdatum</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        className="focus:ring-forest"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Time */}
              <FormField
                control={form.control}
                name="huntTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Klockslag</FormLabel>
                    <FormControl>
                      <Input 
                        type="time" 
                        className="focus:ring-forest"
                        {...field}
                        placeholder="HH:MM"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>


            
            {/* Location Picker with Leaflet/OpenStreetMap */}
            <div className="space-y-4">
              <LeafletLocationPicker 
                key={mapKey}
                onLocationSelect={handleLocationSelect}
                initialPosition={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : undefined}
                initialShotPosition={shotLocation ? { lat: shotLocation.lat, lng: shotLocation.lng } : undefined}
              />
              
              {/* Location and Pass Input */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Plats</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Ange eller redigera platsnamn" 
                          className="focus:ring-forest"
                          {...field}
                        />
                      </FormControl>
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
                      <FormControl>
                        <Input 
                          placeholder="t.ex. Tallpasset, Stenen" 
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


            
            {/* Shooting Distance - Full width on mobile */}
            <div className="w-full">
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
                        max={1000}
                        step={5}
                        value={[field.value || 50]}
                        onValueChange={(value) => field.onChange(value[0])}
                        className="w-full"
                      />
                    </FormControl>
                    <div className="flex justify-between text-sm text-gray-500 mt-1">
                      <span>5m</span>
                      <span>1000m</span>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Ammunition Type, Shots Fired, Hit Location, and Weapon Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Ammunition Type */}
              <FormField
                control={form.control}
                name="ammunitionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Ammunitionstyp</FormLabel>
                    <FormControl>
                      <RadioGroup
                        value={field.value || ""}
                        onValueChange={field.onChange}
                        className="flex flex-row space-x-4"
                      >
                        {AMMUNITION_TYPES.map((type) => (
                          <div key={type} className="flex items-center space-x-2">
                            <RadioGroupItem value={type} id={type} />
                            <label 
                              htmlFor={type}
                              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize cursor-pointer"
                            >
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </label>
                          </div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Shots Fired */}
              <FormField
                control={form.control}
                name="shotsFired"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Antal skott</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1"
                        placeholder="1" 
                        className="focus:ring-forest"
                        value={field.value || ""}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Hit Location */}
              <FormField
                control={form.control}
                name="hitLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Antal träff i vital del</FormLabel>
                    <FormControl>
                      <Input 
                        type="number"
                        min="0"
                        max="10"
                        placeholder="Antal träffar" 
                        className="focus:ring-forest"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Weapon Used */}
              <FormField
                control={form.control}
                name="weapon"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Vapen som användes</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="t.ex. Remington 700 .30-06" 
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
            

            
            {/* Dog Information Section */}
            <div className="space-y-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
              <h3 className="text-lg font-semibold text-charcoal flex items-center">
                🐕 Hundinformation (Valfritt)
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Dog Name */}
                <FormField
                  control={form.control}
                  name="dogName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Hundens namn</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="T.ex. Bella, Max, Astrid..." 
                          className="focus:ring-forest"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Dog Owner */}
                <FormField
                  control={form.control}
                  name="dogOwner"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Ägare</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="T.ex. Anna Svensson, Jaktlaget Norr..." 
                          className="focus:ring-forest"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Dog Breed */}
                <FormField
                  control={form.control}
                  name="dogBreed"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Ras</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="T.ex. Tysk korthår, Labrador..." 
                          className="focus:ring-forest"
                          {...field}
                          value={field.value || ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />



                {/* Dog Role */}
                <FormField
                  control={form.control}
                  name="dogRole"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-charcoal font-medium">Roll under jakten</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger className="focus:ring-forest">
                            <SelectValue placeholder="Välj hundens roll" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="z-[9999]">
                          {DOG_ROLES.map((role) => (
                            <SelectItem key={role} value={role}>
                              {getDogRoleDisplayName(role)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>



            {/* Hunt Images Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Bilder av fällt vilt (valfritt)
              </label>
              
              <div className="flex flex-col space-y-4">
                {huntImagePreviews.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {huntImagePreviews.map((preview, index) => (
                        <div key={index} className="relative group">
                          <img 
                            src={preview} 
                            alt={`Jaktbild ${index + 1}`} 
                            className="w-full aspect-square object-cover rounded-lg border-2 border-gray-200"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.preventDefault();
                              removeImage(index);
                            }}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                          <div className="absolute bottom-1 left-1 right-1 bg-black/60 text-white text-xs p-1 rounded text-center">
                            Bild {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">
                        {huntImages.length} {huntImages.length === 1 ? 'bild vald' : 'bilder valda'}
                      </span>
                      <div className="space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Lägg till fler
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={removeAllImages}
                        >
                          Ta bort alla
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-forest transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 font-medium mb-2">
                      Klicka för att ladda upp bilder
                    </p>
                    <p className="text-sm text-gray-500">
                      Du kan välja flera bilder samtidigt. Stöder JPG, PNG upp till 5MB per bild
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
            
            {/* Submit Button */}
            <div className="flex justify-end">
              <Button 
                type="submit" 
                className="bg-forest hover:bg-orange-500 text-white font-medium px-8 py-3"
                disabled={createHuntMutation.isPending}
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

              {/* Right Column - Location Picker */}
              <div className="space-y-4">
                <LeafletLocationPicker 
                  key={mapKey}
                  onLocationSelect={handleLocationSelect}
                  initialPosition={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : undefined}
                  initialShotPosition={shotLocation ? { lat: shotLocation.lat, lng: shotLocation.lng } : undefined}
                />
                
                {/* Location and Pass Input */}
                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-charcoal font-medium">Plats</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Ange eller redigera platsnamn" 
                            className="focus:ring-forest"
                            {...field}
                          />
                        </FormControl>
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
                        <FormControl>
                          <Input 
                            placeholder="T.ex. Björkpass, Granstenen" 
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
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
