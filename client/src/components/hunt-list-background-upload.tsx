import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function HuntListBackgroundUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current hunt list background
  const { data: backgroundData, isLoading } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/admin/hunt-list-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      // Use fetch directly for file upload to ensure proper FormData handling
      const response = await fetch('/api/admin/hunt-list-background', {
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
        title: "Jaktlista bakgrundsbild uppladdad",
        description: "Din bakgrundsbild för Jaktlista-sidan har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/hunt-list-background'] });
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
      const response = await fetch('/api/admin/hunt-list-background', {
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
        title: "Jaktlista bakgrundsbild borttagen",
        description: "Bakgrundsbilden för Jaktlista-sidan har tagits bort.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/hunt-list-background'] });
    },
    onError: (error: any) => {
      toast({
        title: "Borttagning misslyckades",
        description: error.message || "Kunde inte ta bort bilden. Försök igen.",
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

    if (file.size > 5 * 1024 * 1024) { // 5MB limit to match other components
      toast({
        title: "Fil för stor",
        description: "Bilden får inte vara större än 5MB.",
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
          <CardTitle className="text-lg">Jaktlista Bakgrundsbild</CardTitle>
          <p className="text-sm text-gray-600">Ladda upp en bakgrundsbild för Jaktlista-sidan</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="animate-pulse">
            <div className="w-full h-32 bg-gray-200 rounded border"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Jaktlista Bakgrundsbild</CardTitle>
        <p className="text-sm text-gray-600">Ladda upp en bakgrundsbild för Jaktlista-sidan</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {backgroundData?.imageUrl ? (
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={backgroundData.imageUrl} 
                alt="Jaktlista bakgrund" 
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
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-gray-900">
                Dra och släpp eller klicka för att ladda upp
              </h3>
              <p className="text-gray-600">
                Välj en bakgrundsbild för Jaktlista-sidan
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
              }}
              className="hidden"
              id="hunt-list-background-file-input"
            />
            <Button
              onClick={() => document.getElementById('hunt-list-background-file-input')?.click()}
              disabled={uploadMutation.isPending}
              className="mt-4"
              variant="outline"
            >
              {uploadMutation.isPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  Laddar upp...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Välj fil
                </>
              )}
            </Button>
            <p className="text-xs text-gray-500 mt-2">
              PNG, JPG, JPEG eller WEBP. Max 5MB.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}