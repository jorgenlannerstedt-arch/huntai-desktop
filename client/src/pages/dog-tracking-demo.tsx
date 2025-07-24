import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Battery, Signal, MapPin, Clock, Thermometer, Volume2, Lightbulb, Plus } from 'lucide-react';

interface DogTracker {
  id: number;
  dogName: string;
  breed?: string;
  trackerType: string;
  trackerModel?: string;
  batteryLevel: number;
  isActive: boolean;
  lastSeen?: string;
  barkCounter: number;
  ledStatus: boolean;
  signalStrength?: number;
  subscriptionActive: boolean;
  trackingInterval: number;
}

const TRACKER_TYPES = {
  'tractive': 'Tractive GPS',
  'minifinder_rex': 'MiniFinder Rex',
  'tracker_artemis': 'Tracker Artemis',
  'garmin_alpha': 'Garmin Alpha',
  'easyhunt_etrack': 'EasyHunt eTrack Pro'
};

export default function DogTrackingDemo() {
  const [isAddingTracker, setIsAddingTracker] = useState(false);
  const [testHuntId, setTestHuntId] = useState<number | null>(null);
  const [testResults, setTestResults] = useState<any>(null);
  const [isCreatingData, setIsCreatingData] = useState(false);
  const [isTestingProximity, setIsTestingProximity] = useState(false);
  const [isTestingGame, setIsTestingGame] = useState(false);
  const [newTracker, setNewTracker] = useState({
    dogName: '',
    breed: '',
    trackerType: '',
    trackerId: '',
    trackerModel: ''
  });

  const queryClient = useQueryClient();

  // Test functions
  const createTestData = async () => {
    setIsCreatingData(true);
    try {
      const response = await fetch('/api/test/create-dog-tracking-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const result = await response.json();
      setTestHuntId(result.huntId);
      setTestResults(result);
      console.log('Test data created:', result);
    } catch (error) {
      console.error('Error creating test data:', error);
    } finally {
      setIsCreatingData(false);
    }
  };

  const testProximityAlerts = async () => {
    if (!testHuntId) return;
    setIsTestingProximity(true);
    try {
      const response = await fetch(`/api/test/check-proximity/${testHuntId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const result = await response.json();
      setTestResults(result);
      console.log('Proximity test result:', result);
    } catch (error) {
      console.error('Error testing proximity:', error);
    } finally {
      setIsTestingProximity(false);
    }
  };

  const testGameDetection = async () => {
    if (!testHuntId) return;
    setIsTestingGame(true);
    try {
      const response = await fetch('/api/test/detect-game-contact/1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ huntId: testHuntId })
      });
      const result = await response.json();
      setTestResults(result);
      console.log('Game detection test result:', result);
    } catch (error) {
      console.error('Error testing game detection:', error);
    } finally {
      setIsTestingGame(false);
    }
  };

  const viewHuntDogs = async () => {
    if (!testHuntId) return;
    try {
      const response = await fetch(`/api/hunts/${testHuntId}/dogs`);
      const dogs = await response.json();
      setTestResults({ huntDogs: dogs });
      console.log('Hunt dogs:', dogs);
    } catch (error) {
      console.error('Error fetching hunt dogs:', error);
    }
  };

  const queryClient = useQueryClient();

  // Fetch dog trackers
  const { data: trackers = [], isLoading } = useQuery<DogTracker[]>({
    queryKey: ['/api/dog-trackers']
  });

  // Add tracker mutation
  const addTrackerMutation = useMutation({
    mutationFn: async (tracker: any) => {
      const response = await fetch('/api/dog-trackers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tracker)
      });
      if (!response.ok) throw new Error('Failed to add tracker');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers'] });
      setIsAddingTracker(false);
      setNewTracker({
        dogName: '',
        breed: '',
        trackerType: '',
        trackerId: '',
        trackerModel: ''
      });
    }
  });

  // Send command mutation
  const sendCommandMutation = useMutation({
    mutationFn: async ({ trackerId, command }: { trackerId: number; command: string }) => {
      const response = await fetch(`/api/dog-trackers/${trackerId}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: command, duration: 10 })
      });
      if (!response.ok) throw new Error('Failed to send command');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers'] });
    }
  });

  const handleAddTracker = () => {
    if (newTracker.dogName && newTracker.trackerType && newTracker.trackerId) {
      addTrackerMutation.mutate(newTracker);
    }
  };

  const getBatteryColor = (level: number) => {
    if (level > 50) return 'text-green-600';
    if (level > 20) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSignalColor = (strength?: number) => {
    if (!strength) return 'text-gray-400';
    if (strength > 70) return 'text-green-600';
    if (strength > 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Laddar hundspårning...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">🐕 Svenska GPS-hundhalsband</h1>
          <p className="text-gray-600">Håll koll på dina jakthundar med de populäraste svenska GPS-systemen</p>
        </div>
        <Button onClick={() => setIsAddingTracker(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Lägg till hund
        </Button>
      </div>

      {/* Market Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Svenska GPS-hundhalsband - Marknadsledare</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold text-green-600">Tractive GPS</h3>
              <p className="text-sm text-gray-600">API tillgänglig • Live-tracking • LED/Buzzer kontroll</p>
              <Badge variant="outline" className="mt-2">Redo för integration</Badge>
            </div>
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold text-blue-600">MiniFinder Rex</h3>
              <p className="text-sm text-gray-600">Officiell API • Skalldetektering • Temperaturmätning</p>
              <Badge variant="outline" className="mt-2">Officiell support</Badge>
            </div>
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold text-orange-600">Tracker Artemis</h3>
              <p className="text-sm text-gray-600">Populärast i Sverige • Skallräknare • Ljudinspelning</p>
              <Badge variant="secondary" className="mt-2">Väntar på API</Badge>
            </div>
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold text-purple-600">Garmin Alpha</h3>
              <p className="text-sm text-gray-600">Premium kvalitet • Lång räckvidd • Lokal radio</p>
              <Badge variant="secondary" className="mt-2">Hårdvaruintegration</Badge>
            </div>
            <div className="p-4 border rounded-lg">
              <h3 className="font-semibold text-indigo-600">EasyHunt eTrack Pro</h3>
              <p className="text-sm text-gray-600">Induktionsladdning • Skalldetektering • Robust design</p>
              <Badge variant="secondary" className="mt-2">Väntar på dokumentation</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Tracker Form */}
      {isAddingTracker && (
        <Card>
          <CardHeader>
            <CardTitle>Lägg till ny GPS-hund</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dogName">Hundens namn *</Label>
                <Input
                  id="dogName"
                  value={newTracker.dogName}
                  onChange={(e) => setNewTracker({...newTracker, dogName: e.target.value})}
                  placeholder="t.ex. Bella"
                />
              </div>
              <div>
                <Label htmlFor="breed">Ras</Label>
                <Input
                  id="breed"
                  value={newTracker.breed}
                  onChange={(e) => setNewTracker({...newTracker, breed: e.target.value})}
                  placeholder="t.ex. Tysk jaktterrier"
                />
              </div>
              <div>
                <Label htmlFor="trackerType">GPS-system *</Label>
                <Select value={newTracker.trackerType} onValueChange={(value) => setNewTracker({...newTracker, trackerType: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj GPS-system" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(TRACKER_TYPES).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="trackerId">Enhets-ID *</Label>
                <Input
                  id="trackerId"
                  value={newTracker.trackerId}
                  onChange={(e) => setNewTracker({...newTracker, trackerId: e.target.value})}
                  placeholder="t.ex. TRV123456789"
                />
              </div>
              <div>
                <Label htmlFor="trackerModel">Modell</Label>
                <Input
                  id="trackerModel"
                  value={newTracker.trackerModel}
                  onChange={(e) => setNewTracker({...newTracker, trackerModel: e.target.value})}
                  placeholder="t.ex. Rex v4, Alpha 300i"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAddTracker} disabled={addTrackerMutation.isPending}>
                {addTrackerMutation.isPending ? 'Lägger till...' : 'Lägg till hund'}
              </Button>
              <Button variant="outline" onClick={() => setIsAddingTracker(false)}>
                Avbryt
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Active Trackers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {trackers.map((tracker) => (
          <Card key={tracker.id} className="relative">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  🐕 {tracker.dogName}
                  {tracker.isActive && <Badge variant="outline" className="text-green-600">Aktiv</Badge>}
                </CardTitle>
                <div className="flex items-center gap-1">
                  <Battery className={`h-4 w-4 ${getBatteryColor(tracker.batteryLevel)}`} />
                  <span className={`text-sm font-semibold ${getBatteryColor(tracker.batteryLevel)}`}>
                    {tracker.batteryLevel}%
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Ras:</span>
                  <span>{tracker.breed || 'Okänd'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">GPS-system:</span>
                  <span>{TRACKER_TYPES[tracker.trackerType as keyof typeof TRACKER_TYPES]}</span>
                </div>
                {tracker.trackerModel && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Modell:</span>
                    <span>{tracker.trackerModel}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Abonnemang:</span>
                  <Badge variant={tracker.subscriptionActive ? "default" : "destructive"}>
                    {tracker.subscriptionActive ? 'Aktivt' : 'Inaktivt'}
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Signal className={`h-3 w-3 ${getSignalColor(tracker.signalStrength)}`} />
                    Signal:
                  </span>
                  <span>{tracker.signalStrength || '--'}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Volume2 className="h-3 w-3" />
                    Skall idag:
                  </span>
                  <span className="font-semibold">{tracker.barkCounter}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Uppdatering:
                  </span>
                  <span>{tracker.trackingInterval}s</span>
                </div>
                {tracker.lastSeen && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Senast sedd:
                    </span>
                    <span>{new Date(tracker.lastSeen).toLocaleTimeString('sv-SE')}</span>
                  </div>
                )}
              </div>

              <Separator />

              {/* Control Buttons */}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={tracker.ledStatus ? "default" : "outline"}
                  onClick={() => sendCommandMutation.mutate({
                    trackerId: tracker.id,
                    command: tracker.ledStatus ? 'led_off' : 'led_on'
                  })}
                  disabled={sendCommandMutation.isPending}
                  className="flex-1"
                >
                  <Lightbulb className="h-3 w-3 mr-1" />
                  LED
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => sendCommandMutation.mutate({
                    trackerId: tracker.id,
                    command: 'buzzer_on'
                  })}
                  disabled={sendCommandMutation.isPending}
                  className="flex-1"
                >
                  <Volume2 className="h-3 w-3 mr-1" />
                  Signal
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => sendCommandMutation.mutate({
                    trackerId: tracker.id,
                    command: 'locate'
                  })}
                  disabled={sendCommandMutation.isPending}
                  className="flex-1"
                >
                  <MapPin className="h-3 w-3 mr-1" />
                  Lokalisera
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {trackers.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <div className="text-6xl mb-4">🐕</div>
            <h3 className="text-xl font-semibold mb-2">Inga GPS-hundar registrerade</h3>
            <p className="text-gray-600 mb-4">
              Lägg till din första GPS-hund för att börja spåra position och aktivitet
            </p>
            <Button onClick={() => setIsAddingTracker(true)}>
              Lägg till första hunden
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Advanced Features Overview */}
      <Card>
        <CardHeader>
          <CardTitle>🚀 Avancerade funktioner - Hundspårning 2.0</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg bg-green-50">
              <h4 className="font-semibold text-green-800 mb-2">🔍 Universell hundsynlighet</h4>
              <p className="text-sm text-green-700">
                Alla jägare ser alla aktiva hundar i jakten - även hundar från andra hundförare. 
                Kritiskt för säkerhet och koordinering.
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-red-50">
              <h4 className="font-semibold text-red-800 mb-2">⚠️ Säkerhetslarm</h4>
              <p className="text-sm text-red-700">
                Automatiska varningar när hundar kommer för nära skyttar (&lt;50m = kritisk varning). 
                Förhindrar jaktolyckorna.
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-blue-50">
              <h4 className="font-semibold text-blue-800 mb-2">🎯 AI-viltstötsdetektering</h4>
              <p className="text-sm text-blue-700">
                Analyserar hundaktivitet automatiskt - hastighet, riktningsändringar, skall. 
                Upptäcker viltkontakt med tillförlitlighetspoäng.
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-purple-50">
              <h4 className="font-semibold text-purple-800 mb-2">📍 Realtidsspår</h4>
              <p className="text-sm text-purple-700">
                GPS-spår visas live på mobila jaktkartor med färgkodning baserat på hundroll 
                (spår=orange, drev=blå, stånd=röd).
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-yellow-50">
              <h4 className="font-semibold text-yellow-800 mb-2">🔗 Multi-märkesintegration</h4>
              <p className="text-sm text-yellow-700">
                Stöd för Sveriges populäraste GPS-system med enhetligt gränssnitt. 
                Fungerar oavsett vilken tillverkare jägarna använder.
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-indigo-50">
              <h4 className="font-semibold text-indigo-800 mb-2">📱 Mobil koordinering</h4>
              <p className="text-sm text-indigo-700">
                Alla funktioner optimerade för mobila jaktsituationer med snabb åtkomst 
                till LED/buzzer-kontroller för att hitta hundar.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Technical Information */}
      <Card>
        <CardHeader>
          <CardTitle>Teknisk information - Svenska GPS-hundhalsband</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2">API-kompatibilitet</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>✅ <strong>Tractive:</strong> Reverse-engineered GraphQL API</li>
                <li>✅ <strong>MiniFinder Rex:</strong> Officiell REST API v2</li>
                <li>⏳ <strong>Tracker Artemis:</strong> Väntar på API-dokumentation</li>
                <li>🔧 <strong>Garmin Alpha:</strong> Kräver hårdvaruintegration</li>
                <li>📧 <strong>EasyHunt eTrack:</strong> Kontakt med tillverkare</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Funktioner per system</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li><strong>GPS-tracking:</strong> Alla system</li>
                <li><strong>LED-kontroll:</strong> Tractive, MiniFinder, Artemis</li>
                <li><strong>Buzzer/Signal:</strong> Tractive, MiniFinder, Alpha</li>
                <li><strong>Skalldetektering:</strong> MiniFinder Rex, EasyHunt</li>
                <li><strong>Temperaturmätning:</strong> MiniFinder Rex</li>
                <li><strong>Ljudinspelning:</strong> Tracker Artemis</li>
              </ul>
            </div>
          </div>
          
          <Separator />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2">Säkerhetsfunktioner</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li><strong>Närhetslarm:</strong> &lt;50m = kritisk, &lt;100m = hög varning</li>
                <li><strong>Realtidsövervakning:</strong> 15-sekunders uppdateringar</li>
                <li><strong>Universell synlighet:</strong> Alla hundar synliga för alla jägare</li>
                <li><strong>Automatisk detektering:</strong> AI-analys av aktivitetsmönster</li>
                <li><strong>Varningssystem:</strong> Ljudsignaler och vibrerande varningar</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">AI-funktioner</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li><strong>Viltkontaktanalys:</strong> Hastighet, riktning, skallmönster</li>
                <li><strong>Artprediktion:</strong> Älg, rådjur, vildsvin baserat på jaktbeteende</li>
                <li><strong>Tillförlitlighet:</strong> 0-100% säkerhetsskala för detekteringar</li>
                <li><strong>Beteendeklassificering:</strong> Spår, stånd, drev, vila automatiskt</li>
                <li><strong>Prediktiv analys:</strong> Batteritid och underhållsvarningar</li>
              </ul>
            </div>
          </div>
          
          <div className="bg-green-50 p-4 rounded-lg">
            <h4 className="font-semibold text-green-800 mb-2">🎯 Produktion redo</h4>
            <p className="text-sm text-green-700">
              Komplett hundspårningssystem klart för svensk mobil jaktapplikation. Inkluderar 
              säkerhetslarm, AI-viltstötsdetektering, universell hundsynlighet, realtidsspår, 
              och integration med marknadens ledande GPS-system. Systemet är optimerat för 
              mobila jaktsituationer med snabb respons och låg batteriförbrukning.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Live Testing Section */}
      <Card>
        <CardHeader>
          <CardTitle>🧪 Live-testning av avancerade funktioner</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button 
              onClick={createTestData}
              disabled={isCreatingData}
              className="h-12"
            >
              {isCreatingData ? "Skapar testdata..." : "🔧 Skapa testdata"}
            </Button>
            
            <Button 
              onClick={testProximityAlerts}
              disabled={!testHuntId || isTestingProximity}
              variant="outline"
              className="h-12"
            >
              {isTestingProximity ? "Testar..." : "⚠️ Testa säkerhetslarm"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button 
              onClick={testGameDetection}
              disabled={!testHuntId || isTestingGame}
              variant="outline"
              className="h-12"
            >
              {isTestingGame ? "Analyserar..." : "🎯 Testa AI-viltstötsdetektering"}
            </Button>
            
            <Button 
              onClick={viewHuntDogs}
              disabled={!testHuntId}
              variant="outline"
              className="h-12"
            >
              👀 Visa alla hundar i jakten
            </Button>
          </div>

          {testResults && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold mb-2">Testresultat:</h4>
              <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                {JSON.stringify(testResults, null, 2)}
              </pre>
            </div>
          )}

          {testHuntId && (
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">📊 Aktiv testjakt</h4>
              <p className="text-sm text-blue-700 mb-2">
                Test-hunt ID: <strong>{testHuntId}</strong>
              </p>
              <p className="text-sm text-blue-600">
                3 hundar aktiva: Bella (Jämthund, spårning), Rex (Norsk Elghund, drev), 
                Thor (Smålandsstövare, stånd) med realtids GPS-positioner och aktivitetsanalys.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}