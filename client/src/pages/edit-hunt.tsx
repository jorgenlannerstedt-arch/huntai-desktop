import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, Save, Trash2, Plus, Minus } from "lucide-react";
import { useLocation } from "wouter";

interface AllowedAnimal {
  species: string;
  quota: number;
  taken: number;
  details?: string;
}

interface HuntInvitation {
  id: number;
  title: string;
  propertyId: number;
  propertyName: string;
  huntDate: string;
  huntTime: string;
  endTime?: string;
  allowedAnimals: AllowedAnimal[];
  description?: string;
  status: string;
  participants: number;
}

export default function EditHunt() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Extract hunt ID from URL
  const huntId = window.location.pathname.split('/')[2];
  
  const [formData, setFormData] = useState({
    title: "",
    huntDate: "",
    huntTime: "",
    endTime: "",
    description: "",
    allowedAnimals: [] as AllowedAnimal[]
  });

  // Fetch hunt data
  const { data: hunt, isLoading } = useQuery({
    queryKey: ['/api/hunt-invitations', huntId],
    enabled: !!huntId,
  });

  // Initialize form when hunt data loads
  useEffect(() => {
    if (hunt) {
      setFormData({
        title: hunt.title || "",
        huntDate: hunt.huntDate || "",
        huntTime: hunt.huntTime || "",
        endTime: hunt.endTime || "",
        description: hunt.description || "",
        allowedAnimals: hunt.allowedAnimals || []
      });
    }
  }, [hunt]);

  // Update hunt mutation
  const updateHuntMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest(`/api/hunt-invitations/${huntId}`, "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/hunt-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/active-hunt'] });
      toast({
        title: "Jakt uppdaterad",
        description: "Jaktinbjudan har uppdaterats framgångsrikt",
      });
      setLocation('/hunt-invitations');
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte uppdatera jakten",
        variant: "destructive",
      });
    },
  });

  // Delete hunt mutation
  const deleteHuntMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/hunt-invitations/${huntId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/hunt-invitations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/active-hunt'] });
      toast({
        title: "Jakt raderad",
        description: "Jaktinbjudan har raderats",
      });
      setLocation('/hunt-invitations');
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte radera jakten",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateHuntMutation.mutate(formData);
  };

  const handleDelete = () => {
    if (confirm("Är du säker på att du vill radera denna jakt? Detta kan inte ångras.")) {
      deleteHuntMutation.mutate();
    }
  };

  const updateAnimal = (index: number, field: keyof AllowedAnimal, value: any) => {
    const updatedAnimals = [...formData.allowedAnimals];
    updatedAnimals[index] = { ...updatedAnimals[index], [field]: value };
    setFormData({ ...formData, allowedAnimals: updatedAnimals });
  };

  const addAnimal = () => {
    setFormData({
      ...formData,
      allowedAnimals: [
        ...formData.allowedAnimals,
        { species: "", quota: 1, taken: 0, details: "" }
      ]
    });
  };

  const removeAnimal = (index: number) => {
    const updatedAnimals = formData.allowedAnimals.filter((_, i) => i !== index);
    setFormData({ ...formData, allowedAnimals: updatedAnimals });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p>Laddar jaktinformation...</p>
      </div>
    );
  }

  if (!hunt) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-md mx-auto">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-gray-600">Jakt hittades inte</p>
              <Button onClick={() => setLocation('/hunt-invitations')} className="mt-4">
                Tillbaka
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation('/hunt-start')}
            className="p-2"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-bold">Redigera jakt</h1>
        </div>

        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Grundinformation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="title">Jakttitel</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ange jakttitel"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="huntDate">Datum</Label>
                <Input
                  id="huntDate"
                  type="date"
                  value={formData.huntDate}
                  onChange={(e) => setFormData({ ...formData, huntDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="huntTime">Starttid</Label>
                <Input
                  id="huntTime"
                  type="time"
                  value={formData.huntTime}
                  onChange={(e) => setFormData({ ...formData, huntTime: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="endTime">Sluttid (valfritt)</Label>
              <Input
                id="endTime"
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="description">Beskrivning</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Beskriv jakten..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Allowed Animals */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Tillåtna djur
              <Button size="sm" onClick={addAnimal} className="h-8 w-8 p-0">
                <Plus className="h-4 w-4" />
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {formData.allowedAnimals.map((animal, index) => (
              <div key={index} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Input
                    placeholder="Djurart (t.ex. älg)"
                    value={animal.species}
                    onChange={(e) => updateAnimal(index, 'species', e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeAnimal(index)}
                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Kvot</Label>
                    <Input
                      type="number"
                      min="0"
                      value={animal.quota}
                      onChange={(e) => updateAnimal(index, 'quota', parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Tagna</Label>
                    <Input
                      type="number"
                      min="0"
                      value={animal.taken}
                      onChange={(e) => updateAnimal(index, 'taken', parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>
                
                <Input
                  placeholder="Detaljer (valfritt)"
                  value={animal.details || ""}
                  onChange={(e) => updateAnimal(index, 'details', e.target.value)}
                />
              </div>
            ))}
            
            {formData.allowedAnimals.length === 0 && (
              <p className="text-gray-500 text-center py-4">
                Inga djur tillagda. Klicka på + för att lägga till.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            onClick={handleSave}
            disabled={updateHuntMutation.isPending}
            className="w-full bg-orange-500 hover:bg-orange-600"
          >
            <Save className="h-4 w-4 mr-2" />
            {updateHuntMutation.isPending ? "Sparar..." : "Spara ändringar"}
          </Button>

          <Button
            onClick={handleDelete}
            disabled={deleteHuntMutation.isPending}
            variant="destructive"
            className="w-full"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {deleteHuntMutation.isPending ? "Raderar..." : "Radera jakt"}
          </Button>
        </div>
      </div>
    </div>
  );
}