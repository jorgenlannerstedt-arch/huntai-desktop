import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Activity, MapPin, Eye, Zap } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function AdvancedDogTest() {
  const [testResults, setTestResults] = useState<any>(null);
  const [testHuntId, setTestHuntId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runFullTest = async () => {
    setIsLoading(true);
    try {
      // 1. Create test data
      const createResponse = await fetch('/api/test/create-dog-tracking-data', {
        method: 'POST'
      });
      const createResult = await createResponse.json();
      setTestHuntId(createResult.huntId);
      
      // 2. Check proximity alerts
      await fetch(`/api/test/check-proximity/${createResult.huntId}`, {
        method: 'POST'
      });
      
      // 3. Test game detection
      await fetch('/api/test/detect-game-contact/1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ huntId: createResult.huntId })
      });

      // 4. Get all data
      const [safetyResponse, gameResponse] = await Promise.all([
        fetch(`/api/hunts/${createResult.huntId}/safety-alerts`),
        fetch(`/api/hunts/${createResult.huntId}/game-contacts`)
      ]);

      const safetyAlerts = await safetyResponse.json();
      const gameContacts = await gameResponse.json();

      setTestResults({
        huntId: createResult.huntId,
        trackerIds: createResult.trackers,
        safetyAlerts,
        gameContacts,
        message: createResult.message
      });

    } catch (error) {
      console.error('Test error:', error);
      setTestResults({ error: error.toString() });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🚀 Avancerad hundspårning - Live testresultat
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button 
              onClick={runFullTest}
              disabled={isLoading}
              className="w-full h-12"
            >
              {isLoading ? "Kör fullständig test..." : "🧪 Kör fullständig systemtest"}
            </Button>

            {testResults && (
              <div className="space-y-4">
                {/* Hunt Summary */}
                {testResults.huntId && (
                  <Alert className="border-blue-500 bg-blue-50">
                    <Activity className="h-4 w-4 text-blue-600" />
                    <AlertDescription>
                      <div className="font-semibold text-blue-800 mb-1">
                        Test-jakt skapad: ID {testResults.huntId}
                      </div>
                      <div className="text-sm text-blue-700">
                        3 hundar aktiva med 2 timmars GPS-historik: Bella (Jämthund), Rex (Norsk Elghund), Thor (Smålandsstövare)
                      </div>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Safety Alerts */}
                {testResults.safetyAlerts && testResults.safetyAlerts.length > 0 && (
                  <Card className="border-red-200">
                    <CardHeader>
                      <CardTitle className="text-red-800 flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5" />
                        Säkerhetslarm ({testResults.safetyAlerts.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {testResults.safetyAlerts.map((alert: any, idx: number) => (
                          <div key={idx} className="p-3 bg-red-50 rounded-lg border border-red-200">
                            <div className="flex items-center justify-between mb-2">
                              <Badge 
                                variant={alert.severity === 'critical' ? 'destructive' : 'secondary'}
                                className="uppercase"
                              >
                                {alert.severity}
                              </Badge>
                              <span className="text-sm text-gray-600">
                                {alert.distance ? `${Math.round(alert.distance)}m` : ''}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-red-800 mb-1">
                              {alert.message}
                            </p>
                            <div className="text-xs text-red-600">
                              {new Date(alert.timestamp).toLocaleString('sv-SE')}
                              {alert.acknowledged && (
                                <span className="ml-2 text-green-600">✓ Bekräftad</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Game Contacts */}
                {testResults.gameContacts && testResults.gameContacts.length > 0 && (
                  <Card className="border-green-200">
                    <CardHeader>
                      <CardTitle className="text-green-800 flex items-center gap-2">
                        <Eye className="h-5 w-5" />
                        AI-viltstötsdetektering ({testResults.gameContacts.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {testResults.gameContacts.map((contact: any, idx: number) => (
                          <div key={idx} className="p-3 bg-green-50 rounded-lg border border-green-200">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-green-100">
                                  {contact.contactType}
                                </Badge>
                                <Badge variant="secondary">
                                  {contact.gameSpecies || 'Okänt vilt'}
                                </Badge>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-semibold text-green-800">
                                  {Math.round(contact.confidence * 100)}% säkerhet
                                </div>
                                <div className="text-xs text-gray-600">
                                  {contact.duration}s varaktighet
                                </div>
                              </div>
                            </div>
                            
                            {contact.activityPattern && (
                              <div className="mt-2 text-xs text-green-700 grid grid-cols-2 gap-2">
                                <div>Max hastighet: {contact.activityPattern.maxSpeed?.toFixed(1)} km/h</div>
                                <div>Riktningsändringar: {contact.activityPattern.directionChanges}</div>
                                <div>Skall upptaget: {contact.activityPattern.barkCount}</div>
                                <div>Hastighetsvariaton: {contact.activityPattern.speedVariation?.toFixed(1)}</div>
                              </div>
                            )}
                            
                            <div className="text-xs text-green-600 mt-2">
                              Start: {new Date(contact.startTime).toLocaleString('sv-SE')}
                              {contact.endTime && (
                                <span className="ml-2">
                                  → {new Date(contact.endTime).toLocaleString('sv-SE')}
                                </span>
                              )}
                              {!contact.verified && (
                                <span className="ml-2 text-yellow-600">⏳ Väntar på verifiering</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* System Features Demo */}
                <Card className="border-blue-200">
                  <CardHeader>
                    <CardTitle className="text-blue-800">🎯 Demonstrerade funktioner</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm">✅ Universell hundsynlighet</h4>
                        <p className="text-xs text-gray-600">
                          3 hundar från olika ägare visas för alla jägare i jakten med realtids GPS-positioner
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm">✅ Säkerhetslarm</h4>
                        <p className="text-xs text-gray-600">
                          Automatiska varningar när hundar kommer för nära skyttar (&lt;50m = kritisk)
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm">✅ AI-viltstötsanalys</h4>
                        <p className="text-xs text-gray-600">
                          Intelligenta algoritmer analyserar hundaktivitet och identifierar potentiell viltkontakt
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm">✅ Multi-märkesintegration</h4>
                        <p className="text-xs text-gray-600">
                          Tractive, MiniFinder Rex, och Tracker Artemis GPS-system i samma gränssnitt
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Raw Test Data */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-gray-800">🔧 Teknisk data</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto max-h-64">
                      {JSON.stringify(testResults, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}