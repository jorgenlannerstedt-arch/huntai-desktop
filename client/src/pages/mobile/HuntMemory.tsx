import { useState, useRef } from 'react';
import { ChevronLeft, Camera, MapPin, Calendar, Target, Weight } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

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
    shootingDistance: '',
    weight: '',
    weapon: '',
    ammunition: '',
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Submit to backend with image upload
    toast({
      title: "Jaktminne sparat",
      description: `Ditt ${formData.species}-minne har registrerats.`,
    });
    setLocation('/navigate-to-stand');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-900 to-orange-700">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setLocation('/navigate-to-stand')}
          className="flex items-center space-x-2 text-white hover:text-gray-200 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span style={{ fontFamily: 'Rockwell, serif' }}>Tillbaka</span>
        </button>
        <h1 className="text-lg font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
          Skapa Jaktminne
        </h1>
        <div className="w-16"></div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" style={{ fontFamily: 'Rockwell, serif' }}>
              <Camera className="w-5 h-5 text-orange-600" />
              <span>Dokumentera ditt byte</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Photo Section */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Camera className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 mb-3">Lägg till bilder av ditt byte</p>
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

              {/* Location */}
              <div>
                <Label htmlFor="location">Plats</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder="Pass, område eller koordinater"
                />
              </div>

              {/* Shooting Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="shootingDistance">Skjutavstånd (m)</Label>
                  <Input
                    type="number"
                    id="shootingDistance"
                    value={formData.shootingDistance}
                    onChange={(e) => setFormData({...formData, shootingDistance: e.target.value})}
                    placeholder="100"
                  />
                </div>
                <div>
                  <Label htmlFor="weight">Vikt (kg)</Label>
                  <Input
                    type="number"
                    id="weight"
                    value={formData.weight}
                    onChange={(e) => setFormData({...formData, weight: e.target.value})}
                    placeholder="Uppskattat"
                  />
                </div>
              </div>

              {/* Weapon and Ammunition */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="weapon">Vapen</Label>
                  <Input
                    id="weapon"
                    value={formData.weapon}
                    onChange={(e) => setFormData({...formData, weapon: e.target.value})}
                    placeholder="T.ex. Tikka T3x"
                  />
                </div>
                <div>
                  <Label htmlFor="ammunition">Ammunition</Label>
                  <Input
                    id="ammunition"
                    value={formData.ammunition}
                    onChange={(e) => setFormData({...formData, ammunition: e.target.value})}
                    placeholder="Kaliber och kultyp"
                  />
                </div>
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
                disabled={!formData.species}
              >
                Spara jaktminne
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}