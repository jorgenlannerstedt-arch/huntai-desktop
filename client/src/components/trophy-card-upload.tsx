import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Trash2, Eye } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SPECIES_OPTIONS } from "@shared/schema";

interface TrophyCard {
  id: number;
  species: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export default function TrophyCardUpload() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [uploadingSpecies, setUploadingSpecies] = useState<string>("");

  // Fetch existing trophy cards
  const { data: trophyCards = [], isLoading } = useQuery<TrophyCard[]>({
    queryKey: ["/api/admin/trophy-cards"],
  });

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async ({ file, species }: { file: File; species: string }) => {
      console.log("=== STARTING MUTATION ===");
      console.log("Species:", species);
      console.log("File:", file.name, file.size);
      
      if (!species) {
        console.error("No species provided");
        throw new Error("Välj en art först");
      }

      const formData = new FormData();
      formData.append("file", file);

      const uploadResponse = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!uploadResponse.ok) {
        throw new Error("Misslyckades att ladda upp bild");
      }

      const uploadResult = await uploadResponse.json();
      console.log("Upload response:", uploadResult);
      const { imageUrl } = uploadResult;
      console.log("About to create trophy card with:", { species: species, imageUrlLength: imageUrl.length });

      try {
        console.log("Sending POST to /api/admin/trophy-cards");
        const trophyResponse = await fetch("/api/admin/trophy-cards", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            species: species,
            imageUrl,
          }),
          credentials: "include",
        });

        console.log("Trophy response status:", trophyResponse.status);
        console.log("Trophy response ok:", trophyResponse.ok);

        if (!trophyResponse.ok) {
          const errorText = await trophyResponse.text();
          console.error("Trophy creation failed:", errorText);
          throw new Error(`Failed to create trophy card: ${errorText}`);
        }
        
        const result = await trophyResponse.json();
        console.log("Trophy card created successfully:", result);
        return result;
      } catch (fetchError) {
        console.error("Fetch error:", fetchError);
        throw fetchError;
      }
    },
    onSuccess: () => {
      toast({
        title: "Framgång",
        description: "Jaktminneskort har sparats",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/trophy-cards"] });
      setSelectedSpecies("");
      setUploadingSpecies("");
    },
    onError: (error: Error) => {
      console.error("Upload error:", error);
      toast({
        title: "Fel",
        description: error.message || "Misslyckades att spara jaktminneskort",
        variant: "destructive",
      });
      setUploadingSpecies("");
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (species: string) => {
      return await apiRequest(
        `/api/admin/trophy-cards/${encodeURIComponent(species)}`,
        "DELETE"
      );
    },
    onSuccess: () => {
      toast({
        title: "Framgång",
        description: "Jaktminneskort har tagits bort",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/trophy-cards"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: "Misslyckades att ta bort jaktminneskort",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Fel",
        description: "Välj en giltig bildfil",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Fel",
        description: "Bilden är för stor (max 5MB)",
        variant: "destructive",
      });
      return;
    }

    if (!selectedSpecies) {
      toast({
        title: "Fel",
        description: "Välj en art först",
        variant: "destructive",
      });
      return;
    }

    setUploadingSpecies(selectedSpecies);
    uploadMutation.mutate({ file, species: selectedSpecies });
  };

  const handleDelete = (species: string) => {
    if (confirm(`Är du säker på att du vill ta bort trofékortet för ${species}?`)) {
      deleteMutation.mutate(species);
    }
  };

  const previewCard = (card: TrophyCard) => {
    // Open preview in new window
    const preview = window.open("", "_blank", "width=400,height=400");
    if (preview) {
      preview.document.write(`
        <html>
          <head><title>Förhandsvisning: ${card.species}</title></head>
          <body style="margin:0;padding:20px;text-align:center;background:#f5f5f5;">
            <div style="width:179px;height:179px;margin:0 auto;position:relative;background:white;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <img src="${card.imageUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;" />
              <div style="position:absolute;bottom:0;left:0;right:0;background:rgba(0,0,0,0.7);color:white;padding:8px;border-radius:0 0 8px 8px;">
                <h3 style="margin:0;font-size:14px;text-transform:capitalize;">${card.species}</h3>
              </div>
            </div>
          </body>
        </html>
      `);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hantera Trofékort</CardTitle>
        <p className="text-sm text-muted-foreground">
          Ladda upp anpassade illustrationer (179x179 pixlar) för troféväggen
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload section */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="species-select">Välj art</Label>
            <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
              <SelectTrigger>
                <SelectValue placeholder="Välj vilken art trofékortet gäller" />
              </SelectTrigger>
              <SelectContent>
                {SPECIES_OPTIONS.map((species) => (
                  <SelectItem key={species} value={species}>
                    {species}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="trophy-card-upload">Trofékort-illustration</Label>
            <div className="flex items-center gap-2">
              <Input
                id="trophy-card-upload"
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                disabled={!selectedSpecies || uploadMutation.isPending}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                disabled={!selectedSpecies}
                className="shrink-0"
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploadingSpecies ? `Laddar upp ${uploadingSpecies}...` : "Ladda upp"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Rekommenderad storlek: 179x179 pixlar. Max 5MB.
            </p>
          </div>
        </div>

        {/* Existing cards */}
        <div>
          <h3 className="font-medium mb-3">Befintliga Trofékort</h3>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Laddar...</p>
          ) : trophyCards.length === 0 ? (
            <p className="text-sm text-muted-foreground">Inga trofékort uppladdade än</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trophyCards.map((card) => (
                <div key={card.id} className="border rounded-lg p-3 space-y-2">
                  <div className="aspect-square bg-gray-100 rounded overflow-hidden">
                    <img
                      src={card.imageUrl}
                      alt={card.species}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium capitalize">{card.species}</h4>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => previewCard(card)}
                        className="h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(card.species)}
                        disabled={deleteMutation.isPending}
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Uppdaterad: {new Date(card.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}