import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, Upload, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, QueryClient } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { WildlifeImage } from "@shared/schema";

// WildlifeImage type is now imported from shared schema

const NORDIC_SPECIES = [
  "Vildsvin",
  "Rådjur", 
  "Älg",
  "Kronhjort",
  "Dovhjort",
  "Ren"
];

export default function WildlifeImageUpload() {
  const { toast } = useToast();
  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Fetch wildlife images
  const { data: uploadedImages = [], refetch } = useQuery<WildlifeImage[]>({
    queryKey: ["/api/admin/wildlife-images"],
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (data: { file: File; species: string }) => {
      const formData = new FormData();
      formData.append('image', data.file);
      formData.append('species', data.species);
      
      const response = await fetch('/api/admin/wildlife-images', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Uppladdning lyckades",
        description: `Bild för ${selectedSpecies} har laddats upp`,
      });
      refetch();
      setSelectedFile(null);
      setSelectedSpecies("");
      
      // Reset file input
      const fileInput = document.getElementById('wildlife-image-input') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Uppladdning misslyckades",
        description: error.message || "Kunde inte ladda upp bilden. Försök igen.",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (imageId: number) => {
      const response = await fetch(`/api/admin/wildlife-images/${imageId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Delete failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bild borttagen",
        description: "Bilden har tagits bort från galleriet",
      });
      refetch();
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte ta bort bilden",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Fel filtyp",
          description: "Endast bildfiler är tillåtna",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Filen är för stor",
          description: "Maximal filstorlek är 10MB",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !selectedSpecies) {
      toast({
        title: "Saknad information",
        description: "Välj både djurart och bild för att ladda upp",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate({ file: selectedFile, species: selectedSpecies });
  };

  const handleDelete = (imageId: number) => {
    deleteMutation.mutate(imageId);
  };

  return (
    <Card className="shadow-none border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          Nordisk Viltbilder
        </CardTitle>
        <CardDescription>
          Ladda upp bilder för nordiska viltarter som används i appens sociala funktioner
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload Form */}
        <div className="space-y-4">
          <div>
            <label htmlFor="species-select" className="block text-sm font-medium text-gray-700 mb-2">
              Välj djurart
            </label>
            <select
              id="species-select"
              value={selectedSpecies}
              onChange={(e) => setSelectedSpecies(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent"
            >
              <option value="">-- Välj djurart --</option>
              {NORDIC_SPECIES.map(species => (
                <option key={species} value={species}>{species}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wildlife-image-input" className="block text-sm font-medium text-gray-700 mb-2">
              Välj bild
            </label>
            <Input
              id="wildlife-image-input"
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="cursor-pointer"
            />
            {selectedFile && (
              <p className="text-sm text-gray-600 mt-1">
                Vald fil: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(1)} MB)
              </p>
            )}
          </div>

          <Button 
            onClick={handleUpload} 
            disabled={!selectedFile || !selectedSpecies || uploadMutation.isPending}
            className="w-full bg-forest hover:bg-forest/90"
          >
            <Upload className="w-4 h-4 mr-2" />
            {uploadMutation.isPending ? "Laddar upp..." : "Ladda upp bild"}
          </Button>
        </div>

        {/* Uploaded Images Gallery */}
        {uploadedImages.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Uppladdade bilder ({uploadedImages.length})</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
              {uploadedImages.map(image => (
                <div key={image.id} className="relative group bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <img
                    src={image.imageUrl}
                    alt={`${image.species} - ${image.fileName}`}
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary" className="text-xs">
                        {image.species}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(image.id)}
                        disabled={deleteMutation.isPending}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-gray-600 truncate" title={image.fileName}>
                      {image.fileName}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(image.uploadedAt).toLocaleDateString('sv-SE')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Species Overview */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-2">Nordiska viltarter</h4>
          <div className="flex flex-wrap gap-2">
            {NORDIC_SPECIES.map(species => {
              const hasImage = uploadedImages.some(img => img.species === species);
              return (
                <Badge 
                  key={species} 
                  variant={hasImage ? "default" : "outline"}
                  className={hasImage ? "bg-green-100 text-green-800 border-green-200" : ""}
                >
                  {species} {hasImage && "✓"}
                </Badge>
              );
            })}
          </div>
          <p className="text-xs text-gray-600 mt-2">
            Uppladdade bilder används i vänner-flödet och andra sociala funktioner
          </p>
        </div>
      </CardContent>
    </Card>
  );
}