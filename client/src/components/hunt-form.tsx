import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertHuntSchema, SPECIES_OPTIONS, HIT_LOCATIONS } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";

const formSchema = insertHuntSchema.extend({
  huntDate: z.string().min(1, "Hunt date is required"),
});

type FormData = z.infer<typeof formSchema>;

export default function HuntForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      species: "",
      huntDate: "",
      location: "",
      shootingDistance: undefined,
      shotsFired: 1,
      hitLocation: "",
      weapon: "",
      notes: "",
    },
  });

  const createHuntMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await apiRequest("POST", "/api/hunts", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Hunt record added successfully!",
      });
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/hunts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/trophy-summary"] });
      
      // Reset form
      form.reset();
      
      // Redirect to trophy wall
      window.location.href = "/";
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add hunt record. Please try again.",
        variant: "destructive",
      });
      console.error("Error creating hunt:", error);
    },
  });

  const onSubmit = (data: FormData) => {
    createHuntMutation.mutate(data);
  };

  const getSpeciesDisplayName = (species: string): string => {
    const nameMap: Record<string, string> = {
      elk: "Elk",
      deer: "White-tailed Deer",
      turkey: "Wild Turkey",
      moose: "Moose",
      bear: "Black Bear",
      boar: "Wild Boar",
      antelope: "Pronghorn",
      rabbit: "Cottontail Rabbit",
    };
    
    return nameMap[species] || species.charAt(0).toUpperCase() + species.slice(1);
  };

  const getHitLocationDisplayName = (location: string): string => {
    return location.charAt(0).toUpperCase() + location.slice(1);
  };

  return (
    <Card>
      <CardContent className="p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Species Selection */}
              <FormField
                control={form.control}
                name="species"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Species</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="focus:ring-forest">
                          <SelectValue placeholder="Select Species" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {SPECIES_OPTIONS.map((species) => (
                          <SelectItem key={species} value={species}>
                            {getSpeciesDisplayName(species)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Date */}
              <FormField
                control={form.control}
                name="huntDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Hunt Date</FormLabel>
                    <FormControl>
                      <Input 
                        type="date" 
                        className="focus:ring-forest"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Location */}
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-charcoal font-medium">Location</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter hunt location" 
                      className="focus:ring-forest"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Shooting Distance */}
              <FormField
                control={form.control}
                name="shootingDistance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Shooting Distance (yards)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="0" 
                        className="focus:ring-forest"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Shots Fired */}
              <FormField
                control={form.control}
                name="shotsFired"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Shots Fired</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="1" 
                        className="focus:ring-forest"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 1)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Hit Marker */}
              <FormField
                control={form.control}
                name="hitLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-charcoal font-medium">Hit Location</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="focus:ring-forest">
                          <SelectValue placeholder="Select Hit Location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {HIT_LOCATIONS.map((location) => (
                          <SelectItem key={location} value={location}>
                            {getHitLocationDisplayName(location)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            {/* Weapon Used */}
            <FormField
              control={form.control}
              name="weapon"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-charcoal font-medium">Weapon Used</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="e.g., Remington 700 .30-06" 
                      className="focus:ring-forest"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-charcoal font-medium">Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      rows={4} 
                      placeholder="Additional details about the hunt..." 
                      className="focus:ring-forest resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Submit Button */}
            <div className="flex justify-end">
              <Button 
                type="submit" 
                className="bg-forest hover:bg-hunter text-white font-medium px-8 py-3"
                disabled={createHuntMutation.isPending}
              >
                {createHuntMutation.isPending ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Adding...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Hunt Record
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
