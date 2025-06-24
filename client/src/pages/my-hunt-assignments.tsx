import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Calendar, Users, Radio, Clock, Target } from "lucide-react";
import { format } from "date-fns";
import { sv } from "date-fns/locale";

interface HuntAssignment {
  id: number;
  title: string;
  description: string;
  huntDate: string;
  huntEndDate?: string;
  propertyName: string;
  huntLeaderName: string;
  huntLeaderPhone?: string;
  huntLeaderEmail?: string;
  assignedStands: Array<{
    standName: string;
    description: string;
    day?: number;
  }>;
  radioType?: string;
  radioFrequency?: string;
  status: 'pending' | 'accepted' | 'declined';
  rsvpDeadline?: string;
}

export default function MyHuntAssignments() {
  const { data: assignments, isLoading } = useQuery({
    queryKey: ["/api/my-hunt-assignments"],
  });

  const [selectedAssignment, setSelectedAssignment] = useState<HuntAssignment | null>(null);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'declined': return 'bg-red-100 text-red-800';
      default: return 'bg-yellow-100 text-yellow-800';
    }
  };

  const calculateHuntDays = (startDate: string, endDate?: string) => {
    if (!endDate || startDate === endDate) return 1;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-gray-500">Laddar dina jakttilldelningar...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Mina jakttilldelningar</h1>
        <p className="text-gray-600">Här ser du dina tilldelade pass och jaktinformation</p>
      </div>

      {!assignments || assignments.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Inga jakttilldelningar</h3>
            <p className="text-gray-500">Du har inga kommande jakttilldelningar för tillfället.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Lista över tilldelningar */}
          <div className="space-y-4">
            {assignments.map((assignment: HuntAssignment) => {
              const huntDays = calculateHuntDays(assignment.huntDate, assignment.huntEndDate);
              const isMultiDay = huntDays > 1;
              
              return (
                <Card 
                  key={assignment.id} 
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    selectedAssignment?.id === assignment.id ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() => setSelectedAssignment(assignment)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{assignment.title}</CardTitle>
                        <p className="text-sm text-gray-600 mt-1">{assignment.propertyName}</p>
                      </div>
                      <Badge className={getStatusColor(assignment.status)}>
                        {assignment.status === 'pending' ? 'Väntar svar' : 
                         assignment.status === 'accepted' ? 'Accepterad' : 'Avböjd'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="h-4 w-4" />
                        {isMultiDay ? (
                          <span>
                            {format(new Date(assignment.huntDate), 'dd MMM', { locale: sv })} - {' '}
                            {format(new Date(assignment.huntEndDate!), 'dd MMM yyyy', { locale: sv })}
                            <span className="ml-2 text-blue-600">({huntDays} dagar)</span>
                          </span>
                        ) : (
                          format(new Date(assignment.huntDate), 'dd MMM yyyy', { locale: sv })
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="h-4 w-4" />
                        <span>Jaktledare: {assignment.huntLeaderName}</span>
                      </div>

                      {assignment.assignedStands && assignment.assignedStands.length > 0 && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin className="h-4 w-4" />
                          <span>
                            {assignment.assignedStands.length} pass tilldelade
                            {isMultiDay && (
                              <span className="ml-1 text-blue-600">
                                (fördelas över {huntDays} dagar)
                              </span>
                            )}
                          </span>
                        </div>
                      )}

                      {assignment.rsvpDeadline && assignment.status === 'pending' && (
                        <div className="flex items-center gap-2 text-sm text-orange-600">
                          <Clock className="h-4 w-4" />
                          <span>
                            Svara senast: {format(new Date(assignment.rsvpDeadline), 'dd MMM yyyy', { locale: sv })}
                          </span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Detaljvy */}
          {selectedAssignment && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    {selectedAssignment.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedAssignment.description && (
                    <div>
                      <h4 className="font-medium mb-2">Beskrivning</h4>
                      <p className="text-sm text-gray-600">{selectedAssignment.description}</p>
                    </div>
                  )}

                  <div>
                    <h4 className="font-medium mb-2">Jaktledare</h4>
                    <div className="space-y-1 text-sm">
                      <p><strong>Namn:</strong> {selectedAssignment.huntLeaderName}</p>
                      {selectedAssignment.huntLeaderPhone && (
                        <p><strong>Telefon:</strong> {selectedAssignment.huntLeaderPhone}</p>
                      )}
                      {selectedAssignment.huntLeaderEmail && (
                        <p><strong>E-post:</strong> {selectedAssignment.huntLeaderEmail}</p>
                      )}
                    </div>
                  </div>

                  {selectedAssignment.radioType && selectedAssignment.radioType !== 'ingen' && (
                    <div>
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <Radio className="h-4 w-4" />
                        Radiokommunikation
                      </h4>
                      <div className="space-y-1 text-sm">
                        <p><strong>Typ:</strong> {
                          selectedAssignment.radioType === 'öppen_kanal' ? 'Öppen kanal' : 
                          selectedAssignment.radioType === 'pilotton' ? 'Pilotton' : 
                          selectedAssignment.radioType
                        }</p>
                        {selectedAssignment.radioFrequency && (
                          <p><strong>Frekvens:</strong> {selectedAssignment.radioFrequency}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedAssignment.assignedStands && selectedAssignment.assignedStands.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Tilldelade pass
                      </h4>
                      
                      {calculateHuntDays(selectedAssignment.huntDate, selectedAssignment.huntEndDate) > 1 ? (
                        // Multi-day layout
                        <div className="space-y-3">
                          {Array.from({length: calculateHuntDays(selectedAssignment.huntDate, selectedAssignment.huntEndDate)}, (_, dayIndex) => {
                            const day = dayIndex + 1;
                            const dayStands = selectedAssignment.assignedStands.filter(s => s.day === day || (!s.day && day === 1));
                            
                            return (
                              <div key={day} className="border rounded p-3 bg-gray-50">
                                <h5 className="font-medium text-sm mb-2">Dag {day}</h5>
                                {dayStands.length === 0 ? (
                                  <p className="text-xs text-gray-500 italic">Inga pass tilldelade ännu</p>
                                ) : (
                                  <div className="space-y-1">
                                    {dayStands.map((stand, index) => (
                                      <div key={index} className="flex items-center gap-2 text-sm">
                                        <Badge variant="outline" className="text-xs">
                                          {stand.standName || stand.description}
                                        </Badge>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        // Single day layout
                        <div className="flex flex-wrap gap-2">
                          {selectedAssignment.assignedStands.map((stand, index) => (
                            <Badge key={index} variant="outline">
                              {stand.standName || stand.description}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {selectedAssignment.status === 'pending' && (
                    <div className="flex gap-2 pt-4 border-t">
                      <Button className="flex-1">Acceptera</Button>
                      <Button variant="outline" className="flex-1">Avböj</Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}