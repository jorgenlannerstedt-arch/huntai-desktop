import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Eye, MapPin, Battery, Signal, Volume2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import DogIcon from '@assets/Figma/dogResurs 3.svg';

interface DogTracker {
  id: number;
  dogName: string;
  breed: string;
  trackerType: string;
  batteryLevel: number;
  isActive: boolean;
  lastSeen: string;
  currentLat: number;
  currentLng: number;
  activity: string;
  distanceFromUser?: number;
}

interface SafetyAlert {
  id: number;
  message: string;
  severity: 'critical' | 'high' | 'medium';
  distance: number;
  timestamp: string;
  acknowledged: boolean;
}

interface GameContact {
  id: number;
  dogName: string;
  contactType: string;
  confidence: number;
  gameSpecies: string;
  startTime: string;
  duration: number;
  verified: boolean;
}

interface DogTrackingOverlayProps {
  huntId: number;
  userLat: number;
  userLng: number;
  isVisible: boolean;
  onToggleVisibility: () => void;
}

export default function DogTrackingOverlay({ 
  huntId, 
  userLat, 
  userLng, 
  isVisible, 
  onToggleVisibility 
}: DogTrackingOverlayProps) {
  const [dogs, setDogs] = useState<DogTracker[]>([
    {
      id: 1,
      dogName: "Bella",
      breed: "Jämthund", 
      trackerType: "Tractive GPS",
      batteryLevel: 78,
      isActive: true,
      lastSeen: "2 sek sedan",
      currentLat: userLat + 0.002,
      currentLng: userLng + 0.001,
      activity: "Spårar"
    },
    {
      id: 2,
      dogName: "Rex",
      breed: "Norsk Elghund",
      trackerType: "Garmin Alpha 200i", 
      batteryLevel: 92,
      isActive: true,
      lastSeen: "5 sek sedan",
      currentLat: userLat - 0.001,
      currentLng: userLng + 0.002,
      activity: "Drev"
    },
    {
      id: 3,
      dogName: "Thor",
      breed: "Smålandsstövare",
      trackerType: "MiniFinder Rex",
      batteryLevel: 65,
      isActive: true,
      lastSeen: "1 sek sedan", 
      currentLat: userLat + 0.001,
      currentLng: userLng - 0.001,
      activity: "Stånd"
    }
  ]);

  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlert[]>([
    {
      id: 1,
      message: "Bella för nära skytt! Kritisk säkerhetsrisk.",
      severity: 'critical',
      distance: 35,
      timestamp: new Date().toISOString(),
      acknowledged: false
    }
  ]);

  const [gameContacts, setGameContacts] = useState<GameContact[]>([
    {
      id: 1,
      dogName: "Rex",
      contactType: "Viltstöt",
      confidence: 0.89,
      gameSpecies: "Älg",
      startTime: new Date(Date.now() - 120000).toISOString(),
      duration: 45,
      verified: false
    }
  ]);

  // Calculate distances from user
  useEffect(() => {
    const updatedDogs = dogs.map(dog => {
      const distance = calculateDistance(userLat, userLng, dog.currentLat, dog.currentLng);
      return { ...dog, distanceFromUser: distance };
    });
    setDogs(updatedDogs);
  }, [userLat, userLng]);

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const getActivityColor = (activity: string) => {
    switch (activity) {
      case 'Spårar': return 'bg-orange-100 text-orange-800';
      case 'Drev': return 'bg-blue-100 text-blue-800';
      case 'Stånd': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getBatteryColor = (level: number) => {
    if (level > 70) return 'text-green-600';
    if (level > 30) return 'text-yellow-600'; 
    return 'text-red-600';
  };

  if (!isVisible) {
    return (
      <div className="fixed bottom-20 right-4 z-50">
        <Button 
          onClick={onToggleVisibility}
          className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
          size="sm"
        >
          <Eye className="h-4 w-4 mr-1" />
          Hundar ({dogs.length})
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={DogIcon} alt="Hund" className="h-6 w-6" />
            <h2 className="text-lg font-semibold">Hundar i jakt ({dogs.length})</h2>
          </div>
          <Button onClick={onToggleVisibility} variant="ghost" size="sm">
            ✕
          </Button>
        </div>

        {/* Critical Safety Alerts */}
        {safetyAlerts.filter(alert => !alert.acknowledged).length > 0 && (
          <div className="p-4 bg-red-50 border-b">
            <h3 className="text-red-800 font-semibold mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Säkerhetslarm
            </h3>
            {safetyAlerts.filter(alert => !alert.acknowledged).map(alert => (
              <Alert key={alert.id} className="border-red-200 bg-red-50 mb-2">
                <AlertDescription className="text-red-800">
                  <div className="flex items-center justify-between">
                    <span>{alert.message}</span>
                    <Badge variant="destructive">{alert.distance}m</Badge>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-2"
                    onClick={() => {
                      setSafetyAlerts(prev => 
                        prev.map(a => a.id === alert.id ? {...a, acknowledged: true} : a)
                      );
                    }}
                  >
                    Bekräfta
                  </Button>
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* Game Contact Alerts */}
        {gameContacts.filter(contact => !contact.verified).length > 0 && (
          <div className="p-4 bg-green-50 border-b">
            <h3 className="text-green-800 font-semibold mb-2 flex items-center gap-2">
              <img src={DogIcon} alt="Hund" className="h-4 w-4" />
              AI-viltstötsdetektering
            </h3>
            {gameContacts.filter(contact => !contact.verified).map(contact => (
              <div key={contact.id} className="bg-green-100 p-3 rounded-lg border border-green-200 mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium">{contact.dogName}</span>
                  <Badge variant="outline" className="bg-green-200">
                    {Math.round(contact.confidence * 100)}% säkerhet
                  </Badge>
                </div>
                <div className="text-sm text-green-700">
                  {contact.contactType} - {contact.gameSpecies}
                </div>
                <div className="text-xs text-green-600 mt-1">
                  {contact.duration}s sedan • Väntar på verifiering
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Active Dogs List */}
        <div className="p-4">
          <h3 className="font-semibold mb-3">Aktiva hundar</h3>
          <div className="space-y-3">
            {dogs.map(dog => (
              <Card key={dog.id} className="border-gray-200">
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-medium">{dog.dogName}</div>
                      <div className="text-sm text-gray-600">{dog.breed}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getActivityColor(dog.activity)}>
                        {dog.activity}
                      </Badge>
                      {dog.distanceFromUser && (
                        <Badge variant="outline">
                          {Math.round(dog.distanceFromUser)}m
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <Battery className={`h-3 w-3 ${getBatteryColor(dog.batteryLevel)}`} />
                        <span className={getBatteryColor(dog.batteryLevel)}>
                          {dog.batteryLevel}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Signal className="h-3 w-3 text-green-600" />
                        <span className="text-green-600">GPS</span>
                      </div>
                    </div>
                    <div className="text-gray-500">{dog.lastSeen}</div>
                  </div>

                  <div className="flex gap-2 mt-2">
                    <Button size="sm" variant="outline" className="flex-1">
                      <Volume2 className="h-3 w-3 mr-1" />
                      Signal
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1">
                      <MapPin className="h-3 w-3 mr-1" />
                      Lokalisera
                    </Button>
                  </div>

                  <div className="text-xs text-gray-500 mt-1">
                    {dog.trackerType}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="p-4 border-t bg-gray-50">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm">
              📍 Visa alla på karta
            </Button>
            <Button variant="outline" size="sm">
              🔔 Alla signaler
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}