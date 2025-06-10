import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SPECIES_OPTIONS } from "@shared/schema";

export default function SimpleTrophyUpload() {
  const { toast } = useToast();
  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!selectedSpecies) {
      toast({
        title: "Fel",
        description: "Välj en art först",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsUploading(true);
      console.log("Starting upload for species:", selectedSpecies);

      // Step 1: Upload image
      const formData = new FormData();
      formData.append("file", file);

      console.log("Uploading image...");
      const uploadResponse = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!uploadResponse.ok) {
        throw new Error("Misslyckades att ladda upp bild");
      }

      const { imageUrl } = await uploadResponse.json();
      console.log("Image uploaded, URL length:", imageUrl.length);

      // Step 2: Test API call first
      console.log("Testing API call...");
      const testResponse = await fetch("/api/test-trophy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species: selectedSpecies,
          imageUrl: imageUrl,
        }),
        credentials: "include",
      });

      console.log("Test response status:", testResponse.status);
      
      if (testResponse.ok) {
        const testResult = await testResponse.json();
        console.log("Test successful:", testResult);
      }

      // Step 3: Create trophy card
      console.log("Creating trophy card...");
      const trophyResponse = await fetch("/api/admin/trophy-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          species: selectedSpecies,
          imageUrl: imageUrl,
        }),
        credentials: "include",
      });

      console.log("Trophy response status:", trophyResponse.status);

      if (!trophyResponse.ok) {
        const errorText = await trophyResponse.text();
        console.error("Trophy creation failed:", errorText);
        throw new Error(`Misslyckades att skapa trofékort: ${errorText}`);
      }

      const result = await trophyResponse.json();
      console.log("Trophy card created successfully:", result);

      toast({
        title: "Framgång",
        description: "Trofékort har sparats",
      });

      setSelectedSpecies("");
      
      // Refresh the page to show the new trophy card
      window.location.reload();

    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Fel",
        description: error instanceof Error ? error.message : "Okänt fel",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ladda upp trofékort</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="species-select">Välj art</Label>
          <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
            <SelectTrigger>
              <SelectValue placeholder="Välj en art..." />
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

        <div className="space-y-2">
          <Label htmlFor="file-upload">Trofékort (179x179 pixlar)</Label>
          <Input
            id="file-upload"
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            disabled={isUploading || !selectedSpecies}
          />
        </div>

        {isUploading && (
          <div className="text-sm text-muted-foreground">
            Laddar upp {selectedSpecies}...
          </div>
        )}
      </CardContent>
    </Card>
  );
}