import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import { 
  Calendar, 
  Clock, 
  Users, 
  MapPin, 
  Camera, 
  Target, 
  Map as MapIcon,
  User,
  BookOpen,
  Trophy,
  Eye,
  MessageSquare,
  Heart,
  PawPrint,
  Thermometer,
  Wind,
  ArrowLeft
} from "lucide-react";

interface HuntJournalData {
  invitation: {
    id: number;
    title: string;
    description?: string;
    huntDate: string;
    huntEndDate?: string;
    huntTime?: string;
    property: {
      name: string;
      location?: string;
    };
    recipients: Array<{
      id: number;
      name: string;
      email: string;
      phone?: string;
      role: string;
      status: string;
      assignedStands?: string[];
    }>;
  };
  hunts: Array<{
    id: number;
    userId: string;
    userName: string;
    species: string;
    animalType?: string;
    huntDate: string;
    huntTime?: string;
    location: string;
    pass?: string;
    latitude?: number;
    longitude?: number;
    shotLatitude?: number;
    shotLongitude?: number;
    shootingDistance?: number;
    shotsFired: number;
    weapon?: string;
    ammunitionType?: string;
    animalAge?: number;
    animalWeight?: number;
    hitLocation?: number;
    notes?: string;
    dogName?: string;
    dogOwner?: string;
    dogBreed?: string;
    dogAge?: number;
    dogRole?: string;
    weatherTemp?: number;
    weatherDescription?: string;
    weatherWindSpeed?: number;
    weatherWindDirection?: number;
    weatherHumidity?: number;
    weatherPressure?: number;
    images: Array<{
      id: number;
      imageUrl: string;
      caption?: string;
      isPrimary: boolean;
    }>;
    likes: number;
    comments: Array<{
      id: number;
      userId: string;
      userName: string;
      content: string;
      createdAt: string;
    }>;
  }>;
  wildlifeObservations: Array<{
    id: number;
    userId: string;
    userName: string;
    species: string;
    count: number;
    action: string;
    location: string;
    latitude?: number;
    longitude?: number;
    timestamp: string;
    notes?: string;
  }>;
  statistics: {
    totalParticipants: number;
    totalShots: number;
    totalKills: number;
    totalObservations: number;
    speciesBreakdown: Array<{
      species: string;
      kills: number;
      observations: number;
    }>;
    passActivity: Array<{
      passName: string;
      hunterName: string;
      activity: number;
    }>;
  };
}

