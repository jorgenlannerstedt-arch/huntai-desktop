import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Edit3 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import PropertyBoundaryDrawer from "./property-boundary-drawer";
import { useToast } from "@/hooks/use-toast";

interface PropertyBoundaryEditorProps {
  property: {
    id: number;
    name: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
  };
}

export default function PropertyBoundaryEditor({ property }: PropertyBoundaryEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [coordinates, setCoordinates] = useState<number[][]>(property.boundaryCoordinates || []);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const updatePropertyMutation = useMutation({
    mutationFn: async (data: { coordinates: number[][], center: { lat: number; lng: number } }) => {
      const response = await fetch(`/api/properties/${property.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          boundaryCoordinates: data.coordinates,
          centerLatitude: data.center.lat,
          centerLongitude: data.center.lng,
        }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to update property");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      queryClient.invalidateQueries({ queryKey: [`/api/properties/${property.id}`] });
      toast({
        title: "Markgränser uppdaterade",
        description: "Dina ändringar har sparats framgångsrikt.",
      });
      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Fel vid uppdatering",
        description: error.message || "Kunde inte uppdatera markgränserna.",
        variant: "destructive",
      });
    },
  });

  const handleBoundaryUpdate = (newCoordinates: number[][], center: { lat: number; lng: number }) => {
    console.log('PropertyBoundaryEditor - handleBoundaryUpdate called with:', { newCoordinates, center });
    setCoordinates(newCoordinates);
    // Auto-save changes when boundary is updated
    updatePropertyMutation.mutate({ coordinates: newCoordinates, center });
  };

  // Log property data when component renders
  console.log('🏠 PropertyBoundaryEditor - Rendering with property:', {
    id: property.id,
    name: property.name,
    boundaryCoordinates: property.boundaryCoordinates,
    centerLatitude: property.centerLatitude,
    centerLongitude: property.centerLongitude,
    coordinatesLength: property.boundaryCoordinates?.length || 0,
    coordinatesType: typeof property.boundaryCoordinates,
    isArray: Array.isArray(property.boundaryCoordinates),
    firstCoord: property.boundaryCoordinates?.[0]
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center gap-2">
          <Edit3 className="h-4 w-4" />
          Redigera gränser
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>Redigera markgränser - {property.name}</DialogTitle>
        </DialogHeader>
        <div className="h-[70vh] w-full">
          <PropertyBoundaryDrawer
            initialBoundary={property.boundaryCoordinates || []}
            initialCenter={property.centerLatitude && property.centerLongitude ? [property.centerLatitude, property.centerLongitude] : undefined}
            onBoundaryComplete={handleBoundaryUpdate}
            editMode={true}
            className="h-full w-full"
          />
        </div>
        <div className="p-6 pt-0 flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Ändringar sparas automatiskt när du modifierar gränserna.
          </p>
          <Button onClick={() => setIsOpen(false)}>
            Stäng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}