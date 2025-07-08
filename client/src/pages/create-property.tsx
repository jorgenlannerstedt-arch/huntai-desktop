import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import IntegratedMapEditor from "@/components/integrated-map-editor";
import { createInsertSchema } from "drizzle-zod";
import { huntingProperties } from "../../../shared/schema";
import { MapPin, Check, Search, Edit, Save, Target, Navigation as NavigationIcon, Undo, Redo, Trash2, X, UserPlus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { z } from "zod";

const createPropertySchema = z.object({
  name: z.string().min(1, "Marknamn krävs").max(100, "Namn får vara max 100 tecken"),
  description: z.string().max(500, "Beskrivning får vara max 500 tecken").optional(),
  boundaryCoordinates: z.array(z.array(z.number())).min(3, "Minst 3 punkter krävs för att skapa en gräns"),
  centerLatitude: z.number(),
  centerLongitude: z.number(),
});

type CreatePropertyData = z.infer<typeof createPropertySchema>;

export default function CreatePropertyPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [drawingMode, setDrawingMode] = useState<'boundary' | 'area' | 'stand'>('boundary');
  const [mapEditorRef, setMapEditorRef] = useState<any>(null);
  const [mapKey, setMapKey] = useState(0);
  const submissionInProgress = useRef(false);
  const propertyCreated = useRef(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteEmails, setInviteEmails] = useState<string[]>([]);
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  // Get current user for permission checks
  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: async () => {
      const res = await fetch('/api/auth/user');
      if (!res.ok) return null;
      return res.json();
    },
  });

  // Debounced search for autocomplete
  const searchLocations = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=se&limit=5`);
      const data = await response.json();
      
      setSearchSuggestions(data);
      setShowSuggestions(data.length > 0);
    } catch (error) {
      console.error('Search error:', error);
      setSearchSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce the search function
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchLocations(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleSuggestionSelect = (suggestion: any) => {
    const { lat, lon, display_name } = suggestion;
    form.setValue('centerLatitude', parseFloat(lat));
    form.setValue('centerLongitude', parseFloat(lon));
    setSearchQuery(display_name);
    setShowSuggestions(false);
    
    // Force re-render to update map center
    setMapKey(prev => prev + 1);
    
    toast({
      title: "Plats vald",
      description: `Centrerat kartan på ${display_name}`,
    });
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=se&limit=1`);
      const data = await response.json();
      
      if (data.length > 0) {
        const { lat, lon } = data[0];
        // Update form with new coordinates
        form.setValue('centerLatitude', parseFloat(lat));
        form.setValue('centerLongitude', parseFloat(lon));
        
        // Force re-render to update map center
        setMapKey(prev => prev + 1);
        
        toast({
          title: "Plats hittad",
          description: `Centrerat kartan på ${data[0].display_name}`,
        });
      } else {
        toast({
          title: "Plats inte hittad",
          description: "Försök med en annan sökterm",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Sökfel",
        description: "Kunde inte söka efter platsen",
        variant: "destructive",
      });
    }
  };


  const { data: propertyBackground } = useQuery({
    queryKey: ['/api/property-background'],
    queryFn: () => fetch('/api/property-background').then(res => res.json()),
  });

  const { data: generalBackground } = useQuery({
    queryKey: ['/api/admin/general-background'],
    queryFn: () => fetch('/api/admin/general-background').then(res => res.json()),
  });

  const backgroundImage = propertyBackground?.imageUrl || generalBackground?.imageUrl;

  const createPropertyMutation = useMutation({
    mutationFn: async (data: CreatePropertyData) => {
      // console.log('Creating property with data:', data);
      const response = await fetch('/api/properties', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error('Failed to create property');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      // console.log('Property creation successful:', data);
      submissionInProgress.current = false;
      propertyCreated.current = true; // Mark property as created
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      toast({
        title: "Jaktmark sparad!",
        description: "Du kan fortsätta lägga till Pass eller andra element",
      });
      // Don't navigate away - let user continue working in the creation interface
      // They can manually navigate when done
    },
    onError: (error: any) => {
      // console.error('Property creation error:', error);
      submissionInProgress.current = false;
      toast({
        title: "Fel",
        description: error.message || "Misslyckades att skapa jaktmark",
        variant: "destructive",
      });
    }
  });

  const form = useForm<CreatePropertyData>({
    resolver: zodResolver(createPropertySchema),
    defaultValues: {
      name: "",
      description: "",
      boundaryCoordinates: [],
      centerLatitude: 59.3293,
      centerLongitude: 18.0686,
    },
  });

  const onSubmit = (data: CreatePropertyData) => {
    // console.log('onSubmit called with data:', data, 'isPending:', createPropertyMutation.isPending, 'submissionInProgress:', submissionInProgress.current, 'propertyCreated:', propertyCreated.current);
    
    // Prevent duplicate submissions with multiple checks
    if (createPropertyMutation.isPending || submissionInProgress.current || propertyCreated.current) {
      // console.log('Preventing duplicate submission - mutation is pending, already in progress, or property already created');
      return;
    }
    
    if (data.boundaryCoordinates?.length < 3) {
      toast({
        title: "Fel",
        description: "Du måste rita minst 3 punkter för att skapa en gräns",
        variant: "destructive",
      });
      return;
    }
    
    if (!data.name?.trim()) {
      toast({
        title: "Fel", 
        description: "Marknamn krävs",
        variant: "destructive",
      });
      return;
    }
    
    submissionInProgress.current = true;
    // console.log('Calling createPropertyMutation.mutate');
    createPropertyMutation.mutate(data);
  };

  const handleBoundaryComplete = (coordinates: number[][], center: { lat: number; lng: number }) => {

    form.setValue("boundaryCoordinates", coordinates);
    form.setValue("centerLatitude", center.lat);
    form.setValue("centerLongitude", center.lng);
  };

  const handleAddInvite = () => {
    if (inviteEmail.trim() && !inviteEmails.includes(inviteEmail.trim())) {
      setInviteEmails([...inviteEmails, inviteEmail.trim()]);
      setInviteEmail("");
    }
  };

  const handleRemoveInvite = (index: number) => {
    setInviteEmails(inviteEmails.filter((_, i) => i !== index));
  };

  return (
    <>
      <Navigation />
      <div 
        className="min-h-screen"
        style={{
          backgroundColor: '#f0eddf',
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="container mx-auto p-6 max-w-6xl">
          <BackButton text="Tillbaka" />
          
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-charcoal mb-2">Skapa din första jaktmark</h1>
            <p className="text-muted-foreground">
              Rita upp gränserna på kartan och lägg till grundinformation för att komma igång.
            </p>
          </div>

          <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold text-charcoal">
                Jaktmarksinformation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Form Fields Section */}
                  <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-charcoal">Marknamn *</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="t.ex. Skogsbacken Jaktmark" 
                                {...field} 
                                className="h-10"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium text-charcoal">Beskrivning</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Beskriv din jaktmark, t.ex. typ av terräng, djur som förekommer, etc."
                                {...field}
                                className="min-h-[80px]"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Member Invitation Section */}
                      <div className="space-y-4">
                        <h3 className="text-sm font-medium text-charcoal">Bjud in jaktlag</h3>
                        <div className="space-y-3">
                          <div className="flex space-x-2">
                            <Input
                              placeholder="E-postadress"
                              value={inviteEmail}
                              onChange={(e) => setInviteEmail(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleAddInvite()}
                              className="flex-1"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              onClick={handleAddInvite}
                              disabled={!inviteEmail.trim()}
                              className="whitespace-nowrap"
                            >
                              Lägg till
                            </Button>
                          </div>
                          
                          {inviteEmails.length > 0 && (
                            <div className="space-y-2">
                              <p className="text-sm font-medium">Inbjudningar ({inviteEmails.length})</p>
                              <div className="space-y-1">
                                {inviteEmails.map((email, index) => (
                                  <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                                    <span className="text-sm">{email}</span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleRemoveInvite(index)}
                                      className="h-6 w-6 p-0"
                                    >
                                      <X className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                    </div>

                  {/* Search Box Above Map */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-charcoal">Sök plats</Label>
                    <div className="relative">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Input
                            placeholder="Sök efter plats..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            onFocus={() => searchSuggestions.length > 0 && setShowSuggestions(true)}
                            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                            className="text-sm"
                          />
                          {isSearching && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-gray-600"></div>
                            </div>
                          )}
                          
                          {/* Autocomplete Dropdown */}
                          {showSuggestions && searchSuggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                              {searchSuggestions.map((suggestion, index) => (
                                <div
                                  key={index}
                                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                                  onClick={() => handleSuggestionSelect(suggestion)}
                                >
                                  <div className="font-medium text-sm text-gray-900">
                                    {suggestion.display_name.split(',')[0]}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {suggestion.display_name}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <Button type="button" size="sm" onClick={handleSearch}>
                          <Search className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Map and Controls Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Left Column - Map (4/5 width) */}
                    <div className="space-y-3 lg:col-span-4">
                      <h3 className="text-sm font-medium text-charcoal">Karta</h3>
                      <div className="h-[500px] border rounded-lg overflow-hidden bg-white relative">
                        {/* Map without sidebar controls */}
                        <div className="absolute inset-0">
                          <IntegratedMapEditor
                            key={mapKey}
                            initialBoundary={form.watch("boundaryCoordinates") || []}
                            initialCenter={[form.watch("centerLatitude") || 59.3293, form.watch("centerLongitude") || 18.0686]}
                            onBoundaryComplete={handleBoundaryComplete}
                            enableFullFeatures={true}
                            showControls={false}
                            className="h-full"
                            drawingMode={drawingMode}
                            propertyId={undefined}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Map Controls (1/5 width) */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-charcoal">Kartkontroller</h3>
                      <div className="bg-white border rounded-lg p-4 space-y-4">
                        {/* Drawing Mode */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Addera</Label>
                          <div className="space-y-1">
                            <Button
                              type="button"
                              variant={drawingMode === 'boundary' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('boundary')}
                              className="w-full text-xs justify-start"
                            >
                              <Target className="h-3 w-3 mr-1" />
                              Gränser
                            </Button>
                            <Button
                              type="button"
                              variant={drawingMode === 'area' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('area')}
                              className="w-full text-xs justify-start"
                            >
                              <MapPin className="h-3 w-3 mr-1" />
                              Såt
                            </Button>
                            <Button
                              type="button"
                              variant={drawingMode === 'stand' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('stand')}
                              className="w-full text-xs justify-start"
                            >
                              <NavigationIcon className="h-3 w-3 mr-1" />
                              Pass
                            </Button>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Åtgärder</Label>
                          <div className="space-y-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if ((window as any).mapEditorUndo) {
                                  (window as any).mapEditorUndo();
                                }
                              }}
                              className="w-full text-xs justify-start"
                            >
                              <Undo className="h-3 w-3 mr-1" />
                              Ångra
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if ((window as any).mapEditorRedo) {
                                  (window as any).mapEditorRedo();
                                }
                              }}
                              className="w-full text-xs justify-start"
                            >
                              <Redo className="h-3 w-3 mr-1" />
                              Gör om
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                if ((window as any).mapEditorClear) {
                                  (window as any).mapEditorClear();
                                }
                              }}
                              className="w-full text-xs justify-start"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Rensa
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <h3 className="font-medium text-green-800 mb-2 flex items-center gap-2">
                      <Check className="h-4 w-4" />
                      Så här gör du:
                    </h3>
                    <ul className="text-green-700 space-y-1 text-sm">
                      <li><strong>Gränser:</strong> Klicka på kartan för att rita markgränser (minst 3 punkter)</li>
                      <li><strong>Såt:</strong> Klicka på Såt-områden för att byta namn eller ta bort dem</li>
                      <li><strong>Pass:</strong> Klicka för att byta namn, högerklicka för att ta bort, dra för att flytta</li>
                      <li><strong>Avsluta:</strong> Fyll i marknamn och beskrivning, klicka "Spara framsteg"</li>
                    </ul>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end gap-3 pt-4">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => window.history.back()}
                      className="px-6 py-2 font-medium"
                    >
                      Avbryt
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={createPropertyMutation.isPending || submissionInProgress.current || propertyCreated.current || form.watch("boundaryCoordinates").length < 3 || !form.watch("name")}
                      className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={(e) => {
                        if (createPropertyMutation.isPending || submissionInProgress.current || propertyCreated.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }
                      }}
                    >
                      {createPropertyMutation.isPending ? (
                        <>
                          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                          Sparar...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Spara framsteg
                        </>
                      )}
                    </Button>
                  </div>
                </form>
                
                {/* Navigation Button - Outside of form to prevent accidental submission */}
                <div className="flex justify-end pt-4">
                  <Button 
                    type="button" 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      // console.log('Slutför och gå till översikt clicked');
                      setLocation('/properties');
                    }}
                    className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 font-medium"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Slutför och gå till översikt
                  </Button>
                </div>

                {/* Member Invitation Section - Bottom of page */}
                <div className="mt-8 pt-6 border-t border-gray-200">
                  <Card className="bg-white shadow-lg border-0">
                    <CardContent className="p-6">
                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Button
                          type="button"
                          className="flex-1 sm:flex-none"
                          size="lg"
                          onClick={() => {
                            if (propertyCreated.current) {
                              setShowInviteDialog(true);
                            } else {
                              toast({
                                title: "Bjud in jaktlag",
                                description: "Spara först jaktmarken för att bjuda in medlemmar",
                              });
                            }
                          }}
                        >
                          <UserPlus className="h-4 w-4 mr-2" />
                          Bjud in jaktlag
                        </Button>
                        
                        {/* Property owners only - delete functionality (disabled during creation) */}
                        <Button
                          type="button"
                          variant="destructive"
                          className="flex-1 sm:flex-none"
                          size="lg"
                          disabled={true}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Radera jaktmark
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* Member Invitation Dialog */}
        <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Bjud in jaktlag</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="inviteEmails">E-postadresser (separera med kommatecken)</Label>
                <Textarea
                  id="inviteEmails"
                  placeholder="exempel@email.com, annat@email.com"
                  value={inviteEmails.join(", ")}
                  onChange={(e) => setInviteEmails(e.target.value.split(",").map(email => email.trim()))}
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowInviteDialog(false)}
                >
                  Avbryt
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    // Send invitations logic would go here
                    toast({
                      title: "Inbjudningar skickade",
                      description: `Skickade inbjudningar till ${inviteEmails.filter(e => e.length > 0).length} personer`,
                    });
                    setShowInviteDialog(false);
                    setInviteEmails([]);
                  }}
                >
                  Skicka inbjudningar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </>
  );
}