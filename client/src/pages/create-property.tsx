import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import IntegratedMapEditor from "@/components/integrated-map-editor";
import { createInsertSchema } from "drizzle-zod";
import { huntingProperties } from "../../../shared/schema";
import { MapPin, Check, Search, Edit, Save, Target, Navigation as NavigationIcon, Undo, Redo, Trash2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { z } from "zod";

const createPropertySchema = createInsertSchema(huntingProperties);
type CreatePropertyData = z.infer<typeof createPropertySchema>;

export default function CreatePropertyPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [drawingMode, setDrawingMode] = useState<'boundary' | 'area' | 'stand'>('boundary');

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
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      toast({
        title: "Jaktmark skapad!",
        description: "Din första jaktmark har skapats framgångsrikt",
      });
      // Navigate to the newly created property
      setLocation(`/property/${data.id}`);
    },
    onError: (error: any) => {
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
    console.log('Form submitted with data:', data);
    console.log('Boundary coordinates count:', data.boundaryCoordinates?.length);
    createPropertyMutation.mutate(data);
  };

  const handleBoundaryComplete = (coordinates: number[][], center: { lat: number; lng: number }) => {
    console.log('Boundary completed:', coordinates.length, 'points');
    form.setValue("boundaryCoordinates", coordinates);
    form.setValue("centerLatitude", center.lat);
    form.setValue("centerLongitude", center.lng);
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
          <BackButton text="Tillbaka till Jaktminnen" forceHome={true} />
          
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

                      {/* Instructions */}
                      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                        <h3 className="font-medium text-green-800 mb-2 flex items-center gap-2">
                          <Check className="h-4 w-4" />
                          Så här gör du:
                        </h3>
                        <ul className="text-green-700 space-y-1 text-sm">
                          <li>1. Sök efter din plats med sökrutan</li>
                          <li>2. Klicka på kartan för att rita markgränser (minst 3 punkter)</li>
                          <li>3. Fyll i marknamn och beskrivning</li>
                          <li>4. Klicka "Skapa jaktmark" för att spara</li>
                        </ul>
                      </div>

                      {/* Status Display */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className={`flex items-center gap-2 p-3 rounded-lg ${
                          form.watch("boundaryCoordinates").length >= 3 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-50 text-gray-600 border border-gray-200'
                        }`}>
                          <Check className={`h-5 w-5 ${
                            form.watch("boundaryCoordinates").length >= 3 ? 'text-green-600' : 'text-gray-400'
                          }`} />
                          <span className="font-medium text-sm">
                            Markgränser: {form.watch("boundaryCoordinates").length} punkter
                            {form.watch("boundaryCoordinates").length >= 3 ? ' ✓' : ' (minst 3 krävs)'}
                          </span>
                        </div>
                        
                        <div className={`flex items-center gap-2 p-3 rounded-lg ${
                          form.watch("name").length > 0 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-50 text-gray-600 border border-gray-200'
                        }`}>
                          <Check className={`h-5 w-5 ${
                            form.watch("name").length > 0 ? 'text-green-600' : 'text-gray-400'
                          }`} />
                          <span className="font-medium text-sm">
                            Marknamn: {form.watch("name").length > 0 ? '✓' : 'Ej ifyllt'}
                          </span>
                        </div>
                      </div>
                    </div>

                  {/* Map Controls and Map Section */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Map Controls (1/3 width) */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-charcoal">Kartkontroller</h3>
                      <div className="bg-white border rounded-lg p-4 space-y-4">
                        {/* Search Box */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Sök plats</Label>
                          <div className="flex gap-2">
                            <Input
                              placeholder="Sök efter plats..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                              className="text-sm"
                            />
                            <Button size="sm" onClick={handleSearch}>
                              <Search className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Drawing Mode */}
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Ritläge</Label>
                          <div className="space-y-1">
                            <Button
                              variant={drawingMode === 'boundary' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('boundary')}
                              className="w-full text-xs justify-start"
                            >
                              <Target className="h-3 w-3 mr-2" />
                              Gränser
                            </Button>
                            <Button
                              variant={drawingMode === 'area' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('area')}
                              className="w-full text-xs justify-start"
                            >
                              <MapPin className="h-3 w-3 mr-2" />
                              Såt
                            </Button>
                            <Button
                              variant={drawingMode === 'stand' ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setDrawingMode('stand')}
                              className="w-full text-xs justify-start"
                            >
                              <NavigationIcon className="h-3 w-3 mr-2" />
                              Pass
                            </Button>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {/* handleUndo */}}
                              className="text-xs"
                            >
                              <Undo className="h-3 w-3 mr-1" />
                              Ångra
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {/* handleRedo */}}
                              className="text-xs"
                            >
                              <Redo className="h-3 w-3 mr-1" />
                              Gör om
                            </Button>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {/* handleClear */}}
                            className="w-full text-xs"
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            Rensa gränser
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Map (2/3 width) */}
                    <div className="space-y-3 lg:col-span-2">
                      <h3 className="text-sm font-medium text-charcoal">Karta</h3>
                      <div className="h-[500px] border rounded-lg overflow-hidden bg-white relative">
                        {/* Map without sidebar controls */}
                        <div className="absolute inset-0">
                          <IntegratedMapEditor
                            initialBoundary={form.watch("boundaryCoordinates") || []}
                            initialCenter={[form.watch("centerLatitude") || 59.3293, form.watch("centerLongitude") || 18.0686]}
                            onBoundaryComplete={handleBoundaryComplete}
                            enableFullFeatures={true}
                            showControls={false}
                            className="h-full"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-center pt-4">
                    <Button 
                      type="submit" 
                      disabled={createPropertyMutation.isPending || form.watch("boundaryCoordinates").length < 3 || !form.watch("name")}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 font-medium"
                    >
                      {createPropertyMutation.isPending ? (
                        <>
                          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                          Skapar...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Skapa jaktmark
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>


      </div>
    </>
  );
}