import { useState, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Upload, X, Image as ImageIcon, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function GeneralBackgroundUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current general background
  const { data: currentBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/admin/general-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('image', file);
      
      // Use fetch directly for file upload to ensure proper FormData handling
      const response = await fetch('/api/admin/general-background', {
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
        title: "Allmän bakgrundsbild uppladdad",
        description: "Din allmänna bakgrundsbild har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/general-background'] });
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
      const response = await fetch('/api/admin/general-background', {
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
        title: "Allmän bakgrundsbild raderad",
        description: "Bakgrundsbilden har tagits bort.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/general-background'] });
    },
    onError: (error: any) => {
      toast({
        title: "Kunde inte radera",
        description: error.message || "Kunde inte ta bort bakgrundsbilden.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File) => {
    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "Fil för stor",
        description: "Bilden får inte vara större än 5MB.",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Fel filtyp",
        description: "Endast bildfiler (JPG, PNG, GIF) är tillåtna.",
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
      handleFileSelect(files[0]);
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

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Är du säker på att du vill ta bort den allmänna bakgrundsbilden?')) {
      deleteMutation.mutate();
    }
  };

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-charcoal">Allmän Bakgrundsbild</h3>
              <p className="text-sm text-gray-600 mt-1">
                Standardbakgrundsbild som kan användas på olika sidor när ingen specifik bakgrund är uppladdad.
              </p>
            </div>
            {currentBackground?.imageUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                disabled={deleteMutation.isPending}
                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Radera
              </Button>
            )}
          </div>

          {currentBackground?.imageUrl ? (
            <div className="space-y-4">
              <div className="relative group">
                <img
                  src={currentBackground.imageUrl}
                  alt="Allmän bakgrundsbild"
                  className="w-full h-48 object-cover rounded-lg border-2 border-gray-200"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                  <div className="text-white text-center">
                    <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm font-medium">Nuvarande allmän bakgrundsbild</p>
                  </div>
                </div>
              </div>
              
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  isDragging 
                    ? 'border-orange-400 bg-orange-50' 
                    : 'border-gray-300 hover:border-orange-400 hover:bg-orange-50'
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 font-medium mb-1">
                  Klicka eller dra för att byta bakgrundsbild
                </p>
                <p className="text-xs text-gray-500">
                  JPG, PNG upp till 5MB
                </p>
              </div>
            </div>
          ) : (
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragging 
                  ? 'border-orange-400 bg-orange-50' 
                  : 'border-gray-300 hover:border-orange-400 hover:bg-orange-50'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">
                Ladda upp allmän bakgrundsbild
              </p>
              <p className="text-sm text-gray-500 mb-4">
                Klicka eller dra en bildfil hit
              </p>
              <Button
                variant="outline"
                disabled={uploadMutation.isPending}
                className="border-orange-300 text-orange-600 hover:bg-orange-50"
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploadMutation.isPending ? 'Laddar upp...' : 'Välj fil'}
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                JPG, PNG upp till 5MB
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>
      </CardContent>
    </Card>
  );
}