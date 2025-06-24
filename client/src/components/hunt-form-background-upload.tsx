import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Upload, X } from "lucide-react";

export default function HuntFormBackgroundUpload() {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: backgroundData } = useQuery({
    queryKey: ["/api/admin/hunt-form-background"],
  });

  const handleUpload = async (file: File) => {
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('background', file);

      const response = await fetch('/api/admin/hunt-form-background', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        toast({
          title: "Framgång",
          description: "Nytt Vilt bakgrundsbild uppdaterad!",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/hunt-form-background"] });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast({
        title: "Fel",
        description: "Misslyckades att ladda upp Nytt Vilt bakgrundsbild.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    try {
      const response = await fetch('/api/admin/hunt-form-background', {
        method: 'DELETE',
      });

      if (response.ok) {
        toast({
          title: "Framgång",
          description: "Nytt Vilt bakgrundsbild borttagen!",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/admin/hunt-form-background"] });
      } else {
        throw new Error('Remove failed');
      }
    } catch (error) {
      toast({
        title: "Fel",
        description: "Misslyckades att ta bort Nytt Vilt bakgrundsbild.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-forest">Nytt Vilt Bakgrundsbild</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {backgroundData?.imageUrl ? (
          <div className="space-y-4">
            <div className="relative">
              <img 
                src={backgroundData.imageUrl} 
                alt="Hunt Form Background Preview" 
                className="w-full h-32 object-cover rounded border"
              />
              <Button
                variant="destructive"
                size="sm"
                onClick={handleRemove}
                className="absolute top-2 right-2"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Aktuell bakgrundsbild för "Nytt Vilt" formuläret
            </p>
          </div>
        ) : (
          <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded">
            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Ingen bakgrundsbild inställd för "Nytt Vilt"
            </p>
          </div>
        )}
        
        <div className="flex gap-2">
          <Input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleUpload(file);
              }
            }}
            disabled={uploading}
            className="flex-1"
          />
        </div>
      </CardContent>
    </Card>
  );
}