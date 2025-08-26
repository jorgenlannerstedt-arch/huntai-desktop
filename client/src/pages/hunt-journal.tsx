import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  ArrowLeft,
  Quote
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
          <div className="max-w-4xl mx-auto p-4">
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
          <div className="max-w-4xl mx-auto p-4">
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

  // Helper functions for article content
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('sv-SE', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getWeatherDescription = (hunt: any) => {
    if (!hunt.weatherTemp && !hunt.weatherDescription) return null;
    let weather = '';
    if (hunt.weatherTemp) weather += `${hunt.weatherTemp}°C`;
    if (hunt.weatherDescription) weather += ` med ${hunt.weatherDescription.toLowerCase()}`;
    if (hunt.weatherWindSpeed) weather += ` och ${hunt.weatherWindSpeed} m/s vind`;
    return weather;
  };

  const getPrimaryImage = (hunt: any) => {
    return hunt.images.find((img: any) => img.isPrimary) || hunt.images[0];
  };

  const getArticleHeadline = () => {
    if (hunts.length === 0) return `Naturupplevelser och Observationer vid ${invitation.property.name}`;
    
    const speciesCount = statistics.speciesBreakdown.filter(s => s.kills > 0).length;
    const totalKills = statistics.totalKills;
    
    if (totalKills === 1) {
      return `Framgångsrik Jakt vid ${invitation.property.name} - ${hunts[0].species} Fälld`;
    } else if (speciesCount === 1) {
      const species = statistics.speciesBreakdown.find(s => s.kills > 0)?.species;
      return `${totalKills} ${species} Fällda vid Framgångsrik Jakt på ${invitation.property.name}`;
    } else {
      return `Framgångsrik Jakt vid ${invitation.property.name} - ${totalKills} Djur Fällda`;
    }
  };

  const getLeadParagraph = () => {
    const huntDates = invitation.huntEndDate ? 
      `${formatDate(invitation.huntDate)} - ${formatDate(invitation.huntEndDate)}` : 
      formatDate(invitation.huntDate);
    
    if (hunts.length === 0) {
      return `Under ${huntDates} genomförde ${statistics.totalParticipants} jägare en jakt vid ${invitation.property.name}. Trots att inget vilt fälldes blev dagen rik på viltobservationer och naturupplevelser.`;
    }

    const primaryHunt = hunts[0];
    const weather = getWeatherDescription(primaryHunt);
    const weatherText = weather ? ` under ${weather}` : '';
    
    return `Under ${huntDates}${weatherText} lyckades ${statistics.totalParticipants} jägare fälla ${statistics.totalKills} djur vid ${invitation.property.name}.`;
  };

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
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Article Header */}
          <div className="mb-8">
            <BackButton text="Tillbaka till Jaktinbjudningar" href="/hunt-invitations" />
            
            <div className="mt-6 mb-8">
              <div className="flex items-center gap-3 mb-4">
                <BookOpen className="h-8 w-8 text-orange-500" />
                <div className="text-sm text-gray-600 font-medium">HuntAi Jaktjournal</div>
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-4">
                {getArticleHeadline()}
              </h1>
              
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-6">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {invitation.huntEndDate ? 
                      `${formatDate(invitation.huntDate)} - ${formatDate(invitation.huntEndDate)}` : 
                      formatDate(invitation.huntDate)
                    }
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>{invitation.property.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  <span>{statistics.totalParticipants} jägare</span>
                </div>
              </div>
            </div>
          </div>

          {/* Article Content */}
          <div className="space-y-8">
            
            {/* Lead Story */}
            <Card className="bg-white/95 border-l-4 border-l-orange-500">
              <CardContent className="p-8">
                <p className="text-lg leading-relaxed text-gray-800 font-medium">
                  {getLeadParagraph()}
                </p>
                {invitation.description && (
                  <p className="text-gray-700 mt-4 italic">
                    "{invitation.description}"
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Main Hunt Stories */}
            {hunts.map((hunt, index) => {
              const primaryImage = getPrimaryImage(hunt);
              const weather = getWeatherDescription(hunt);
              
              return (
                <Card key={hunt.id} className="bg-white/95 overflow-hidden">
                  <CardContent className="p-0">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
                      {/* Hunt Story Text */}
                      <div className="lg:col-span-2 p-8">
                        <div className="flex items-center gap-3 mb-4">
                          <Target className="h-6 w-6 text-orange-500" />
                          <Badge className="bg-green-100 text-green-800 font-semibold">
                            Fällt Vilt #{index + 1}
                          </Badge>
                        </div>
                        
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">
                          {hunt.species} {hunt.animalType && `(${hunt.animalType})`} av {hunt.userName}
                        </h2>
                        
                        <div className="prose prose-lg max-w-none text-gray-700 space-y-4">
                          <p>
                            {hunt.huntTime ? 
                              `Klockan ${hunt.huntTime} den ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}` :
                              `Den ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}`
                            } lyckades {hunt.userName} fälla {hunt.animalType ? `en ${hunt.animalType}` : `en ${hunt.species}`} 
                            {hunt.pass && ` från pass ${hunt.pass}`}
                            {hunt.location && ` vid ${hunt.location}`}.
                            {hunt.shootingDistance && ` Skjutavståndet var ${hunt.shootingDistance} meter`}
                            {hunt.shotsFired && hunt.shotsFired > 1 && ` och det krävdes ${hunt.shotsFired} skott`}.
                          </p>
                          
                          {weather && (
                            <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg text-blue-800">
                              <Thermometer className="h-5 w-5" />
                              <p className="m-0">Väderförhållandena var optimala med {weather}.</p>
                            </div>
                          )}
                          
                          {hunt.weapon && (
                            <p>
                              {hunt.userName} använde en {hunt.weapon}
                              {hunt.ammunitionType && ` med ${hunt.ammunitionType} ammunition`}.
                              {hunt.animalWeight && ` Djuret vägde ${hunt.animalWeight} kg`}
                              {hunt.animalAge && ` och bedömdes vara ${hunt.animalAge} år gammalt`}.
                            </p>
                          )}
                          
                          {hunt.dogName && (
                            <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-lg text-amber-800">
                              <PawPrint className="h-5 w-5 mt-1" />
                              <div className="flex-1">
                                <p className="m-0 font-medium">
                                  Hundförare: {hunt.dogOwner || 'Okänd'}
                                </p>
                                <p className="m-0 text-sm">
                                  Hund: {hunt.dogName} ({hunt.dogBreed})
                                  {hunt.dogRole && ` - ${hunt.dogRole}`}
                                  {hunt.dogAge && `, ${hunt.dogAge} år`}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {hunt.notes && (
                            <blockquote className="border-l-4 border-orange-500 pl-4 italic text-gray-600">
                              "{hunt.notes}"
                              <footer className="text-sm mt-2">— {hunt.userName}</footer>
                            </blockquote>
                          )}
                        </div>
                      </div>
                      
                      {/* Hunt Image */}
                      {primaryImage && (
                        <div className="lg:col-span-1">
                          <img 
                            src={primaryImage.imageUrl} 
                            alt={primaryImage.caption || `${hunt.species} fälld av ${hunt.userName}`}
                            className="w-full h-full object-cover min-h-[300px]"
                          />
                          {primaryImage.caption && (
                            <div className="p-4 bg-gray-50">
                              <p className="text-sm text-gray-600 italic">{primaryImage.caption}</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Wildlife Observations Section */}
            {wildlifeObservations.length > 0 && (
              <Card className="bg-white/95">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-2xl">
                    <Eye className="h-6 w-6 text-blue-500" />
                    Viltobservationer Under Jakten
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <p className="text-lg text-gray-700 mb-6">
                    Förutom de fällda djuren dokumenterade jägargruppen {statistics.totalObservations} andra 
                    viltobservationer, vilket vittnar om områdets rika fauna och biologiska mångfald.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {wildlifeObservations.map((obs) => (
                      <div key={obs.id} className="border rounded-lg p-4 bg-blue-50">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold text-gray-900">
                            {obs.count} {obs.species}
                          </h4>
                          <Badge variant="outline" className="text-blue-600 border-blue-600">
                            {obs.action}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3" />
                            <span>{obs.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            <span>{new Date(obs.timestamp).toLocaleString('sv-SE')}</span>
                          </div>
                          <p className="text-xs italic">av {obs.userName}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Participants & Summary */}
            <Card className="bg-white/95">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl">
                  <Users className="h-6 w-6 text-orange-500" />
                  Jaktgruppen
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8">
                <p className="text-lg text-gray-700 mb-6">
                  Jakten genomfördes av {statistics.totalParticipants} jägare med organiserade ansvarsområden och passfördelning.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {invitation.recipients
                    .filter(p => p.status === 'accepted' || p.status === 'yes')
                    .map((participant) => (
                    <div key={participant.id} className="border rounded-lg p-4 bg-white">
                      <div className="flex items-center gap-3 mb-2">
                        <User className="h-6 w-6 text-gray-400" />
                        <div>
                          <h4 className="font-semibold text-gray-900">{participant.name}</h4>
                          <p className="text-sm text-gray-600">{participant.role}</p>
                        </div>
                      </div>
                      
                      {participant.assignedStands && participant.assignedStands.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500 mb-1">Pass:</p>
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
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Photo Gallery */}
            {hunts.some(h => h.images.length > 1) && (
              <Card className="bg-white/95">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-2xl">
                    <Camera className="h-6 w-6 text-orange-500" />
                    Bildgalleri från Jakten
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {hunts.flatMap(hunt => hunt.images).map((image) => (
                      <div key={image.id} className="relative group">
                        <img 
                          src={image.imageUrl} 
                          alt={image.caption || 'Jaktbild'}
                          className="w-full h-32 object-cover rounded-lg group-hover:opacity-90 transition-opacity"
                        />
                        {image.caption && (
                          <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-xs p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                            {image.caption}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Article Footer */}
            <Card className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200">
              <CardContent className="p-8 text-center">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Trophy className="h-8 w-8 text-orange-500" />
                  <h3 className="text-2xl font-bold text-gray-900">Framgångsrik Jakt Avslutad</h3>
                </div>
                
                <p className="text-lg text-gray-700 mb-4">
                  Jakten vid {invitation.property.name} dokumenterade
                  {statistics.totalKills > 0 && ` ${statistics.totalKills} fällda djur,`}
                  {statistics.totalObservations > 0 && ` ${statistics.totalObservations} viltobservationer,`}
                  {` med ${statistics.totalParticipants} deltagande jägare`}.
                </p>
                
                <div className="text-sm text-gray-600">
                  Dokumenterat i HuntAi den {new Date().toLocaleDateString('sv-SE')}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}