export default function HuntJournal() {
  const [match, params] = useRoute("/hunt-journal/:id");
  const id = params?.id;

  const { data: journalData, isLoading, error } = useQuery<HuntJournalData>({
    queryKey: [`/api/hunt-journal/${id}`],
    enabled: !!id,
  });

  const { data: huntInvitationsBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-invitations-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  if (isLoading) {
    return (
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: huntInvitationsBackground?.imageUrl ? `url(${huntInvitationsBackground.imageUrl})` : 'none',
          backgroundColor: '#f0eddf',
          backgroundSize: '100vw auto',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 bg-sage/90"></div>
        <div className="relative z-10">
          <Navigation />
          <div className="max-w-6xl mx-auto p-4">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-lg h-32"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !journalData) {
    return (
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: huntInvitationsBackground?.imageUrl ? `url(${huntInvitationsBackground.imageUrl})` : 'none',
          backgroundColor: '#f0eddf',
          backgroundSize: '100vw auto',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="absolute inset-0 bg-sage/90"></div>
        <div className="relative z-10">
          <Navigation />
          <div className="max-w-6xl mx-auto p-4">
            <Card className="text-center py-12">
              <CardContent>
                <BookOpen className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Jaktjournal hittades inte</h3>
                <p className="text-gray-600 mb-4">
                  Kunde inte hitta jaktjournalen för denna jakt. Den kanske inte har slutförts än.
                </p>
                <Button onClick={() => window.history.back()}>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Tillbaka
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const { invitation, hunts, wildlifeObservations, statistics } = journalData;

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: huntInvitationsBackground?.imageUrl ? `url(${huntInvitationsBackground.imageUrl})` : 'none',
        backgroundColor: '#f0eddf',
        backgroundSize: '100vw auto',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
            {/* Header */}
            <div className="mb-6">
              <BackButton text="Tillbaka till Jaktinbjudningar" href="/hunt-invitations" />
              <div className="flex items-center gap-4 mt-4">
                <BookOpen className="h-8 w-8 text-orange-500" />
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">Jaktjournal</h1>
                  <p className="text-gray-600 mt-1">{invitation.title}</p>
                </div>
              </div>
            </div>

            {/* Hunt Overview */}
            <Card className="bg-white/90">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Trophy className="h-6 w-6 text-orange-500" />
                  Jaktsammanfattning
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-500">{statistics.totalParticipants}</div>
                    <div className="text-sm text-gray-600">Deltagare</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{statistics.totalKills}</div>
                    <div className="text-sm text-gray-600">Fällt vilt</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{statistics.totalObservations}</div>
                    <div className="text-sm text-gray-600">Observationer</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-600">{statistics.totalShots}</div>
                    <div className="text-sm text-gray-600">Totalt skott</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div>
                    <div className="flex items-center gap-2 text-gray-600 mb-2">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {new Date(invitation.huntDate).toLocaleDateString('sv-SE')}
                        {invitation.huntEndDate && 
                          ` - ${new Date(invitation.huntEndDate).toLocaleDateString('sv-SE')}`
                        }
                        {invitation.huntTime && ` kl. ${invitation.huntTime}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="h-4 w-4" />
                      <span>{invitation.property.name}</span>
                    </div>
                  </div>
                  <div>
                    {invitation.description && (
                      <p className="text-gray-700">{invitation.description}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs for different sections */}
            <Tabs defaultValue="participants" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="participants">Deltagare</TabsTrigger>
                <TabsTrigger value="hunts">Jaktminnen</TabsTrigger>
                <TabsTrigger value="observations">Observationer</TabsTrigger>
                <TabsTrigger value="statistics">Statistik</TabsTrigger>
                <TabsTrigger value="gallery">Bildgalleri</TabsTrigger>
              </TabsList>

              {/* Participants Tab */}
              <TabsContent value="participants" className="space-y-4">
                <Card className="bg-white/90">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <Users className="h-6 w-6 text-blue-500" />
                      Deltagare ({invitation.recipients.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {invitation.recipients.map((participant) => (
                        <div key={participant.id} className="border rounded-lg p-4 bg-white">
                          <div className="flex items-center gap-3 mb-2">
                            <User className="h-8 w-8 text-gray-400" />
                            <div>
                              <h4 className="font-semibold text-gray-900">{participant.name}</h4>
                              <p className="text-sm text-gray-600">{participant.role}</p>
                            </div>
                          </div>
                          
                          <div className="space-y-1 text-sm">
                            <div className="flex items-center gap-2">
                              <Badge 
                                variant={participant.status === 'accepted' || participant.status === 'yes' ? 'default' : 'secondary'}
                                className={participant.status === 'accepted' || participant.status === 'yes' ? 'bg-green-100 text-green-800' : ''}
                              >
                                {participant.status === 'accepted' || participant.status === 'yes' ? 'Accepterade' : 
                                 participant.status === 'declined' || participant.status === 'no' ? 'Nekade' : 'Inget svar'}
                              </Badge>
                            </div>
                            
                            {participant.assignedStands && participant.assignedStands.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-gray-500 mb-1">Tilldelade pass:</p>
                                <div className="flex flex-wrap gap-1">
                                  {participant.assignedStands.map((stand, index) => (
                                    <Badge key={index} variant="outline" className="text-xs">
                                      {stand}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Hunts Tab */}
              <TabsContent value="hunts" className="space-y-4">
                <Card className="bg-white/90">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <Target className="h-6 w-6 text-green-500" />
                      Jaktminnen ({hunts.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {hunts.length > 0 ? (
                      <div className="space-y-6">
                        {hunts.map((hunt) => (
                          <div key={hunt.id} className="border rounded-lg p-6 bg-white">
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <h4 className="text-lg font-semibold text-gray-900">
                                  {hunt.species} {hunt.animalType && `(${hunt.animalType})`}
                                </h4>
                                <p className="text-sm text-gray-600">av {hunt.userName}</p>
                              </div>
                              <Badge className="bg-green-100 text-green-800">
                                Fällt
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div className="space-y-2 text-sm">
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Calendar className="h-4 w-4" />
                                  <span>{new Date(hunt.huntDate).toLocaleDateString('sv-SE')}</span>
                                  {hunt.huntTime && <span>kl. {hunt.huntTime}</span>}
                                </div>
                                <div className="flex items-center gap-2 text-gray-600">
                                  <MapPin className="h-4 w-4" />
                                  <span>{hunt.location}</span>
                                  {hunt.pass && <span>({hunt.pass})</span>}
                                </div>
                                {hunt.shootingDistance && (
                                  <div className="flex items-center gap-2 text-gray-600">
                                    <Target className="h-4 w-4" />
                                    <span>{hunt.shootingDistance}m skjutavstånd</span>
                                  </div>
                                )}
                              </div>
                              
                              <div className="space-y-2 text-sm">
                                {hunt.weapon && (
                                  <div className="text-gray-600">
                                    <strong>Vapen:</strong> {hunt.weapon}
                                  </div>
                                )}
                                {hunt.animalWeight && (
                                  <div className="text-gray-600">
                                    <strong>Vikt:</strong> {hunt.animalWeight} kg
                                  </div>
                                )}
                                {hunt.shotsFired && (
                                  <div className="text-gray-600">
                                    <strong>Skott:</strong> {hunt.shotsFired}
                                  </div>
                                )}
                              </div>
                            </div>

                            {hunt.dogName && (
                              <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 p-3 bg-gray-50 rounded-lg">
                                <PawPrint className="h-4 w-4" />
                                <span>
                                  <strong>Hund:</strong> {hunt.dogName} ({hunt.dogBreed})
                                  {hunt.dogOwner && ` - ${hunt.dogOwner}`}
                                  {hunt.dogRole && ` - ${hunt.dogRole}`}
                                </span>
                              </div>
                            )}

                            {(hunt.weatherTemp || hunt.weatherDescription) && (
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-4 p-3 bg-blue-50 rounded-lg">
                                <Thermometer className="h-4 w-4" />
                                <span>
                                  {hunt.weatherTemp && `${hunt.weatherTemp}°C`}
                                  {hunt.weatherDescription && ` - ${hunt.weatherDescription}`}
                                  {hunt.weatherWindSpeed && (
                                    <span className="ml-2">
                                      <Wind className="h-4 w-4 inline mr-1" />
                                      {hunt.weatherWindSpeed} m/s
                                    </span>
                                  )}
                                </span>
                              </div>
                            )}

                            {hunt.notes && (
                              <div className="mb-4">
                                <h5 className="font-semibold text-gray-900 mb-2">Anteckningar</h5>
                                <p className="text-gray-700 text-sm">{hunt.notes}</p>
                              </div>
                            )}

                            {hunt.images.length > 0 && (
                              <div className="mb-4">
                                <h5 className="font-semibold text-gray-900 mb-2">Bilder</h5>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                                  {hunt.images.map((image) => (
                                    <div key={image.id} className="relative">
                                      <img 
                                        src={image.imageUrl} 
                                        alt={image.caption || 'Jaktbild'}
                                        className="w-full h-24 object-cover rounded-lg"
                                      />
                                      {image.isPrimary && (
                                        <Badge className="absolute top-1 left-1 text-xs">
                                          Huvudbild
                                        </Badge>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <div className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                <span>{hunt.likes} gillningar</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <MessageSquare className="h-4 w-4" />
                                <span>{hunt.comments.length} kommentarer</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Target className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                        <p>Inget vilt fälldes under denna jakt</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Observations Tab */}
              <TabsContent value="observations" className="space-y-4">
                <Card className="bg-white/90">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <Eye className="h-6 w-6 text-blue-500" />
                      Viltobservationer ({wildlifeObservations.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {wildlifeObservations.length > 0 ? (
                      <div className="space-y-4">
                        {wildlifeObservations.map((observation) => (
                          <div key={observation.id} className="border rounded-lg p-4 bg-white">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-semibold text-gray-900">
                                  {observation.count} {observation.species}
                                </h4>
                                <p className="text-sm text-gray-600">av {observation.userName}</p>
                              </div>
                              <Badge variant="outline" className="text-blue-600 border-blue-600">
                                {observation.action}
                              </Badge>
                            </div>
                            
                            <div className="space-y-1 text-sm text-gray-600">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                <span>{new Date(observation.timestamp).toLocaleString('sv-SE')}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4" />
                                <span>{observation.location}</span>
                              </div>
                            </div>

                            {observation.notes && (
                              <p className="text-sm text-gray-700 mt-2">{observation.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Eye className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                        <p>Inga viltobservationer registrerades under denna jakt</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Statistics Tab */}
              <TabsContent value="statistics" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="bg-white/90">
                    <CardHeader>
                      <CardTitle>Artfördelning</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {statistics.speciesBreakdown.length > 0 ? (
                        <div className="space-y-3">
                          {statistics.speciesBreakdown.map((species) => (
                            <div key={species.species} className="flex items-center justify-between">
                              <span className="font-medium">{species.species}</span>
                              <div className="flex gap-4 text-sm">
                                <span className="text-green-600">{species.kills} fällt</span>
                                <span className="text-blue-600">{species.observations} observerat</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-center py-4">Ingen aktivitet registrerad</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-white/90">
                    <CardHeader>
                      <CardTitle>Passaktivitet</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {statistics.passActivity.length > 0 ? (
                        <div className="space-y-3">
                          {statistics.passActivity.map((pass) => (
                            <div key={pass.passName} className="flex items-center justify-between">
                              <div>
                                <span className="font-medium">{pass.passName}</span>
                                <p className="text-sm text-gray-600">{pass.hunterName}</p>
                              </div>
                              <div className="text-sm text-gray-600">
                                {pass.activity} aktiviteter
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-center py-4">Ingen passaktivitet registrerad</p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Gallery Tab */}
              <TabsContent value="gallery" className="space-y-4">
                <Card className="bg-white/90">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <Camera className="h-6 w-6 text-purple-500" />
                      Bildgalleri
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {hunts.some(hunt => hunt.images.length > 0) ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {hunts.flatMap(hunt => hunt.images).map((image) => (
                          <div key={image.id} className="relative group cursor-pointer">
                            <img 
                              src={image.imageUrl} 
                              alt={image.caption || 'Jaktbild'}
                              className="w-full h-32 object-cover rounded-lg transition-transform group-hover:scale-105"
                            />
                            {image.caption && (
                              <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-2 rounded-b-lg">
                                {image.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Camera className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                        <p>Inga bilder från denna jakt</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}