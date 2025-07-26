import { useState, useRef } from 'react';
import { ChevronLeft, Camera, MapPin, Calendar, Target, Crosshair } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export default function HuntMemory() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    species: '',
    animalType: '',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(':').slice(0, 2).join(':'),
    location: '',
    shotLocation: { lat: null as number | null, lng: null as number | null },
    animalLocation: { lat: null as number | null, lng: null as number | null },
    notes: '',
    images: [] as File[]
  });

  const speciesOptions = [
    { category: 'Klövvilt', items: ['Älg', 'Rådjur', 'Kronhjort', 'Dovhjort', 'Vildsvin'] },
    { category: 'Småvilt', items: ['Hare', 'Kanin', 'Ekorre'] },
    { category: 'Rovdjur', items: ['Räv', 'Björn', 'Varg', 'Lo', 'Järv'] },
    { category: 'Fågel', items: ['Älgskrika', 'Gråtrut', 'Korp', 'Kråka', 'Orrtupp', 'Tjäder'] }
  ];

  const handleImageCapture = () => {
    fileInputRef.current?.click();
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, ...files]
    }));
  };

  const getCurrentLocation = (locationType: 'shot' | 'animal') => {
    if (!navigator.geolocation) {
      toast({
        title: "GPS inte stött",
        description: "Din enhet stöder inte GPS-positionering.",
        variant: "destructive"
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const locationData = { lat: latitude, lng: longitude };
        
        setFormData(prev => ({
          ...prev,
          [locationType === 'shot' ? 'shotLocation' : 'animalLocation']: locationData
        }));

        toast({
          title: "Koordinater sparade",
          description: `${locationType === 'shot' ? 'Skottplats' : 'Viltplats'} registrerad.`,
        });
      },
      (error) => {
        toast({
          title: "GPS-fel",
          description: "Kunde inte hämta din position. Kontrollera GPS-inställningar.",
          variant: "destructive"
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 60000
      }
    );
  };

  // Hunt creation mutation
  const createHuntMutation = useMutation({
    mutationFn: async (huntData: any) => {
      return apiRequest('/api/hunts', {
        method: 'POST',
        body: JSON.stringify(huntData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Jaktminne sparat",
        description: `Ditt ${formData.species}-minne har registrerats och sparats.`,
      });
      setLocation('/navigate-to-stand');
    },
    onError: (error) => {
      console.error('Hunt creation error:', error);
      toast({
        title: "Fel",
        description: "Kunde inte spara jaktminnet. Försök igen.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prepare hunt data for API submission
    const huntData = {
      species: formData.species,
      animalType: formData.animalType,
      huntDate: formData.date,
      huntTime: formData.time,
      location: formData.location || 'Mobile hunt memory',
      notes: formData.notes,
      // Use shot location as primary coordinates, fallback to animal location
      latitude: formData.shotLocation.lat || formData.animalLocation.lat,
      longitude: formData.shotLocation.lng || formData.animalLocation.lng,
      // Store both locations separately if available
      shotLatitude: formData.shotLocation.lat,
      shotLongitude: formData.shotLocation.lng,
      // Store animal location in notes if different from shot location
      ...(formData.animalLocation.lat && formData.animalLocation.lng && 
          (formData.animalLocation.lat !== formData.shotLocation.lat || 
           formData.animalLocation.lng !== formData.shotLocation.lng) && {
        notes: `${formData.notes}\n\nViltplats: ${formData.animalLocation.lat.toFixed(6)}, ${formData.animalLocation.lng.toFixed(6)}`.trim()
      })
    };

    console.log('Saving hunt memory:', huntData);
    createHuntMutation.mutate(huntData);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with just chevron left */}
      <div className="px-4 pt-5 pb-4">
        <button
          onClick={() => setLocation('/navigate-to-stand')}
          className="text-white hover:text-gray-200 transition-colors"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" style={{ fontFamily: 'Rockwell, serif' }}>
              <Camera className="w-5 h-5 text-orange-600" />
              <span>Spara ett jaktminne</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Section */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Camera className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 mb-3">Lägg till bilder av ditt vilt</p>
                <Button 
                  type="button"
                  onClick={handleImageCapture}
                  variant="outline"
                  className="mb-2"
                >
                  Ta foto / Välj från galleri
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  capture="environment"
                  onChange={handleImageChange}
                  className="hidden"
                />
                {formData.images.length > 0 && (
                  <p className="text-sm text-green-600 mt-2">
                    {formData.images.length} bild(er) valda
                  </p>
                )}
              </div>

              {/* Species Selection */}
              <div>
                <Label htmlFor="species">Viltart *</Label>
                <Select value={formData.species} onValueChange={(value) => setFormData({...formData, species: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj viltart" />
                  </SelectTrigger>
                  <SelectContent>
                    {speciesOptions.map(category => (
                      <div key={category.category}>
                        <div className="px-2 py-1 text-sm font-semibold text-gray-500 bg-gray-100">
                          {category.category}
                        </div>
                        {category.items.map(item => (
                          <SelectItem key={item} value={item}>{item}</SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Datum</Label>
                  <Input
                    type="date"
                    id="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="time">Tid</Label>
                  <Input
                    type="time"
                    id="time"
                    value={formData.time}
                    onChange={(e) => setFormData({...formData, time: e.target.value})}
                  />
                </div>
              </div>

              {/* Location Coordinates */}
              <div>
                <Label className="text-sm text-gray-600 mb-2 block">Om du befinner dig på plats, gå till dessa punkter och tryck på knapparna nedan när du är vid respektive position</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => getCurrentLocation('shot')}
                    className="flex items-center space-x-2 h-12 bg-green-600 hover:bg-green-700 text-white border-green-600"
                  >
                    <Crosshair className="w-4 h-4" />
                    <span>Skottplats</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => getCurrentLocation('animal')}
                    className="flex items-center space-x-2 h-12 bg-red-600 hover:bg-red-700 text-white border-red-600"
                  >
                    <Target className="w-4 h-4" />
                    <span>Viltplats</span>
                  </Button>
                </div>
                {(formData.shotLocation.lat || formData.animalLocation.lat) && (
                  <div className="mt-2 text-xs text-green-600">
                    {formData.shotLocation.lat && <div>✓ Skottplats sparad</div>}
                    {formData.animalLocation.lat && <div>✓ Viltplats sparad</div>}
                  </div>
                )}
              </div>

              {/* Location */}
              <div>
                <Label htmlFor="location">Alternativ plats (gärna pass)</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder="Pass, område eller beskrivning"
                />
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="notes">Anteckningar</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  placeholder="Beskriv jaktsituationen, väderförhållanden, etc..."
                  rows={3}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3"
                style={{ fontFamily: 'Rockwell, serif' }}
                disabled={!formData.species || createHuntMutation.isPending}
              >
                {createHuntMutation.isPending ? 'Sparar...' : 'Spara jaktminne'}
              </Button>
              
              {/* Help text */}
              <p className="text-center text-sm text-gray-500 mt-3">
                Detaljerna kan anpassas på din personliga sida på www.huntbase.se
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}