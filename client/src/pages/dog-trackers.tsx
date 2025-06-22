import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { DogTrackerMap } from '@/components/dog-tracker-map';
import { Plus, MapPin, Activity, Battery, Clock, Smartphone } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

const DOG_BREEDS = [
  "Labrador Retriever", "Golden Retriever", "Tyskt sittande fågelhund", "Breton", 
  "Engelsk springer spaniel", "Cocker spaniel", "Vizsla", "Weimaraner", 
  "Karelian björnhund", "Västgötaspets", "Dachshund", "Beagle", "Blodhund",
  "Rhodesian ridgeback", "Norsk elghund", "Jämthund", "Finsk lapphund",
  "Border Collie", "Australian shepherd", "Belgisk malinois"
];

const TRACKER_MODELS = [
  "Garmin Alpha 100", "Garmin Alpha 200i", "Garmin Astro 430", "Garmin Astro 900",
  "SportDOG TEK 2.0", "SportDOG TEK 1.5", "Dogtra Pathfinder", "Dogtra Pathfinder Mini",
  "Tractive GPS", "Fi Series 3", "Whistle GO Explore", "Petfon Pet GPS Tracker",
  "Annan/Egen"
];

export default function DogTrackersPage() {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [formData, setFormData] = useState({
    dogName: '',
    breed: '',
    trackerId: '',
    trackerModel: ''
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch dog trackers
  const { data: trackers = [], isLoading } = useQuery({
    queryKey: ['/api/dog-trackers'],
  });

  // Create dog tracker mutation
  const createTrackerMutation = useMutation({
    mutationFn: async (tracker: typeof formData) => {
      const response = await fetch('/api/dog-trackers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tracker),
      });
      if (!response.ok) throw new Error('Failed to create tracker');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Hundsändare skapad",
        description: "Din hundsändare har lagts till framgångsrikt.",
      });
      setShowAddDialog(false);
      setFormData({ dogName: '', breed: '', trackerId: '', trackerModel: '' });
      queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers'] });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: "Kunde inte skapa hundsändare. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTrackerMutation.mutate(formData);
  };

  const formatLastSeen = (timestamp?: string) => {
    if (!timestamp) return 'Aldrig';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just nu';
    if (diffMins < 60) return `${diffMins} min sedan`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} h sedan`;
    return date.toLocaleDateString('sv-SE');
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar hundsändare...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">GPS Hundsändare</h1>
          <p className="text-gray-600 mt-2">Spåra dina hundar i realtid under jakten</p>
        </div>
        
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Lägg till sändare
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Lägg till hundsändare</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="dogName">Hundens namn *</Label>
                <Input
                  id="dogName"
                  value={formData.dogName}
                  onChange={(e) => setFormData(prev => ({ ...prev, dogName: e.target.value }))}
                  placeholder="T.ex. Maja"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="breed">Hundras</Label>
                <Select value={formData.breed} onValueChange={(value) => setFormData(prev => ({ ...prev, breed: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj hundras" />
                  </SelectTrigger>
                  <SelectContent className="max-h-48">
                    {DOG_BREEDS.map((breed) => (
                      <SelectItem key={breed} value={breed}>{breed}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="trackerId">Sändare-ID *</Label>
                <Input
                  id="trackerId"
                  value={formData.trackerId}
                  onChange={(e) => setFormData(prev => ({ ...prev, trackerId: e.target.value }))}
                  placeholder="T.ex. GARMIN001"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">Unik identifierare för GPS-enheten</p>
              </div>
              
              <div>
                <Label htmlFor="trackerModel">Sändaremodell</Label>
                <Select value={formData.trackerModel} onValueChange={(value) => setFormData(prev => ({ ...prev, trackerModel: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj sändaremodell" />
                  </SelectTrigger>
                  <SelectContent className="max-h-48">
                    {TRACKER_MODELS.map((model) => (
                      <SelectItem key={model} value={model}>{model}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={createTrackerMutation.isPending} className="flex-1">
                  {createTrackerMutation.isPending ? 'Skapar...' : 'Skapa sändare'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                  Avbryt
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {trackers.length === 0 ? (
        /* Empty State */
        <Card className="text-center py-12">
          <CardContent>
            <Smartphone className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Inga hundsändare ännu</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Lägg till dina GPS hundsändare för att börja spåra dina hundar i realtid under jakten.
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Lägg till din första sändare
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Tracker List & Map */
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Smartphone className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Totalt sändare</p>
                    <p className="text-2xl font-bold">{trackers.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Activity className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Aktiva</p>
                    <p className="text-2xl font-bold">{trackers.filter((t: any) => t.isActive).length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Battery className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Låg batteri</p>
                    <p className="text-2xl font-bold">{trackers.filter((t: any) => t.batteryLevel < 20).length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Online</p>
                    <p className="text-2xl font-bold">{trackers.filter((t: any) => {
                      if (!t.lastSeen) return false;
                      const diffMs = new Date().getTime() - new Date(t.lastSeen).getTime();
                      return diffMs < 300000; // 5 minutes
                    }).length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* GPS Tracking Map */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Live GPS-spårning
              </CardTitle>
            </CardHeader>
            <CardContent>
              <DogTrackerMap />
            </CardContent>
          </Card>

          {/* Tracker Details */}
          <Card>
            <CardHeader>
              <CardTitle>Hundsändare</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {trackers.map((tracker: any) => (
                  <div key={tracker.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-xl">🐕</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{tracker.dogName}</h3>
                          {tracker.breed && <p className="text-sm text-gray-600">{tracker.breed}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={tracker.isActive ? 'default' : 'secondary'}>
                          {tracker.isActive ? 'Aktiv' : 'Inaktiv'}
                        </Badge>
                        <Badge variant={tracker.batteryLevel > 50 ? 'default' : tracker.batteryLevel > 20 ? 'secondary' : 'destructive'}>
                          {tracker.batteryLevel}% batteri
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Sändare-ID:</span>
                        <span className="font-mono">{tracker.trackerId}</span>
                      </div>
                      
                      {tracker.trackerModel && (
                        <div className="flex items-center gap-2">
                          <Activity className="h-4 w-4 text-gray-500" />
                          <span className="text-gray-600">Modell:</span>
                          <span>{tracker.trackerModel}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-gray-600">Senast sedd:</span>
                        <span>{formatLastSeen(tracker.lastSeen)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}