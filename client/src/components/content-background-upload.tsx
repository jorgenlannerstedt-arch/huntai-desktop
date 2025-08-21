import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, X, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function ContentBackgroundUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current content background
  const { data: backgroundData, isLoading } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/admin/content-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      return await apiRequest('/api/admin/content-background', 'POST', formData);
    },
    onSuccess: (data) => {
      toast({
        title: "Innehållsbakgrund uppladdad",
        description: "Din bakgrundsbild för innehållsområdet har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/content-background'] });
    },
    onError: (error: any) => {
      toast({
        title: "Uppladdning misslyckades",
        description: error.message || "Kunde inte ladda upp bilden. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/admin/content-background', 'DELETE', {});
    },
    onSuccess: () => {
      toast({
        title: "Innehållsbakgrund borttagen",
        description: "Bakgrundsbilden för innehållsområdet har tagits bort.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/content-background'] });
    },
    onError: (error: any) => {
      toast({
        title: "Borttagning misslyckades",
        description: error.message || "Kunde inte ta bort bilden. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File) => {
    if (file.type.startsWith('image/')) {
      uploadMutation.mutate(file);
    } else {
      toast({
        title: "Fel filtyp",
        description: "Endast bildfiler (JPG, PNG) stöds.",
        variant: "destructive",
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      handleFileSelect(imageFile);
    } else if (files.length > 0) {
      toast({
        title: "Fel filtyp",
        description: "Endast bildfiler (JPG, PNG) stöds.",
        variant: "destructive",
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Är du säker på att du vill ta bort innehållsbakgrundsbilden?')) {
      deleteMutation.mutate();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Innehållsbakgrund för Inbjudningar</CardTitle>
        <p className="text-sm text-gray-600">
          Ladda upp en bakgrundsbild som visas bakom text och knappar i jaktinbjudningar. 
          Rekommenderad storlek: 800x1200px (porträtt).
        </p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
          </div>
        ) : backgroundData?.imageUrl ? (
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={backgroundData.imageUrl} 
                alt="Nuvarande innehållsbakgrund" 
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                onClick={handleDelete}
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
            
            <input
              type="file"
              id="content-background-file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              disabled={uploadMutation.isPending}
            />
            
            <label htmlFor="content-background-file" className="cursor-pointer">
              <Button asChild size="sm" disabled={uploadMutation.isPending}>
                <span>
                  {uploadMutation.isPending ? "Laddar upp..." : "Välj ny bild"}
                </span>
              </Button>
            </label>
          </div>
        ) : (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging 
                ? 'border-orange-400 bg-orange-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className={`mx-auto h-12 w-12 mb-4 ${
              isDragging ? 'text-orange-500' : 'text-gray-400'
            }`} />
            <h3 className="text-lg font-medium mb-2">
              {isDragging ? 'Släpp bilden här' : 'Ladda upp innehållsbakgrund'}
            </h3>
            <p className="text-gray-600 mb-4">
              Dra och släpp en bild här eller klicka för att välja
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Stöds: JPG, PNG • Max 5MB • Rekommenderat: 800x1200px
            </p>
            
            <input
              type="file"
              id="content-background-upload"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              disabled={uploadMutation.isPending}
            />
            
            <label htmlFor="content-background-upload" className="cursor-pointer">
              <Button 
                asChild 
                disabled={uploadMutation.isPending}
                className="bg-orange-500 hover:bg-orange-600"
              >
                <span>
                  {uploadMutation.isPending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Laddar upp...
                    </>
                  ) : (
                    'Välj fil'
                  )}
                </span>
              </Button>
            </label>
          </div>
        )}
      </CardContent>
    </Card>
  );
}