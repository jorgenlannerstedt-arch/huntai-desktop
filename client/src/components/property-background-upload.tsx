import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, Trash2, Eye } from "lucide-react";

export default function PropertyBackgroundUpload() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: currentBackground } = useQuery({
    queryKey: ['/api/admin/property-background'],
    queryFn: () => fetch('/api/admin/property-background').then(res => res.json()),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('background', file);
      
      const response = await fetch('/api/admin/property-background', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Misslyckades att ladda upp bakgrundsbild');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bakgrundsbild uppladdad",
        description: "Jaktmarksbakgrunden har uppdaterats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/property-background'] });
      setSelectedFile(null);
      setPreview(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Uppladdning misslyckades",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/property-background', {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Misslyckades att ta bort bakgrundsbild');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bakgrundsbild borttagen",
        description: "Jaktmarksbakgrunden har tagits bort.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/property-background'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Borttagning misslyckades",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      uploadMutation.mutate(selectedFile);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Är du säker på att du vill ta bort bakgrundsbilden för jaktmarker?')) {
      deleteMutation.mutate();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Jaktmarks bakgrundsbild
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentBackground?.imageUrl && (
          <div className="space-y-2">
            <p className="text-sm text-gray-600">Nuvarande bakgrundsbild:</p>
            <div className="relative group">
              <img
                src={currentBackground.imageUrl}
                alt="Nuvarande jaktmarks bakgrund"
                className="w-full h-32 object-cover rounded-lg"
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center">
                <Eye className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
              </div>
            </div>
            <Button
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
              variant="destructive"
              size="sm"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deleteMutation.isPending ? 'Tar bort...' : 'Ta bort bakgrund'}
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <Input
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="cursor-pointer"
          />
          
          {preview && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600">Förhandsvisning:</p>
              <img
                src={preview}
                alt="Förhandsvisning"
                className="w-full h-32 object-cover rounded-lg"
              />
            </div>
          )}
          
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploadMutation.isPending}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploadMutation.isPending ? 'Laddar upp...' : 'Ladda upp bakgrundsbild'}
          </Button>
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p>• Rekommenderad storlek: 1920x1080px eller högre</p>
          <p>• Filformat: JPG, PNG, WebP</p>
          <p>• Max filstorlek: 5MB</p>
          <p>• Bakgrunden visas på jaktmarkssidor</p>
        </div>
      </CardContent>
    </Card>
  );
}