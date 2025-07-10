import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, MapPin, Users, Calendar, Settings, Eye, Clock, Upload, Trash2, MoreVertical } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

import PropertyMinimap from "@/components/property-minimap";
import { Link } from "wouter";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";

interface HuntingProperty {
  id: number;
  name: string;
  description?: string;
  centerLatitude: number;
  centerLongitude: number;
  boundaryCoordinates?: number[][];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
}



export default function PropertiesPage() {
  const [showGPXImportDialog, setShowGPXImportDialog] = useState(false);
  const [gpxFile, setGpxFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: properties = [], isLoading } = useQuery<HuntingProperty[]>({
    queryKey: ['/api/properties'],
  });

  const { data: propertyBackground } = useQuery({
    queryKey: ['/api/property-background'],
    queryFn: () => fetch('/api/property-background').then(res => res.json()),
  });



  const importGPXMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('gpxFile', file);
      
      return fetch('/api/import-gpx-property', {
        method: 'POST',
        body: formData,
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte importera GPX-fil');
        return res.json();
      });
    },
    onSuccess: (data) => {
      toast({
        title: "GPX importerad",
        description: `Jaktmark "${data.property.name}" skapad med ${data.areas?.length || 0} jaktområden från WeHunt.`,
      });
      setGpxFile(null);
      setShowGPXImportDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
    },
    onError: (error: any) => {
      toast({
        title: "GPX-import misslyckades",
        description: error?.message || "Kunde inte importera GPX-fil från WeHunt.",
        variant: "destructive",
      });
    },
  });

  const deletePropertyMutation = useMutation({
    mutationFn: async (propertyId: number) => {
      return apiRequest(`/api/properties/${propertyId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: (_, propertyId) => {
      const deletedProperty = properties.find(p => p.id === propertyId);
      toast({
        title: "Jaktmark borttagen",
        description: `"${deletedProperty?.name}" har tagits bort permanent.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
    },
    onError: (error: any) => {
      toast({
        title: "Kunde inte ta bort jaktmark",
        description: error?.message || "Ett fel uppstod när jaktmarken skulle tas bort.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteProperty = (property: HuntingProperty) => {
    if (window.confirm(`Är du säker på att du vill ta bort "${property.name}"? Detta går inte att ångra och all data kommer att försvinna permanent.`)) {
      if (window.confirm('Detta är din sista chans. Klicka OK för att ta bort jaktmarken permanent.')) {
        deletePropertyMutation.mutate(property.id);
      }
    }
  };



  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-3 sm:p-4 lg:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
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
    <div style={{ backgroundColor: '#d9d6c4', minHeight: '100vh' }}>
      <Navigation />
      <div 
        className="min-h-screen"
        style={{
          backgroundImage: propertyBackground?.imageUrl ? `url(${propertyBackground.imageUrl})` : 'none',
          backgroundSize: '100vw auto',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
          backgroundColor: 'transparent'
        }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 lg:py-8" style={{ backgroundColor: 'transparent' }}>
        
        {/* Header */}
        <div className="mb-6">
          <BackButton text="Tillbaka till Jaktminnen" forceHome={true} />
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-charcoal mb-2">Översikt av jaktmarker</h1>
              <p className="text-gray-600">Hantera din jaktmark, bjud in jägare och spåra jakter inom markgränser</p>
            </div>
            {properties.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto sm:items-start">
              <Link href="/create-property">
                <Button className="bg-orange-600 hover:bg-orange-700 w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Lägg till jaktmark</span>
                  <span className="sm:hidden">Lägg till</span>
                </Button>
              </Link>

            <Button
              onClick={() => setShowGPXImportDialog(true)}
              className="bg-white text-black border border-black hover:bg-gray-50 w-full sm:w-auto"
              variant="outline"
            >
              <Upload className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Importera GPX-fil</span>
              <span className="sm:hidden">Importera GPX</span>
            </Button>
              </div>
            )}
          </div>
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
            <Link href="/create-property">
              <Button className="bg-orange-600 hover:bg-orange-700">
                <Plus className="h-4 w-4 mr-2" />
                Skapa din första jaktmark
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
          {properties.map((property: HuntingProperty) => (
            <Card key={property.id} className="hover:shadow-lg transition-shadow">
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
                  <Link href={`/property/${property.id}`} className="block cursor-pointer">
                    <div className="h-32 bg-gray-100 rounded-lg mb-4 overflow-hidden hover:opacity-80 transition-opacity">
                      <PropertyMinimap
                        center={{
                          lat: property.centerLatitude,
                          lng: property.centerLongitude
                        }}
                        boundaryCoordinates={property.boundaryCoordinates || []}
                        className="w-full h-full"
                        propertyId={property.id}
                      />
                    </div>
                  </Link>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      <span>{property.memberCount} medlemmar</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      <span>{new Date(property.createdAt).toLocaleDateString('sv-SE')}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" className="w-full" variant="outline">
                          <MoreVertical className="h-4 w-4 mr-1" />
                          Åtgärder
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                          <Link href={`/property/${property.id}`} className="flex items-center w-full">
                            <Eye className="h-4 w-4 mr-2" />
                            Visa
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={(e) => {
                            e.preventDefault();
                            handleDeleteProperty(property);
                          }}
                          className="text-red-600 focus:text-red-600"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Ta bort
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
        </div>
      </div>

      {/* GPX Import Dialog */}
      <Dialog open={showGPXImportDialog} onOpenChange={setShowGPXImportDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Importera GPX-fil</DialogTitle>
            <DialogDescription>
              Välj en GPX-fil för att skapa en ny jaktmark med jaktområden automatiskt.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="gpx-file">GPX-fil</Label>
              <Input
                id="gpx-file"
                type="file"
                accept=".gpx"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setGpxFile(file);
                  }
                }}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (gpxFile) {
                    importGPXMutation.mutate(gpxFile);
                  }
                }}
                disabled={!gpxFile || importGPXMutation.isPending}
                className="flex-1"
              >
                {importGPXMutation.isPending ? 'Importerar...' : 'Importera'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowGPXImportDialog(false);
                  setGpxFile(null);
                }}
              >
                Avbryt
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}