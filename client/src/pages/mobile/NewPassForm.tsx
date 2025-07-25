import { useState } from 'react';
import { ChevronLeft, MapPin, Clock, Users } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function NewPassForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    passName: '',
    coordinates: '',
    timeSlot: '',
    description: '',
    maxHunters: '1',
    difficulty: 'medium'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Submit to backend
    toast({
      title: "Pass registrerat",
      description: `${formData.passName} har lagts till i systemet.`,
    });
    setLocation('/navigate-to-stand');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-900 to-green-700">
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
          Ange ett nytt pass
        </h1>
        <div className="w-16"></div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2" style={{ fontFamily: 'Rockwell, serif' }}>
              <MapPin className="w-5 h-5 text-green-600" />
              <span>Passdetaljer</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="passName">Passnamn *</Label>
                <Input
                  id="passName"
                  value={formData.passName}
                  onChange={(e) => setFormData({...formData, passName: e.target.value})}
                  placeholder="T.ex. Tallskogen, Björkdungen"
                  required
                />
              </div>

              <div>
                <Label htmlFor="coordinates">GPS-koordinater</Label>
                <Input
                  id="coordinates"
                  value={formData.coordinates}
                  onChange={(e) => setFormData({...formData, coordinates: e.target.value})}
                  placeholder="60.1282, 18.6435 eller tryck för att använda nuvarande position"
                />
              </div>

              <div>
                <Label htmlFor="timeSlot">Tidsperiod</Label>
                <Select value={formData.timeSlot} onValueChange={(value) => setFormData({...formData, timeSlot: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj tidsperiod" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="morning">Morgon (06:00-12:00)</SelectItem>
                    <SelectItem value="afternoon">Eftermiddag (12:00-18:00)</SelectItem>
                    <SelectItem value="evening">Kväll (18:00-22:00)</SelectItem>
                    <SelectItem value="allday">Heldag</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="maxHunters">Max antal jägare</Label>
                <Select value={formData.maxHunters} onValueChange={(value) => setFormData({...formData, maxHunters: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 jägare</SelectItem>
                    <SelectItem value="2">2 jägare</SelectItem>
                    <SelectItem value="3">3 jägare</SelectItem>
                    <SelectItem value="4">4 jägare</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="difficulty">Svårighetsgrad</Label>
                <Select value={formData.difficulty} onValueChange={(value) => setFormData({...formData, difficulty: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Lätt - Kort gångavstånd</SelectItem>
                    <SelectItem value="medium">Medel - Måttlig gångavstånd</SelectItem>
                    <SelectItem value="hard">Svår - Lång gångavstånd</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="description">Beskrivning</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Beskriv passet, terräng, viltmöjligheter..."
                  rows={3}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                Registrera nytt pass
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}