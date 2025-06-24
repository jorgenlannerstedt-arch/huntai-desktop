import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, X, ImageIcon } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function HuntListBackgroundUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current hunt list background
  const { data: backgroundData } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-list-background'],
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await fetch('/api/hunt-list-background', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Upload failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate and remove from cache completely
      queryClient.invalidateQueries({ queryKey: ['/api/hunt-list-background'] });
      queryClient.removeQueries({ queryKey: ['/api/hunt-list-background'] });
      
      toast({
        title: "Bakgrundsbild uppladdad",
        description: "Jaktlista bakgrunden har uppdaterats framgångsrikt.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Uppladdning misslyckades",
        description: error.message || "Ett oväntat fel uppstod vid uppladdning av bakgrundsbilden.",
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/hunt-list-background', {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Remove failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bakgrundsbild borttagen",
        description: "Jaktlista bakgrunden har återställts till standard.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/hunt-list-background'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Borttagning misslyckades",
        description: error.message || "Ett oväntat fel uppstod vid borttagning av bakgrundsbilden.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Ogiltigt filformat",
        description: "Endast bildfiler är tillåtna.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Fil för stor",
        description: "Bilden får inte vara större än 10MB.",
        variant: "destructive",
      });
      return;
    }

    uploadMutation.mutate(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        {backgroundData?.imageUrl ? (
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={backgroundData.imageUrl} 
                alt="Nuvarande jaktlista bakgrund" 
                className="w-full h-32 object-cover rounded-lg border-2 border-gray-200"
              />
              <Button
                variant="destructive"
                size="sm"
                onClick={() => removeMutation.mutate()}
                disabled={removeMutation.isPending}
                className="absolute top-2 right-2"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm text-gray-600">
              Nuvarande bakgrundsbild för jaktlistan. Klicka på X för att ta bort.
            </p>
          </div>
        ) : (
          <div
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              isDragging 
                ? 'border-forest bg-sage/20' 
                : 'border-gray-300 hover:border-forest'
            }`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
          >
            <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Ladda upp jaktlista bakgrund
            </h3>
            <p className="text-gray-600 mb-4">
              Dra och släpp en bild här eller klicka för att välja en fil
            </p>
            <div className="space-y-2">
              <Input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
                id="hunt-list-background-upload"
                disabled={uploadMutation.isPending}
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById('hunt-list-background-upload')?.click()}
                disabled={uploadMutation.isPending}
                className="mx-auto"
              >
                {uploadMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin mr-2" />
                    Laddar upp...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Välj fil
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              PNG, JPG, JPEG upp till 10MB
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}