import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Calendar, Download, ChevronDown, ChevronUp, Users, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import birdsImage from "@assets/Figma/ Web Save date/images/bigbird.jpg";
import huntcenterLogo from "@assets/Figma/Huntbase_liggande.svg";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

export default function HostedHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  
  // Fix URL parsing - check if location contains query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const recipientId = urlParams.get('recipient');
  const view = urlParams.get('view'); // 'full' for full invitation, default is save-the-date
  
  console.log('🔍 HostedHuntInvitation component rendering');
  console.log('🔍 Hunt ID:', huntId);
  console.log('🔍 Location (wouter):', location);
  console.log('🔍 Window location:', window.location.href);
  console.log('🔍 Window search:', window.location.search);
  console.log('🔍 View parameter:', view);
  console.log('🔍 URL params:', urlParams.toString());
  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');
  const [collapsedSections, setCollapsedSections] = useState({
    schedule: false,
    safety: true,
    notes: true,
    equipment: true,
    animals: false  // Start expanded for animal section
  });

  // Fetch hunt invitation data
  const { data: invitation, isLoading, error } = useQuery<HuntInvitation>({
    queryKey: [`/api/hunt-invitations/${huntId}`],
    enabled: !!huntId
  });
  
  console.log('🔍 Query state - isLoading:', isLoading, 'error:', error, 'invitation:', invitation);

  // Debug removed - data loading working

  // Fetch participants data
  const { data: participants = [] } = useQuery<HuntInvitationRecipient[]>({
    queryKey: [`/api/hunt-invitations/${huntId}/participants`],
    enabled: !!huntId
  });

  // Fetch property data for header image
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
      console.log('🔍 RSVP attempt:', { response, huntId, recipientId });
      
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
      console.log('🔍 RSVP response:', data);
      
      if (res.ok) {
        setRsvpStatus(response);
        // Refetch participants to update the list
        window.location.reload();
      } else {
        console.error('RSVP failed:', data);
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  if (isLoading) {
    console.log('🔍 Showing loading state');
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Laddar...</div>
      </div>
    );
  }

  if (!invitation) {
    console.log('🔍 No invitation found, showing error state');
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Jakten kunde inte hittas</div>
      </div>
    );
  }

  // Format date to Swedish format with multi-day support
  const formatDate = (startDateValue: any, endDateValue?: any) => {
    if (!startDateValue) return "Datum ej angivet";
    
    let startDate: Date;
    let endDate: Date | null = null;
    
    // Handle different date formats for start date
    if (startDateValue instanceof Date) {
      startDate = startDateValue;
    } else if (typeof startDateValue === 'string') {
      startDate = new Date(startDateValue);
    } else if (typeof startDateValue === 'object' && startDateValue !== null) {
      if (startDateValue.getTime && typeof startDateValue.getTime === 'function') {
        startDate = startDateValue;
      } else {
        return "Datum ej angivet";
      }
    } else {
      return "Datum ej angivet";
    }
    
    // Handle end date if provided
    if (endDateValue) {
      if (endDateValue instanceof Date) {
        endDate = endDateValue;
      } else if (typeof endDateValue === 'string') {
        endDate = new Date(endDateValue);
      } else if (typeof endDateValue === 'object' && endDateValue !== null) {
        if (endDateValue.getTime && typeof endDateValue.getTime === 'function') {
          endDate = endDateValue;
        }
      }
    }
    
    // Check if start date is valid
    if (isNaN(startDate.getTime())) {
      return "Datum ej angivet";
    }
    
    const months = [
      "januari", "februari", "mars", "april", "maj", "juni",
      "juli", "augusti", "september", "oktober", "november", "december"
    ];
    
    // If we have a valid end date and it's different from start date
    if (endDate && !isNaN(endDate.getTime()) && endDate.getTime() !== startDate.getTime()) {
      const startDay = startDate.getDate();
      const endDay = endDate.getDate();
      const startMonth = months[startDate.getMonth()];
      const endMonth = months[endDate.getMonth()];
      const startYear = startDate.getFullYear();
      const endYear = endDate.getFullYear();
      
      // Same month and year - show range like "29-30 augusti 2025"
      if (startDate.getMonth() === endDate.getMonth() && startYear === endYear) {
        return `${startDay}-${endDay} ${startMonth} ${startYear}`;
      }
      // Different months or years - show full range
      else {
        return `${startDay} ${startMonth} ${startYear} - ${endDay} ${endMonth} ${endYear}`;
      }
    }
    
    // Single day hunt
    const day = startDate.getDate();
    const month = months[startDate.getMonth()];
    const year = startDate.getFullYear();
    
    return `${day} ${month} ${year}`;
  };

  // Format date for calendar (YYYYMMDD format)
  const formatDateForCalendar = (dateValue: any) => {
    if (!dateValue) return '';
    
    let date: Date;
    
    if (dateValue instanceof Date) {
      date = dateValue;
    } else if (typeof dateValue === 'string') {
      date = new Date(dateValue);
    } else {
      return '';
    }
    
    if (isNaN(date.getTime())) return '';
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}${month}${day}`;
  };

  // Function to validate if a location string contains coordinates
  const isCoordinateString = (location: string) => {
    if (!location.trim()) return "";
    
    // Check if it's coordinates (lat, lng format)
    const coordPattern = /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/;
    if (coordPattern.test(location.trim())) {
      // If it's coordinates, create a Google Maps URL
      const cleanCoords = location.trim();
      return `https://www.google.com/maps/search/?api=1&query=${cleanCoords}`;
    } else {
      // If it's a regular address, encode it for URL
      const encodedAddress = encodeURIComponent(location.trim());
      return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    }
  };

  // Function to get property center coordinates for map linking
  const getPropertyCenter = () => {
    console.log('🔍 getPropertyCenter called with property:', property);
    
    // If property has boundary coordinates, calculate center
    if (property?.boundaryCoordinates && property.boundaryCoordinates.length > 0) {
      console.log('🔍 Found boundary coordinates:', property.boundaryCoordinates.length, 'points');
      const coords = property.boundaryCoordinates;
      
      // Filter out invalid coordinates and ensure proper structure
      const validCoords = coords.filter((coord: any) => 
        coord && 
        typeof coord === 'object' && 
        (coord.lat || coord.latitude) && 
        (coord.lng || coord.longitude) &&
        !isNaN(parseFloat(coord.lat || coord.latitude)) &&
        !isNaN(parseFloat(coord.lng || coord.longitude))
      );
      
      console.log('🔍 Valid coordinates:', validCoords.length, 'out of', coords.length);
      
      if (validCoords.length > 0) {
        const lats = validCoords.map((coord: any) => parseFloat(coord.lat || coord.latitude));
        const lngs = validCoords.map((coord: any) => parseFloat(coord.lng || coord.longitude));
        const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
        const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
        
        console.log('🔍 Calculated center from boundaries:', [centerLat, centerLng]);
        return [centerLat, centerLng];
      }
    }
    
    // Fallback to stored center coordinates
    if (property?.centerLatitude && property?.centerLongitude) {
      const centerLat = parseFloat(property.centerLatitude);
      const centerLng = parseFloat(property.centerLongitude);
      if (!isNaN(centerLat) && !isNaN(centerLng)) {
        console.log('🔍 Using stored center coordinates:', [centerLat, centerLng]);
        return [centerLat, centerLng];
      }
    }
    
    console.log('🔍 No valid coordinates found');
    return null;
  };

  // Handle hunt area button click
  const handleHuntAreaClick = () => {
    console.log('🔍 Hunt area button clicked');
    console.log('🔍 Property data:', property);
    console.log('🔍 Invitation property ID:', invitation?.propertyId);
    
    const center = getPropertyCenter();
    console.log('🔍 Calculated center:', center);
    
    if (center && center.length === 2 && !isNaN(center[0]) && !isNaN(center[1])) {
      // Open Google Maps with the center coordinates
      const [lat, lng] = center;
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
      console.log('🔍 Opening maps URL:', mapsUrl);
      window.open(mapsUrl, '_blank');
    } else if (property?.name) {
      // Fallback to search by property name
      const searchQuery = encodeURIComponent(property.name);
      const searchUrl = `https://www.google.com/maps/search/?api=1&query=${searchQuery}`;
      console.log('🔍 No valid coordinates, searching by property name:', searchUrl);
      window.open(searchUrl, '_blank');
    } else {
      // Final fallback to property page
      const fallbackUrl = `/jaktmark/${invitation?.propertyId}`;
      console.log('🔍 No coordinates or property name, using fallback URL:', fallbackUrl);
      window.open(fallbackUrl, '_blank');
    }
  };

  // Generate .ics calendar file content
  const generateICSFile = () => {
    if (!invitation) return;
    
    // Format date for all-day events (YYYYMMDD format)
    const formatICSDateAllDay = (date: Date | string | null) => {
      if (!date) return '';
      const d = new Date(date);
      if (isNaN(d.getTime())) return '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}${month}${day}`;
    };

    const startDate = formatICSDateAllDay(invitation.huntDate);
    const endDate = invitation.huntEndDate 
      ? formatICSDateAllDay(invitation.huntEndDate)
      : formatICSDateAllDay(invitation.huntDate ? new Date(new Date(invitation.huntDate).getTime() + 24 * 60 * 60 * 1000) : new Date());
    
    // For all-day events, end date should be the day after the last day
    const actualEndDate = invitation.huntEndDate 
      ? formatICSDateAllDay(invitation.huntEndDate ? new Date(new Date(invitation.huntEndDate).getTime() + 24 * 60 * 60 * 1000) : new Date())
      : formatICSDateAllDay(invitation.huntDate ? new Date(new Date(invitation.huntDate).getTime() + 24 * 60 * 60 * 1000) : new Date());
    
    const title = invitation.title || 'Klövviltsjakt på Bergvik';
    const description = invitation.description || 'Klövviltsjakt - mer information kommer via e-post';
    const location = property?.name || 'Jaktmark';
    
    // Get organizer info
    const organizer = invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 
      ? `${invitation.huntHosts[0].firstName} ${invitation.huntHosts[0].lastName}`
      : invitation?.huntLeaderName || 'Jaktvärd';
    
    const organizerEmail = invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0
      ? invitation.huntHosts[0].email
      : invitation?.huntLeaderEmail || '';

    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Huntbase//Hunt Invitation//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:hunt-${invitation.id}-${Date.now()}@huntbase.se
DTSTART;VALUE=DATE:${startDate}
DTEND;VALUE=DATE:${actualEndDate}
SUMMARY:${title}
DESCRIPTION:${description}
LOCATION:${location}
ORGANIZER;CN=${organizer}${organizerEmail ? `:MAILTO:${organizerEmail}` : ''}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;

    return icsContent;
  };

  // Handle Save the Date button click to download .ics file
  const handleSaveTheDate = () => {
    const icsContent = generateICSFile();
    if (!icsContent) return;
    
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jakt-${invitation?.title?.replace(/[^a-zA-Z0-9]/g, '-') || 'bergvik'}-${formatDateForCalendar(invitation?.huntDate)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  // Render Save the Date view or Full Invitation view based on URL parameter
  if (view === 'full') {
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

        {/* Main Content - Simple Stack Layout */}
        <main className="max-w-4xl mx-auto px-4 py-8">
          <div className="space-y-8">
            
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
                <h2 className="text-xl font-semibold text-gray-900 flex items-center mb-4">
                  <Calendar className="h-6 w-6 mr-3 text-green-600" />
                  Program & Schema
                </h2>
                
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
                              <Calendar className="h-4 w-4 mr-1" />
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
                              <Target className="h-4 w-4 mr-2 text-gray-500 mt-1 flex-shrink-0" />
                              <div>
                                <span className="font-medium">{dayConfig.meetingPoint}</span>
                                {dayConfig.googleMapsAddress && (
                                  <div className="text-sm text-gray-600 mt-1">
                                    {dayConfig.googleMapsAddress}
                                    {dayConfig.mapsUrl && (
                                      <a href={dayConfig.mapsUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-blue-600 hover:text-blue-800">
                                        (Öppna i Google Maps)
                                      </a>
                                    )}
                                  </div>
                                )}
                                {dayConfig.drivingInstructions && (
                                  <div className="text-sm text-gray-600 mt-1">
                                    <strong>Körbeskrivning:</strong> {dayConfig.drivingInstructions}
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
              </div>
            </div>

            {/* Contact & RSVP Card */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Contact Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Kontaktinfo</h3>
                  {invitation?.huntHosts && invitation.huntHosts.length > 0 ? (
                    invitation.huntHosts.map((host: any, index: number) => (
                      <div key={index} className="space-y-2">
                        <div className="font-medium text-gray-900">
                          {host.firstName} {host.lastName}
                        </div>
                        <div className="text-sm text-gray-600">
                          Jaktledare
                        </div>
                        {host.email && (
                          <div className="text-sm">
                            <a href={`mailto:${host.email}`} className="text-blue-600 hover:text-blue-800">
                              {host.email}
                            </a>
                          </div>
                        )}
                        {invitation.huntLeaderPhone && (
                          <div className="text-sm">
                            <a href={`tel:${invitation.huntLeaderPhone}`} className="text-blue-600 hover:text-blue-800">
                              {invitation.huntLeaderPhone}
                            </a>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="space-y-2">
                      {invitation.huntLeaderName && (
                        <div className="font-medium text-gray-900">{invitation.huntLeaderName}</div>
                      )}
                      {invitation.huntLeaderPhone && (
                        <div className="text-sm">
                          <a href={`tel:${invitation.huntLeaderPhone}`} className="text-blue-600 hover:text-blue-800">
                            {invitation.huntLeaderPhone}
                          </a>
                        </div>
                      )}
                      {invitation.huntLeaderEmail && (
                        <div className="text-sm">
                          <a href={`mailto:${invitation.huntLeaderEmail}`} className="text-blue-600 hover:text-blue-800">
                            {invitation.huntLeaderEmail}
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* RSVP Section */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">OSA</h3>
                  
                  {rsvpStatus === 'pending' ? (
                    <div className="space-y-3">
                      <button 
                        className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors"
                        onClick={() => handleRSVP('accepted')}
                      >
                        Ja, deltar gärna
                      </button>
                      <button 
                        className="w-full bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 transition-colors"
                        onClick={() => handleRSVP('declined')}
                      >
                        Nej, kan tyvärr inte
                      </button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      {rsvpStatus === 'accepted' ? (
                        <div className="text-green-600 font-medium">
                          Du har tackat ja till inbjudan
                        </div>
                      ) : (
                        <div className="text-gray-600 font-medium">
                          Du har avböjt inbjudan
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={handleSaveTheDate}
                className="flex items-center justify-center bg-orange-600 text-white py-3 px-4 rounded-lg hover:bg-orange-700 transition-colors"
              >
                <Calendar className="h-4 w-4 mr-2" />
                Lägg till i kalender
              </button>
              
              {property && (
                <button 
                  onClick={openPropertyMap}
                  className="flex items-center justify-center bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Target className="h-4 w-4 mr-2" />
                  Visa på karta
                </button>
              )}
            </div>

          </div>
        </main>
      </div>
    );
  }

  // Regular Save the Date view starts here
  return (
    <div className="save-the-date-container">
      {/* Background */}
      <div className="background-layer"></div>
      
      {/* Header image */}
      <img 
        src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
        className="header-image" 
        alt="Hunting property"
      />
      
      {/* INBJUDAN TILL JAKT text positioned below image */}
      <div className="save-the-date-badge">
        <span className="save-the-date-text">INBJUDAN TILL JAKT</span>
      </div>
      
      {/* Main date */}
      <div className="main-date">
        {formatDate(invitation?.huntDate, invitation?.huntEndDate)}
      </div>
      
      {/* Hunt title */}
      <div className="hunt-title">
        {invitation.title || 'Klövviltsjakt på Bergvik'}
      </div>
      
      {/* Description */}
      <div className="hunt-description">
        {invitation.description || `Vi hoppas att få se dig på som gäst på klövviltsjakt på Bergviks gård. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.

Varmt välkommen!`}
      </div>

      {/* Hunt schedule - Always visible, prominently displayed */}
      <div className="hunt-schedule-always-visible">
        {invitation?.huntDayConfigs && Array.isArray(invitation.huntDayConfigs) && invitation.huntDayConfigs.length > 0 ? (
          invitation.huntDayConfigs.map((dayConfig: any, index: number) => {
            const date = new Date(dayConfig.date);
            const dayName = date.toLocaleDateString('sv-SE', { weekday: 'long' }).toUpperCase();
            const formattedDate = date.toLocaleDateString('sv-SE', { 
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }).toUpperCase();

            return (
              <div key={index} className="hunt-day-display">
                <div className="day-header-main">
                  <div className="day-name-date">
                    <span className="day-name-large">{dayName}</span>
                    <span className="day-date-large">{formattedDate}</span>
                  </div>
                  <div className="day-time-large">
                    <span className="time-badge-large">kl. {dayConfig.time}</span>
                  </div>
                </div>
                
                {/* Day type labels with icons */}
                <div className="day-type-labels">
                  {dayConfig.isArrivalDay && (
                    <span className="day-type-label socialt">
                      <Users size={16} className="day-type-icon" />
                      Socialt
                    </span>
                  )}
                  {dayConfig.isHuntDay && (
                    <span className="day-type-label jaktdag">
                      <Target size={16} className="day-type-icon" />
                      Jaktdag
                    </span>
                  )}
                </div>
                
                <div className="day-details-main">
                  <div className="meeting-info-main">
                    <span className="meeting-label">Mötesplats:</span>
                    <span className="meeting-place">{dayConfig.meetingPoint}</span>
                  </div>
                  
                  {dayConfig.googleMapsAddress && (
                    <div className="address-info-main">
                      <span className="address-label">Adress:</span>
                      <span className="address-text">{dayConfig.googleMapsAddress}</span>
                      {dayConfig.mapsUrl && (
                        <a href={dayConfig.mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-link">
                          (Öppna i Google Maps)
                        </a>
                      )}
                    </div>
                  )}
                  
                  {dayConfig.drivingInstructions && (
                    <div className="driving-info-main">
                      <span className="driving-label">Körbeskrivning:</span>
                      <span className="driving-text">{dayConfig.drivingInstructions}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="no-schedule">Ingen schema tillgänglig</div>
        )}
      </div>

      {/* Animal Hunting Information - Only show if data exists */}
      {(invitation.allowedAnimals && invitation.allowedAnimals.length > 0) && (
          <div className="animal-section collapsible-section">
            <div className="section-header" onClick={() => toggleSection('animals')}>
              <h3 className="section-title">Villebråd</h3>
              {collapsedSections.animals ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </div>
            {!collapsedSections.animals && (
              <div className="section-content">
                <div className="animal-content">
                  <p><strong>Klövvilt tillåtet:</strong></p>
                  <ul>
                    {invitation.allowedAnimals.map((animal: string, index: number) => (
                      <li key={index}>{animal}</li>
                    ))}
                  </ul>
                  {invitation.animalQuotas && typeof invitation.animalQuotas === 'object' && (
                    <div className="animal-quotas">
                      <p><strong>Kvoter:</strong></p>
                      {Object.entries(invitation.animalQuotas as Record<string, any>).map(([animal, quota]: [string, any]) => (
                        <div key={animal} className="quota-item">
                          <strong>{animal}:</strong> {String(quota?.count || 0)} st {quota?.details && `(${quota.details})`}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Radio section - Only show if data exists */}
        {(invitation.radioType || invitation.radioFrequency) && (
          <div className="equipment-section collapsible-section">
            <div className="section-header" onClick={() => toggleSection('equipment')}>
              <h3 className="section-title">Radio</h3>
              {collapsedSections.equipment ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </div>
            {!collapsedSections.equipment && (
              <div className="section-content">
                <div className="equipment-content">
                  {invitation.radioFrequency && (
                    <p><strong>Radiofrekvens:</strong> {invitation.radioFrequency}</p>
                  )}
                  {invitation.radioType && (
                    <p><strong>Radiotyp:</strong> {invitation.radioType}</p>
                  )}
                  <p><strong>Radiokontakt:</strong></p>
                  <ul>
                    <li>Obligatorisk radiokoll varje timme</li>
                    <li>Rapportera alla observationer</li>
                    <li>Meddela vid skott och träff</li>
                    <li>Använd tydliga positionsangivelser</li>
                  </ul>
                  <p><strong>Nödfrekvens:</strong> Ring 112 vid akut nödsituation</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Safety information - Collapsible */}
        {invitation.securityDetails && (
          <div className="safety-section collapsible-section">
            <div className="section-header" onClick={() => toggleSection('safety')}>
              <h3 className="section-title">Säkerhet och regler</h3>
              {collapsedSections.safety ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </div>
            {!collapsedSections.safety && (
              <div className="section-content">
                <div className="safety-content">
                  {invitation.securityDetails.split('\n').map((line: string, index: number) => (
                    <div key={index} className="safety-line">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Hunt Details - Collapsible */}
        <div className="notes-section collapsible-section">
          <div className="section-header" onClick={() => toggleSection('notes')}>
            <h3 className="section-title">Jaktdetaljer</h3>
            {collapsedSections.notes ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
          </div>
          {!collapsedSections.notes && (
            <div className="section-content">
              <div className="notes-content">
                {invitation.additionalNotes}
              </div>
            </div>
          )}
        </div>

        {/* RSVP section with lines and buttons */}
        <div className="rsvp-section-flow">
          <div className="rsvp-line-top"></div>
          <div className="rsvp-label">DITT SVAR</div>
          
          <div className="action-buttons">
            {rsvpStatus === 'pending' && (
              <>
                <button 
                  className="action-button rsvp-accept-btn orange-button"
                  onClick={() => handleRSVP('accepted')}
                >
                  Ja, deltar gärna
                </button>
                <button 
                  className="action-button rsvp-decline-btn orange-button"
                  onClick={() => handleRSVP('declined')}
                >
                  Nej, kan tyvärr inte
                </button>
              </>
            )}
            {rsvpStatus !== 'pending' && (
              <div className="rsvp-status">
                {rsvpStatus === 'accepted' ? (
                  <div className="status-accepted">Du har tackat ja till inbjudan</div>
                ) : (
                  <div className="status-declined">Du har tackat nej till inbjudan</div>
                )}
              </div>
            )}
          </div>

          {/* Comment text box */}
          <div className="rsvp-comment-section">
            <textarea 
              className="rsvp-comment-box"
              placeholder="Lämna gärna en kommentar..."
              rows={3}
            />
          </div>
          
          <div className="rsvp-line-bottom"></div>
        </div>

        {/* Attendees section for those who answered Yes */}
        {(participants && participants.filter((p: any) => p.status === 'accepted').length > 0) || true && (
          <div className="attendees-section-flow">
            <h3 className="section-title">Deltagare som tackat ja</h3>
            <div className="attendees-list">
              {/* Real participants who accepted */}
              {participants && participants
                .filter((p: any) => p.status === 'accepted')
                .map((participant: any, index: number) => (
                  <div key={index} className="attendee-item">
                    {participant.recipientEmail}
                  </div>
                ))}
              
              {/* Demo RSVP responses for layout testing */}
              <div className="attendee-item">erik.andersson@example.com</div>
              <div className="attendee-item">maria.johansson@example.com</div>
              <div className="attendee-item">lars.pettersson@example.com</div>
            </div>
          </div>
        )}

        {/* Footer section */}
        <div className="footer-section">
          <div className="huntcenter-logo">
            <img src={huntcenterLogo} alt="Huntcenter" />
          </div>
          <div className="footer-text">
            Inbjudan skapad i Huntcenter. Registrera dig gärna innan jakten på <a href="https://www.huntcenter.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntcenter.se</a>
          </div>
        </div>
        
        {/* Host section - moved to bottom */}
        <div className="host-section-bottom-flow">
          <div className="message-sent-by">
            Inbjudan skickad av:
          </div>
          
          <div className="host-signatures">
            {invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 ? (
              invitation.huntHosts
                .filter((host: any) => host.firstName && host.lastName && host.email)
                .map((host: any, index: number) => (
                  <div key={index} className="host-signature">
                    <Mail className="mail-icon" size={16} />
                    <a href={`mailto:${host.email}`} className="host-email-link">
                      {host.firstName} {host.lastName}
                    </a>
                  </div>
                ))
            ) : invitation?.huntLeaderEmail && invitation?.huntLeaderName ? (
              <div className="host-signature">
                <Mail className="mail-icon" size={16} />
                <a href={`mailto:${invitation.huntLeaderEmail}`} className="host-email-link">
                  {invitation.huntLeaderName}
                </a>
              </div>
            ) : (
              <div className="host-signature" style={{ textAlign: 'center', fontSize: '14px', color: 'rgba(0, 0, 0, 0.6)' }}>
                <Mail className="mail-icon" size={16} />
                <span className="host-email-link">Konfigurera jaktvärdar i inbjudan</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Decorative birds */}
        <div className="decorative-birds">
          <img src={birdsImage} alt="Birds" />
        </div>
    </div>
  );
}