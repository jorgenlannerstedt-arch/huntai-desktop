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
import StableMap from "@/components/stable-map";
import FullscreenMapEditor from "@/components/fullscreen-map-editor";
import { createInsertSchema } from "drizzle-zod";
import { huntingProperties } from "../../../shared/schema";
import { MapPin, Check, Search, Edit } from "lucide-react";
import { z } from "zod";

const createPropertySchema = createInsertSchema(huntingProperties);
type CreatePropertyData = z.infer<typeof createPropertySchema>;

export default function CreatePropertyPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showMapEditor, setShowMapEditor] = useState(false);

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
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-100 rounded-full mb-4">
              <MapPin className="h-8 w-8 text-orange-600" />
            </div>
            <h1 className="text-4xl font-bold text-charcoal mb-2">Skapa din första jaktmark</h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Välkommen! Här skapar du din första jaktmark. Rita upp gränserna på kartan och lägg till grundinformation för att komma igång.
            </p>
          </div>

          <Card className="bg-white/95 backdrop-blur-sm shadow-xl">
            <CardHeader>
              <CardTitle className="text-2xl text-charcoal flex items-center gap-2">
                <MapPin className="h-6 w-6 text-orange-600" />
                Jaktmarksinformation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column - Form Fields */}
                    <div className="space-y-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-lg font-medium text-charcoal">Marknamn *</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="t.ex. Skogsbacken Jaktmark" 
                                {...field} 
                                className="text-lg p-4"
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
                            <FormLabel className="text-lg font-medium text-charcoal">Beskrivning</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Beskriv din jaktmark, t.ex. typ av terräng, djur som förekommer, etc."
                                {...field}
                                className="min-h-[120px] text-lg p-4"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Instructions */}
                      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                        <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                          <Check className="h-5 w-5" />
                          Så här gör du:
                        </h3>
                        <ul className="space-y-2 text-green-700">
                          <li className="flex items-start gap-2">
                            <span className="font-bold">1.</span>
                            <span>Sök efter din plats med sökrutan</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="font-bold">2.</span>
                            <span>Klicka på kartan för att rita markgränser (minst 3 punkter)</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="font-bold">3.</span>
                            <span>Fyll i marknamn och beskrivning</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="font-bold">4.</span>
                            <span>Klicka "Skapa jaktmark" för att spara</span>
                          </li>
                        </ul>
                      </div>

                      {/* Status Display */}
                      <div className="space-y-3">
                        <div className={`flex items-center gap-2 p-3 rounded-lg ${
                          form.watch("boundaryCoordinates").length >= 3 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-gray-50 text-gray-600 border border-gray-200'
                        }`}>
                          <Check className={`h-5 w-5 ${
                            form.watch("boundaryCoordinates").length >= 3 ? 'text-green-600' : 'text-gray-400'
                          }`} />
                          <span className="font-medium">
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
                          <span className="font-medium">
                            Marknamn: {form.watch("name").length > 0 ? '✓' : 'Ej ifyllt'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right Column - Map */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-charcoal">Rita upp markgränser</h3>
                        <Button
                          type="button"
                          onClick={() => setShowMapEditor(true)}
                          className="bg-orange-600 hover:bg-orange-700 text-white"
                          size="sm"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Redigera kartan
                        </Button>
                      </div>
                      <div className="h-[600px] border rounded-lg overflow-hidden bg-white">
                        <StableMap
                          editMode={true}
                          onBoundaryComplete={handleBoundaryComplete}
                          initialCenter={[form.watch("centerLatitude"), form.watch("centerLongitude")]}
                          initialZoom={12}
                          enableFullscreen={true}
                          className="h-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-center pt-6">
                    <Button 
                      type="submit" 
                      disabled={createPropertyMutation.isPending || form.watch("boundaryCoordinates").length < 3 || !form.watch("name")}
                      className="bg-orange-600 hover:bg-orange-700 text-white px-12 py-4 text-lg font-semibold"
                      size="lg"
                    >
                      {createPropertyMutation.isPending ? "Skapar jaktmark..." : "Skapa din första jaktmark"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* Fullscreen Map Editor */}
        <FullscreenMapEditor
          isOpen={showMapEditor}
          onClose={() => setShowMapEditor(false)}
          property={{
            id: 0,
            name: form.watch("name") || "Ny jaktmark",
            boundaryCoordinates: form.watch("boundaryCoordinates") || [],
            centerLatitude: form.watch("centerLatitude") || 59.3293,
            centerLongitude: form.watch("centerLongitude") || 18.0686,
          }}
          existingAreas={[]}
          huntingStands={[]}
          onSave={(coordinates: number[][], center: { lat: number; lng: number }) => {
            handleBoundaryComplete(coordinates, center);
            setShowMapEditor(false);
            toast({
              title: "Markgränser uppdaterade",
              description: "Nya gränser har sparats framgångsrikt.",
            });
          }}
        />
      </div>
    </>
  );
}