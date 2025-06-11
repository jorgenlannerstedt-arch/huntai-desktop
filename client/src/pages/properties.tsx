import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Users, Calendar, Settings, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import PropertyBoundaryDrawer from "@/components/property-boundary-drawer";
import PropertyBoundaryEditor from "@/components/property-boundary-editor";
import PropertyHeatmap from "@/components/property-heatmap";
import Navigation from "@/components/navigation";

interface HuntingProperty {
  id: number;
  name: string;
  description?: string;
  centerLatitude: number;
  centerLongitude: number;
  boundaryCoordinates?: number[][];
  isActive: boolean;
  createdAt: string;
  memberCount: number;
}

const createPropertySchema = z.object({
  name: z.string().min(1, "Fastighetsnamn krävs").max(100, "Namn får vara max 100 tecken"),
  description: z.string().max(500, "Beskrivning får vara max 500 tecken").optional(),
  boundaryCoordinates: z.array(z.array(z.number())).min(3, "Minst 3 punkter krävs för att skapa en gräns"),
  centerLatitude: z.number(),
  centerLongitude: z.number(),
});

type CreatePropertyData = z.infer<typeof createPropertySchema>;

export default function PropertiesPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<HuntingProperty | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: properties = [], isLoading } = useQuery({
    queryKey: ['/api/properties'],
  });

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setIsCreateDialogOpen(false);
      toast({
        title: "Fastighet skapad",
        description: "Din jaktfastighet har skapats framgångsrikt",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Misslyckades att skapa fastighet",
        variant: "destructive",
      });
    },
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
    createPropertyMutation.mutate(data);
  };

  const handleBoundaryComplete = (coordinates: number[][], center: { lat: number; lng: number }) => {
    form.setValue("boundaryCoordinates", coordinates);
    form.setValue("centerLatitude", center.lat);
    form.setValue("centerLongitude", center.lng);
  };

  const handlePropertyClick = (property: HuntingProperty) => {
    setSelectedProperty(property);
    setIsDetailDialogOpen(true);
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="container mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Jaktmark</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2">
              Hantera din jaktmark, bjud in jägare och spåra jakter inom markgränser
            </p>
          </div>
        {properties.length > 0 && (
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700">
                <Plus className="h-4 w-4 mr-2" />
                Skapa en jaktmark till
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Skapa ny jaktmark</DialogTitle>
              <DialogDescription>
                Rita upp gränserna för din jaktmark och hantera jaktaktiviteter
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Marknamn</FormLabel>
                        <FormControl>
                          <Input placeholder="t.ex. Skogsbacken Jaktmark" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Beskrivning (valfritt)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Beskriv din jaktmark..."
                            className="resize-none"
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4">
                  <Label className="text-base font-medium">Rita markgränser</Label>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Klicka på kartan för att rita upp gränserna för din jaktmark. Minst 3 punkter krävs.
                  </p>
                  <PropertyBoundaryDrawer 
                    onBoundaryComplete={handleBoundaryComplete}
                    className="h-96 w-full rounded-lg border"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Avbryt
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createPropertyMutation.isPending || form.watch("boundaryCoordinates").length < 3}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    {createPropertyMutation.isPending ? "Skapar..." : "Skapa jaktmark"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
          </Dialog>
        )}
      </div>

      {properties.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Ingen jaktmark ännu
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Skapa din första jaktmark för att börja hantera jakter och bjuda in andra jägare
            </p>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-orange-600 hover:bg-orange-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Skapa din första jaktmark
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Skapa ny jaktmark</DialogTitle>
                  <DialogDescription>
                    Fyll i information om din jaktmark och rita upp gränserna på kartan
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Fastighetsnamn *</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="t.ex. Skogsgläntan"
                                {...field}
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
                            <FormLabel>Beskrivning (valfritt)</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Beskriv din jaktmark..."
                                className="min-h-[80px]"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4">
                      <Label className="text-base font-medium">Rita markgränser</Label>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Klicka på kartan för att rita upp gränserna för din jaktmark. Minst 3 punkter krävs.
                      </p>
                      <PropertyBoundaryDrawer 
                        onBoundaryComplete={handleBoundaryComplete}
                        className="h-96 w-full rounded-lg border"
                      />
                    </div>

                    <div className="flex justify-end gap-3">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsCreateDialogOpen(false)}
                      >
                        Avbryt
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createPropertyMutation.isPending || form.watch("boundaryCoordinates").length < 3}
                        className="bg-orange-600 hover:bg-orange-700"
                      >
                        {createPropertyMutation.isPending ? "Skapar..." : "Skapa jaktmark"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map((property: HuntingProperty) => (
            <Card 
              key={property.id} 
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handlePropertyClick(property)}
            >
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{property.name}</CardTitle>
                    <CardDescription className="mt-2">
                      {property.description || "Ingen beskrivning"}
                    </CardDescription>
                  </div>
                  <Badge variant={property.isActive ? "default" : "secondary"}>
                    {property.isActive ? "Aktiv" : "Inaktiv"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <Users className="h-4 w-4 mr-2" />
                    {property.memberCount} medlem{property.memberCount !== 1 ? "mar" : ""}
                  </div>
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <Calendar className="h-4 w-4 mr-2" />
                    Skapad {new Date(property.createdAt).toLocaleDateString('sv-SE')}
                  </div>
                  <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                    <MapPin className="h-4 w-4 mr-2" />
                    {property.centerLatitude.toFixed(4)}, {property.centerLongitude.toFixed(4)}
                  </div>
                </div>
                
                {/* Liten kartminiatyr */}
                <div className="mt-4 mb-4">
                  <PropertyHeatmap 
                    propertyId={property.id}
                    className="h-24 w-full rounded-lg border"
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Property Detail Dialog */}
      {selectedProperty && (
        <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedProperty.name}</DialogTitle>
              <DialogDescription>
                Detaljerad vy av jaktmarken med fullständig karta och hanteringsalternativ
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column - Property Info */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Information</h3>
                  <div className="space-y-2 text-sm">
                    <p><strong>Beskrivning:</strong> {selectedProperty.description || "Ingen beskrivning"}</p>
                    <p><strong>Status:</strong> {selectedProperty.isActive ? "Aktiv" : "Inaktiv"}</p>
                    <p><strong>Medlemmar:</strong> {selectedProperty.memberCount}</p>
                    <p><strong>Skapad:</strong> {new Date(selectedProperty.createdAt).toLocaleDateString('sv-SE')}</p>
                    <p><strong>Koordinater:</strong> {selectedProperty.centerLatitude.toFixed(4)}, {selectedProperty.centerLongitude.toFixed(4)}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-semibold">Hanteringsalternativ</h3>
                  <div className="flex flex-col gap-2">
                    {selectedProperty.boundaryCoordinates && selectedProperty.boundaryCoordinates.length > 0 && (
                      <PropertyBoundaryEditor
                        property={{
                          id: selectedProperty.id,
                          name: selectedProperty.name,
                          boundaryCoordinates: selectedProperty.boundaryCoordinates,
                          centerLatitude: selectedProperty.centerLatitude,
                          centerLongitude: selectedProperty.centerLongitude,
                        }}
                      />
                    )}
                    <Button variant="outline" className="justify-start">
                      <Settings className="h-4 w-4 mr-2" />
                      Redigera fastighet
                    </Button>
                    <Button variant="outline" className="justify-start">
                      <Users className="h-4 w-4 mr-2" />
                      Hantera medlemmar
                    </Button>
                  </div>
                </div>
              </div>

              {/* Right Column - Full Map */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Karta och jaktaktivitet</h3>
                  <PropertyHeatmap 
                    propertyId={selectedProperty.id}
                    className="h-96 w-full rounded-lg border"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button variant="outline" onClick={() => setIsDetailDialogOpen(false)}>
                Stäng
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      </div>
    </>
  );
}