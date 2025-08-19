import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Calendar, Download, ChevronDown, ChevronUp, Users, Target, MapPin, Clock, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import huntcenterLogo from "@assets/Figma/Huntbase_liggande.svg";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

export default function FullHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  
  // Parse URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const recipientId = urlParams.get('recipient');
  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');
  const [collapsedSections, setCollapsedSections] = useState({
    schedule: false,
    safety: false,
    animals: false,
    radio: false,
    equipment: true,
    notes: false
  });

  // Fetch hunt invitation data
  const { data: invitation, isLoading, error } = useQuery<HuntInvitation>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });

  // Fetch participants data
  const { data: participants = [] } = useQuery<HuntInvitationRecipient[]>({
    queryKey: [`/api/hunt-invitations/${huntId}/participants`],
    enabled: !!huntId
  });

  // Fetch property data
  const { data: property } = useQuery<any>({
    queryKey: [`/api/properties/${invitation?.propertyId}`],
    enabled: !!invitation?.propertyId
  });

  const toggleSection = (section: keyof typeof collapsedSections) => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleRSVP = async (response: 'accepted' | 'declined') => {
    try {
      const res = await fetch(`/api/hunt-invitations/${huntId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          response, 
          token, 
          recipientId 
        })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setRsvpStatus(response);
        window.location.reload();
      } else {
        console.error('RSVP failed:', data);
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  // Format date to Swedish format
  const formatDate = (startDateValue: any, endDateValue?: any) => {
    if (!startDateValue) return "Datum ej angivet";
    
    let startDate: Date;
    let endDate: Date | null = null;
    
    if (startDateValue instanceof Date) {
      startDate = startDateValue;
    } else if (typeof startDateValue === 'string') {
      startDate = new Date(startDateValue);
    } else {
      return "Datum ej angivet";
    }
    
    if (endDateValue) {
      if (endDateValue instanceof Date) {
        endDate = endDateValue;
      } else if (typeof endDateValue === 'string') {
        endDate = new Date(endDateValue);
      }
    }
    
    if (isNaN(startDate.getTime())) {
      return "Datum ej angivet";
    }
    
    const months = [
      "januari", "februari", "mars", "april", "maj", "juni",
      "juli", "augusti", "september", "oktober", "november", "december"
    ];
    
    if (endDate && !isNaN(endDate.getTime()) && endDate.getTime() !== startDate.getTime()) {
      const startDay = startDate.getDate();
      const endDay = endDate.getDate();
      const startMonth = months[startDate.getMonth()];
      const endMonth = months[endDate.getMonth()];
      const startYear = startDate.getFullYear();
      const endYear = endDate.getFullYear();
      
      if (startDate.getMonth() === endDate.getMonth() && startYear === endYear) {
        return `${startDay}-${endDay} ${startMonth} ${startYear}`;
      } else {
        return `${startDay} ${startMonth} ${startYear} - ${endDay} ${endMonth} ${endYear}`;
      }
    }
    
    const day = startDate.getDate();
    const month = months[startDate.getMonth()];
    const year = startDate.getFullYear();
    
    return `${day} ${month} ${year}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl font-semibold text-gray-800">Laddar inbjudan...</div>
      </div>
    );
  }

  if (!invitation) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl font-semibold text-gray-800">Inbjudan kunde inte hittas</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <img 
              src={huntcenterLogo} 
              alt="Huntcenter" 
              className="h-8 md:h-10"
            />
            <div className="text-sm text-gray-600 font-medium">
              Fullständig jaktinbjudan
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-green-700 to-green-800 text-white">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="text-center">
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{invitation.title}</h1>
            <div className="text-xl md:text-2xl opacity-90 mb-4">
              {formatDate(invitation?.huntDate, invitation?.huntEndDate)}
            </div>
            <div className="text-lg md:text-xl opacity-80">
              {property?.name || 'Jaktfastighet'}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content Column */}
          <div className="lg:col-span-8">
            <div className="space-y-6">
              
              {/* Description Card */}
              {invitation.description && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <div className="prose max-w-none">
                    <p className="text-gray-700 leading-relaxed text-lg">
                      {invitation.description}
                    </p>
                  </div>
                </div>
              )}

              {/* Hunt Schedule Card */}
              <div className="bg-white rounded-lg shadow-sm">
                <div className="p-6">
                  <button
                    onClick={() => toggleSection('schedule')}
                    className="flex items-center justify-between w-full text-left mb-4"
                  >
                    <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                      <Calendar className="h-6 w-6 mr-3 text-green-600" />
                      Program & Schema
                    </h2>
                    {collapsedSections.schedule ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronUp className="h-5 w-5 text-gray-400" />}
                  </button>
                  
                  {!collapsedSections.schedule && (
                    <div className="space-y-4">
                      {invitation?.huntDayConfigs && Array.isArray(invitation.huntDayConfigs) && invitation.huntDayConfigs.length > 0 ? (
                        invitation.huntDayConfigs.map((dayConfig: any, index: number) => {
                          const date = new Date(dayConfig.date);
                          const dayName = date.toLocaleDateString('sv-SE', { weekday: 'long' });
                          const formattedDate = date.toLocaleDateString('sv-SE', { 
                            day: 'numeric',
                            month: 'long'
                          });

                          return (
                            <div key={index} className="bg-gray-50 rounded-lg p-6">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4">
                                <div className="mb-2 sm:mb-0">
                                  <h3 className="text-lg font-semibold capitalize">{dayName}</h3>
                                  <p className="text-gray-600 capitalize">{formattedDate}</p>
                                </div>
                                <div className="inline-flex items-center bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium w-fit">
                                  <Clock className="h-4 w-4 mr-1" />
                                  {dayConfig.time}
                                </div>
                              </div>
                              
                              <div className="flex flex-wrap gap-2 mb-4">
                                {dayConfig.isArrivalDay && (
                                  <span className="inline-flex items-center bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                                    <Users className="h-4 w-4 mr-1" />
                                    Socialt
                                  </span>
                                )}
                                {dayConfig.isHuntDay && (
                                  <span className="inline-flex items-center bg-orange-100 text-orange-800 px-2 py-1 rounded text-sm">
                                    <Target className="h-4 w-4 mr-1" />
                                    Jaktdag
                                  </span>
                                )}
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-start text-gray-700">
                                  <MapPin className="h-4 w-4 mr-2 text-gray-500 mt-1 flex-shrink-0" />
                                  <div>
                                    <span className="font-medium">{dayConfig.meetingPoint}</span>
                                    {dayConfig.googleMapsAddress && (
                                      <div className="text-sm text-gray-600 mt-1">
                                        {dayConfig.googleMapsAddress}
                                      </div>
                                    )}
                                    {dayConfig.drivingInstructions && (
                                      <div className="text-sm text-gray-600 mt-1">
                                        {dayConfig.drivingInstructions}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-gray-600">Ingen detaljerad agenda tillgänglig</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Game/Animals Section */}
              {invitation.allowedAnimals && (
                <div className="bg-white rounded-lg shadow-sm">
                  <div className="p-6">
                    <button
                      onClick={() => toggleSection('animals')}
                      className="flex items-center justify-between w-full text-left mb-4"
                    >
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        <Target className="h-6 w-6 mr-3 text-green-600" />
                        Villebråd & Kvoter
                      </h2>
                      {collapsedSections.animals ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronUp className="h-5 w-5 text-gray-400" />}
                    </button>
                    
                    {!collapsedSections.animals && (
                      <div className="space-y-4">
                        <div className="prose max-w-none">
                          <p className="whitespace-pre-wrap text-gray-700">{invitation.allowedAnimals}</p>
                        </div>
                        
                        {invitation.animalQuotas && Object.keys(invitation.animalQuotas as Record<string, any>).length > 0 && (
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h3 className="font-semibold text-gray-900 mb-3">Kvoter:</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {Object.entries(invitation.animalQuotas as Record<string, any>).map(([animal, quota]: [string, any]) => (
                                <div key={animal} className="flex justify-between items-center bg-white rounded-lg p-3 shadow-sm">
                                  <span className="font-medium text-gray-900">{animal}:</span>
                                  <span className="text-gray-600">{String(quota?.count || 0)} st {quota?.details ? `(${String(quota.details)})` : ''}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Radio Frequency */}
              {invitation.radioFrequency && (
                <div className="bg-white rounded-lg shadow-sm">
                  <div className="p-6">
                    <button
                      onClick={() => toggleSection('radio')}
                      className="flex items-center justify-between w-full text-left mb-4"
                    >
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        <Users className="h-6 w-6 mr-3 text-green-600" />
                        Radiokommunikation
                      </h2>
                      {collapsedSections.radio ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronUp className="h-5 w-5 text-gray-400" />}
                    </button>
                    
                    {!collapsedSections.radio && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="whitespace-pre-wrap text-gray-700">{invitation.radioFrequency}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Safety Rules */}
              {invitation.securityDetails && (
                <div className="bg-white rounded-lg shadow-sm">
                  <div className="p-6">
                    <button
                      onClick={() => toggleSection('safety')}
                      className="flex items-center justify-between w-full text-left mb-4"
                    >
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        <Users className="h-6 w-6 mr-3 text-red-600" />
                        Säkerhet & Regler
                      </h2>
                      {collapsedSections.safety ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronUp className="h-5 w-5 text-gray-400" />}
                    </button>
                    
                    {!collapsedSections.safety && (
                      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="whitespace-pre-wrap text-gray-700">{invitation.securityDetails}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Additional Notes */}
              {invitation.additionalNotes && (
                <div className="bg-white rounded-lg shadow-sm">
                  <div className="p-6">
                    <button
                      onClick={() => toggleSection('notes')}
                      className="flex items-center justify-between w-full text-left mb-4"
                    >
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        <Utensils className="h-6 w-6 mr-3 text-green-600" />
                        Övriga detaljer
                      </h2>
                      {collapsedSections.notes ? <ChevronDown className="h-5 w-5 text-gray-400" /> : <ChevronUp className="h-5 w-5 text-gray-400" />}
                    </button>
                    
                    {!collapsedSections.notes && (
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="whitespace-pre-wrap text-gray-700">{invitation.additionalNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-24">
              
              {/* RSVP Card */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Anmälan</h2>
                <div className="space-y-3">
                  <Button
                    onClick={() => handleRSVP('accepted')}
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    disabled={rsvpStatus !== 'pending'}
                  >
                    Acceptera inbjudan
                  </Button>
                  <Button
                    onClick={() => handleRSVP('declined')}
                    variant="outline"
                    className="w-full border-red-300 text-red-700 hover:bg-red-50"
                    disabled={rsvpStatus !== 'pending'}
                  >
                    Tacka nej
                  </Button>
                </div>
                
                {rsvpStatus === 'accepted' && (
                  <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-800 text-sm">Tack för din anmälan! Du har accepterat inbjudan.</p>
                  </div>
                )}
                
                {rsvpStatus === 'declined' && (
                  <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-gray-700 text-sm">Du har tackat nej till denna inbjudan.</p>
                  </div>
                )}
              </div>

              {/* Contact Information Card */}
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Kontaktinformation</h3>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <Users className="h-4 w-4 text-gray-400 mr-3 flex-shrink-0" />
                    <span className="font-medium text-gray-900">{invitation.huntLeaderName}</span>
                  </div>
                  {invitation.huntLeaderPhone && (
                    <div className="flex items-center">
                      <div className="h-4 w-4 mr-3"></div>
                      <a href={`tel:${invitation.huntLeaderPhone}`} className="text-green-600 hover:text-green-700">
                        {invitation.huntLeaderPhone}
                      </a>
                    </div>
                  )}
                  {invitation.huntLeaderEmail && (
                    <div className="flex items-center">
                      <div className="h-4 w-4 mr-3"></div>
                      <a href={`mailto:${invitation.huntLeaderEmail}`} className="text-green-600 hover:text-green-700">
                        {invitation.huntLeaderEmail}
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Participants Card */}
              {participants.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Anmälda deltagare</h3>
                  <div className="space-y-2">
                    {participants.filter((p: any) => p.rsvp === 'accepted').map((participant: any, index: number) => (
                      <div key={index} className="flex items-center justify-between py-2 px-3 bg-green-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-900">
                          {participant.personalMessage || `${participant.firstName} ${participant.lastName}`}
                        </span>
                        <span className="text-green-600 text-xs">Accepterat</span>
                      </div>
                    ))}
                    {participants.filter((p: any) => p.rsvp === 'declined').map((participant: any, index: number) => (
                      <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">
                          {participant.personalMessage || `${participant.firstName} ${participant.lastName}`}
                        </span>
                        <span className="text-gray-500 text-xs">Tackade nej</span>
                      </div>
                    ))}
                    {participants.filter((p: any) => p.rsvp === 'pending' || !p.rsvp).length > 0 && (
                      <div className="border-t pt-2 mt-2">
                        <p className="text-xs text-gray-500 mb-2">Väntar på svar:</p>
                        {participants.filter((p: any) => p.rsvp === 'pending' || !p.rsvp).map((participant: any, index: number) => (
                          <div key={index} className="flex items-center justify-between py-2 px-3 bg-yellow-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-900">
                              {participant.personalMessage || `${participant.firstName} ${participant.lastName}`}
                            </span>
                            <span className="text-yellow-600 text-xs">Väntar</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}