import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, X, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function HuntInvitationsBackgroundUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current hunt invitations background
  const { data: backgroundData, isLoading } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/admin/hunt-invitations-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      // Use fetch directly for file upload to ensure proper FormData handling
      const response = await fetch('/api/admin/hunt-invitations-background', {
        method: 'POST',
        body: formData,
        credentials: 'include', // Include session cookies
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`${response.status}: ${JSON.stringify(errorData)}`);
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Jaktinbjudningar bakgrundsbild uppladdad",
        description: "Din bakgrundsbild för Jaktinbjudningar-sidan har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/hunt-invitations-background'] });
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
      const response = await fetch('/api/admin/hunt-invitations-background', {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`${response.status}: ${JSON.stringify(errorData)}`);
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bakgrundsbild borttagen",
        description: "Bakgrundsbilden för Jaktinbjudningar-sidan har tagits bort.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/hunt-invitations-background'] });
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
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

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Jaktinbjudningar Bakgrundsbild</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse bg-gray-200 h-32 rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Jaktinbjudningar Bakgrundsbild</CardTitle>
        <p className="text-sm text-gray-600">Ladda upp en bakgrundsbild för Jaktinbjudningar-sidan</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {backgroundData?.imageUrl ? (
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={backgroundData.imageUrl} 
                alt="Jaktinbjudningar bakgrund" 
                className="w-full h-32 object-cover rounded border"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
                variant="destructive"
                size="sm"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {deleteMutation.isPending ? "Tar bort..." : "Ta bort"}
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragging 
                ? 'border-orange-500 bg-orange-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-sm text-gray-600 mb-4">
              Dra och släpp en bild här, eller klicka för att välja
            </p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFileSelect(file);
                }
              }}
              className="hidden"
              id="hunt-invitations-background-upload"
            />
            <label htmlFor="hunt-invitations-background-upload">
              <Button asChild disabled={uploadMutation.isPending}>
                <span>
                  {uploadMutation.isPending ? "Laddar upp..." : "Välj bild"}
                </span>
              </Button>
            </label>
          </div>
        )}
        
        {backgroundData?.imageUrl && (
          <div
            className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
              isDragging 
                ? 'border-orange-500 bg-orange-50' 
                : 'border-gray-300 hover:border-gray-400'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <p className="text-sm text-gray-600 mb-2">
              Ersätt med ny bild
            </p>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleFileSelect(file);
                }
              }}
              className="hidden"
              id="hunt-invitations-background-replace"
            />
            <label htmlFor="hunt-invitations-background-replace">
              <Button asChild size="sm" disabled={uploadMutation.isPending}>
                <span>
                  {uploadMutation.isPending ? "Laddar upp..." : "Välj ny bild"}
                </span>
              </Button>
            </label>
          </div>
        )}
      </CardContent>
    </Card>
  );
}