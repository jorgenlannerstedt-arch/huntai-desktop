import { useState, useRef, ChangeEvent, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useHuntingMode } from "@/contexts/HuntingModeContext";
import { insertHuntSchema, SPECIES_CATEGORIES, SPECIES_OPTIONS, DOG_ROLES, AMMUNITION_TYPES, ANIMAL_TYPES } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import LeafletLocationPicker from "@/components/leaflet-location-picker";

import BackButton from "@/components/back-button";

import { Camera, X } from "lucide-react";
import { z } from "zod";

const formSchema = insertHuntSchema.extend({
  huntDate: z.string().min(1, "Hunt date is required"),
  huntTime: z.string().optional(),
  species: z.string().min(1, "Art är obligatorisk - välj vilken art du fällde"),
  animalAge: z.number().min(0, "Ålder måste vara 0 eller högre").optional(),
  animalWeight: z.number().min(0, "Vikt måste vara 0 eller högre").optional(),
  hitLocation: z.string().optional(),
  birdCount: z.number().min(1, "Antal måste vara minst 1").optional(),
});

type FormData = z.infer<typeof formSchema>;

export default function HuntForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { shotSessions, clearAllSessions } = useHuntingMode();
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [shotLocation, setShotLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedShotSession, setSelectedShotSession] = useState<string | null>(null);
  const [mapKey, setMapKey] = useState(0);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      huntDate: new Date().toISOString().split('T')[0],
      huntTime: new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }),
      species: "",
      animalType: "",
      animalAge: undefined,
      animalWeight: undefined,
      birdCount: 1,
      ammunition: "",
      weapon: "",
      shotsFired: 1,
      hitLocation: "",
      dogBreed: "",
      dogAge: undefined,
      dogOwner: "",
      dogRole: "",
      weatherTemp: undefined,
      weatherWindDirection: undefined,
      weatherWindSpeed: undefined,
      weatherHumidity: undefined,
      weatherPressure: undefined,
      weatherConditions: "",
      location: "",
      pass: "",
      latitude: undefined,
      longitude: undefined,
      propertyId: undefined,
      shootingDistance: undefined,
      shotsFired: 1,
      hitLocation: undefined,
      weapon: "",
      animalAge: undefined,
      animalWeight: undefined,
      birdCount: undefined,
      notes: "",
      dogOwner: "",
    },
  });

  return (
    <Card className="w-full">
      <CardContent className="p-4 sm:p-6 lg:p-8">
        <Form {...form}>
          <form>
            {/* Location Picker at Top */}
            <div className="mb-6">
              <LeafletLocationPicker 
                key={mapKey}
                onLocationSelect={() => {}}
                initialPosition={selectedLocation ? { lat: selectedLocation.lat, lng: selectedLocation.lng } : undefined}
                initialShotPosition={shotLocation ? { lat: shotLocation.lat, lng: shotLocation.lng } : undefined}
              />
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Species Selection */}
              <FormField
                control={form.control}
                name="species"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Art <span className="text-red-500">*</span></FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="focus:ring-forest">
                          <SelectValue placeholder="Välj art" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="z-[9999]">
                        {SPECIES_CATEGORIES.map((category) => (
                          <div key={category.name}>
                            <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50">
                              {category.name}
                            </div>
                            {category.species.map((species) => (
                              <SelectItem key={species} value={species}>
                                {species}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Submit Button */}
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  className="bg-forest hover:bg-orange-500 text-white font-medium px-8 py-3"
                >
                  Lägg till Jaktminne
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}