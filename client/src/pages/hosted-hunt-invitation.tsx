import { useParams, useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Mail, Calendar, Download, ChevronDown, ChevronUp, Users, Target, Trees, UtensilsCrossed, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

import huntcenterLogo from "@assets/Figma/ Web Save date/images/Huntbase_liggande.svg";
import type { HuntInvitation, HuntInvitationRecipient } from "@shared/schema";

export default function HostedHuntInvitation() {
  const { huntId } = useParams<{ huntId: string }>();
  const [location] = useLocation();
  const queryClient = useQueryClient();
  
  // Fix URL parsing - check if location contains query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const recipientParam = urlParams.get('recipient'); // Could be ID or email
  const view = urlParams.get('view'); // 'full' for full invitation, default is save-the-date
  const testAsEmail = urlParams.get('testAs'); // For testing: specify which recipient email to act as
  
  // Determine if recipientParam is email or ID
  const recipientId = recipientParam && !recipientParam.includes('@') ? recipientParam : null;
  const recipientEmail = recipientParam && recipientParam.includes('@') ? recipientParam : testAsEmail;
  

  
  const [rsvpStatus, setRsvpStatus] = useState<'pending' | 'accepted' | 'declined'>('pending');
  const [comment, setComment] = useState<string>('');
  const [osaSelection, setOsaSelection] = useState<'accepted' | 'declined' | null>(null);
  const [buttonPulse, setButtonPulse] = useState<boolean>(false);
  const [collapsedSections, setCollapsedSections] = useState({
    schedule: false,
    safety: true,
    notes: true,
    equipment: true,
    animals: false,  // Start expanded for animal section
    huntInfo: true,   // Information om jakten section
    participants: true // Participants section - start collapsed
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

  // Fetch property data for header image
  const { data: property } = useQuery<any>({
    queryKey: [`/api/properties/${invitation?.propertyId}`],
    enabled: !!invitation?.propertyId
  });

  // Fetch admin content background image
  const { data: contentBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/content-background'],
    staleTime: 60000, // Cache for 1 minute
  });

  // Fetch current recipient's RSVP status
  const { data: currentRecipient } = useQuery<HuntInvitationRecipient>({
    queryKey: [`/api/hunt-invitations/${huntId}/recipient-status`, recipientEmail],
    enabled: !!huntId && !!recipientEmail,
    refetchInterval: 10000, // Refresh every 10 seconds to show updated status
    refetchIntervalInBackground: true,
    queryFn: async () => {
      const response = await fetch(`/api/hunt-invitations/${huntId}/recipient-status?email=${encodeURIComponent(recipientEmail || '')}`);
      if (!response.ok) throw new Error('Failed to fetch recipient status');
      return response.json();
    }
  });

  const toggleSection = (section: keyof typeof collapsedSections) => {
    setCollapsedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleRSVP = async (response: 'accepted' | 'declined') => {
    try {
      // Convert UI response to database format
      const dbResponse = response === 'accepted' ? 'yes' : 'no';
      console.log('🔧 RSVP Debug:', { response, dbResponse, token, recipientId, recipientEmail, huntId });
      
      // For demo purposes, set status immediately since we don't have proper recipient context
      setRsvpStatus(response);
      
      // Always try to send RSVP - server will handle missing recipient parameters
      const res = await fetch(`/api/hunt-invitations/${huntId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          response: dbResponse, 
          token, 
          recipientId,
          testAsEmail: recipientEmail // Pass email for recipient identification
        })
      });
      
      const data = await res.json();
      console.log('RSVP Response:', data);
      
      if (res.ok) {
        console.log('✅ RSVP updated successfully');
        
        // Invalidate queries to refresh recipient data
        queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/participants`] });
        queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/recipients`] });
        queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}`] }); // Also invalidate main invitation data
        queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/recipient-status`, recipientEmail] }); // Invalidate recipient status
        
        alert(`Svar skickat! Du har svarat: ${response === 'accepted' ? 'JAG KOMMER' : 'KOMMER EJ'}`);
      } else {
        console.error('❌ RSVP failed:', data.message);
        alert('Kunde inte skicka svar. Försök igen.');
      }
    } catch (error) {
      console.error('RSVP error:', error);
    }
  };

  const openPropertyMap = () => {
    if (property?.id) {
      window.open(`/property/${property.id}`, '_blank');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-xl font-georgia text-black">Laddar...</div>
      </div>
    );
  }

  if (!invitation) {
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
      const fallbackUrl = `/properties/${invitation?.propertyId}`;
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
      <div 
        className="full-invitation-container"
        style={{
          '--custom-bg-image': invitation?.backgroundImageUrl ? `url(${invitation.backgroundImageUrl})` : 'none',
          '--content-bg-image': contentBackground?.imageUrl ? `url(${contentBackground.imageUrl})` : 'none'
        } as React.CSSProperties}
      >
        
        {/* Header image - same as Save the Date */}
        <img 
          src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
          className="header-image" 
          alt="Hunting property"
        />
        
        <div className="full-invitation-content">
          {/* Full Invitation badge instead of Save the Date */}
          <div className="save-the-date-badge">
            <span className="save-the-date-text">– INBJUDAN TILL JAKT –</span>
          </div>
          
          {/* Main date - same styling as Save the Date */}
          <div className="main-date">
            {formatDate(invitation?.huntDate, invitation?.huntEndDate)}
          </div>
          
          {/* Hunt title - same styling as Save the Date */}
          <div className="hunt-title">
            {invitation.title}
          </div>

          {/* OSA Section - Using flexbox */}
          <div style={{ 
            margin: '40px auto 20px auto',
            textAlign: 'center', 
            padding: '25px',
            backgroundColor: 'transparent',
            border: '1px solid #d3d3d3',
            borderLeft: 'none',
            borderRight: 'none',
            maxWidth: '700px',
            width: 'calc(100% - 80px)',
            position: 'relative'
          }}>
            {/* Recipient name above OSA line */}
            <div style={{
              position: 'absolute',
              top: '-50px',
              left: '50%',
              transform: 'translateX(-50%)',
              fontFamily: 'Georgia, serif',
              fontSize: '20px',
              fontStyle: 'italic',
              color: '#000000',
              textAlign: 'center',
              width: '100%',
              marginBottom: '15px',
              paddingTop: '8px',
              paddingBottom: '5px'
            }}>
            {(() => {
              // Check URL parameters for recipient information
              const recipientParam = urlParams.get('recipient');
              const personalMessageParam = urlParams.get('personalMessage');
              
              console.log('🚨 OSA URL:', window.location.href);
              console.log('🚨 OSA recipient param:', recipientParam);
              console.log('🚨 OSA participants count:', participants.length);
              
              // Use personal message from URL if available (for couple invitations)
              if (personalMessageParam) {
                console.log('🚨 OSA using personal message:', personalMessageParam);
                return decodeURIComponent(personalMessageParam);
              }
              
              // Try to find recipient in participants list by email instead of ID
              if (recipientParam && participants.length > 0) {
                // First try to find by email (most common case)
                let recipient = participants.find(p => p.recipientEmail === decodeURIComponent(recipientParam));
                console.log('🚨 OSA found recipient by email:', recipient);
                
                // Fallback: try to find by ID if email doesn't work
                if (!recipient) {
                  recipient = participants.find(p => p.id.toString() === recipientParam);
                  console.log('🚨 OSA found recipient by ID:', recipient);
                }
                
                if (recipient) {
                  // Use EXACT same logic as envelope: personalMessage || recipientName || fallback
                  const result = recipient.personalMessage || recipient.recipientName || "Hej!";
                  console.log('🚨 OSA result:', result);
                  return result;
                }
              }
              
              // If no specific recipient, try to show first participant using same envelope logic
              if (participants.length > 0) {
                const firstParticipant = participants[0];
                // Use EXACT same logic as envelope: personalMessage || recipientName || fallback
                const fallback = firstParticipant.personalMessage || firstParticipant.recipientName || "Hej!";
                console.log('🚨 OSA using fallback:', fallback);
                return fallback;
              }
              
              // Final fallback
              console.log('🚨 OSA final fallback');
              return "Hej!";
            })()}
          </div>

          {/* Hunt description inside OSA box, above OSA heading */}
          <div style={{ 
            fontFamily: 'Georgia, serif',
            fontSize: '16px',
            color: '#000000',
            textAlign: 'center',
            margin: '0 0 20px 0',
            lineHeight: '1.4'
          }}>
            {(() => {
              // Determine if current recipient is a hundförare
              const recipientParam = urlParams.get('recipient');
              let currentRecipientData = null;
              
              if (recipientParam && participants.length > 0) {
                // Try to find recipient by email first, then by ID
                currentRecipientData = participants.find(p => p.recipientEmail === decodeURIComponent(recipientParam)) ||
                                     participants.find(p => p.id.toString() === recipientParam);
              }
              
              // Show different text based on recipient role
              if (currentRecipientData && currentRecipientData.recipientRole === 'Hundförare') {
                return invitation.huntForareDescription || 'Information för hundförare kommer senare...';
              } else {
                return invitation.description;
              }
            })()}
          </div>
          
          <h3 className="osa-heading">
            O.S.A.
          </h3>
          
          <div style={{
            marginBottom: '20px',
            marginTop: '15px',
            fontSize: '15px',
            fontFamily: 'Georgia, serif',
            color: '#666666',
            fontStyle: 'italic',
            textAlign: 'center',
            lineHeight: '1.4'
          }}>
            {(() => {
              // Try to use rsvpDeadline first
              if (invitation.rsvpDeadline && !isNaN(new Date(invitation.rsvpDeadline).getTime())) {
                return <>Sista svarsdatum: {new Date(invitation.rsvpDeadline).toLocaleDateString('sv-SE', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</>;
              }
              
              // Fallback: use hunt date minus 3 days as reasonable deadline
              if (invitation.huntDate && !isNaN(new Date(invitation.huntDate).getTime())) {
                const huntDate = new Date(invitation.huntDate);
                const deadlineDate = new Date(huntDate.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 days before hunt
                
                // Make sure deadline is not in the past
                const today = new Date();
                const actualDeadline = deadlineDate > today ? deadlineDate : new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000); // 1 week from today if too late
                
                return <>Sista svarsdatum: {actualDeadline.toLocaleDateString('sv-SE', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</>;
              }
              
              // Final fallback
              return <>Sista svarsdatum: Se inbjudan</>;
            })()}
          </div>
          
          {/* Current RSVP Status Indicator */}
          {currentRecipient && currentRecipient.status && (
            <div style={{ 
              textAlign: 'center', 
              margin: '20px 0 10px 0',
              padding: '10px 20px',
              color: 'black',
              fontFamily: 'Georgia, serif',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}>
              {currentRecipient.status === 'yes' && (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2">
                    <polyline points="20,6 9,17 4,12"></polyline>
                  </svg>
                  Du har svarat JA på denna inbjudan
                </>
              )}
              {currentRecipient.status === 'no' && '✗ Du har svarat NEJ på denna inbjudan'}
              {(!currentRecipient.status || currentRecipient.status === 'pending') && (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" height="16px" viewBox="0 -960 960 960" width="16px" fill="#1f1f1f">
                    <path d="M316.15-160h327.7v-120q0-68.31-47.77-116.85-47.77-48.54-116.08-48.54t-116.08 48.54Q316.15-348.31 316.15-280v120ZM480-514.61q68.31 0 116.08-48.54 47.77-48.54 47.77-116.85v-120h-327.7v120q0 68.31 47.77 116.85 47.77 48.54 116.08 48.54ZM180-100v-60h76.16v-120q0-67.54 36.96-122.96 36.96-55.43 97.96-77.04-61-22-97.96-77.23-36.96-55.23-36.96-122.77v-120H180v-60h600v60h-76.16v120q0 67.54-36.96 122.77Q629.92-502 568.92-480q61 21.61 97.96 77.04 36.96 55.42 36.96 122.96v120H780v60H180Zm300-60Zm0-640Z"/>
                  </svg>
                  Väntar på ditt svar
                </>
              )}
            </div>
          )}
          
          <div style={{ display: 'flex', gap: '30px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              onClick={() => {
                setOsaSelection('accepted');
                setButtonPulse(true);
                setTimeout(() => setButtonPulse(false), 300);
              }}
              style={{
                padding: '12px 24px',
                borderRadius: '20px',
                border: '1px solid #10b981',
                backgroundColor: osaSelection === 'accepted' ? '#10b981' : 'transparent',
                color: osaSelection === 'accepted' ? '#ffffff' : '#000000',
                fontSize: '16px',
                fontFamily: 'Georgia, serif',
                fontWeight: '500',
                cursor: 'pointer',
                width: '220px',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                if (osaSelection !== 'accepted') {
                  e.currentTarget.style.backgroundColor = '#10b981';
                  e.currentTarget.style.color = '#ffffff';
                }
              }}
              onMouseOut={(e) => {
                if (osaSelection !== 'accepted') {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = '#000000';
                }
              }}
            >
              Ja, tack!
            </button>
            <button 
              onClick={() => {
                setOsaSelection('declined');
                setButtonPulse(true);
                setTimeout(() => setButtonPulse(false), 300);
              }}
              style={{
                padding: '12px 24px',
                borderRadius: '20px',
                border: '1px solid #dc2626',
                backgroundColor: osaSelection === 'declined' ? '#dc2626' : 'transparent',
                color: osaSelection === 'declined' ? '#ffffff' : '#000000',
                fontSize: '16px',
                fontFamily: 'Georgia, serif',
                fontWeight: '500',
                cursor: 'pointer',
                width: '220px',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                if (osaSelection !== 'declined') {
                  e.currentTarget.style.backgroundColor = '#dc2626';
                  e.currentTarget.style.color = '#ffffff';
                }
              }}
              onMouseOut={(e) => {
                if (osaSelection !== 'declined') {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = '#000000';
                }
              }}
            >
              Nej, kan tyvärr inte
            </button>
          </div>
          
          {/* Comment field */}
          <div style={{ marginTop: '20px' }}>
            <label style={{ 
              display: 'block',
              marginBottom: '8px',
              fontSize: '14px',
              fontFamily: 'Georgia, serif',
              color: '#666'
            }}>
              Meddelande:
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Valfritt meddelande..."
              style={{
                width: '100%',
                maxWidth: '460px',
                minHeight: '80px',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '8px',
                fontFamily: 'Georgia, serif',
                fontSize: '14px',
                resize: 'vertical',
                backgroundColor: 'white'
              }}
            />
            
            {/* Send button */}
            <div style={{ textAlign: 'center', marginTop: '15px' }}>
              <button
                onClick={async () => {
                  if (!osaSelection) return;
                  
                  try {
                    // Submit RSVP with comment in single request
                    const res = await fetch(`/api/hunt-invitations/${huntId}/rsvp`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        response: osaSelection === 'accepted' ? 'yes' : 'no',
                        comment: comment.trim(), // Include comment in RSVP submission
                        token,
                        recipientId,
                        testAsEmail: recipientEmail
                      })
                    });

                    if (res.ok) {
                      console.log('✅ RSVP och meddelande skickat!');
                      
                      // Invalidate queries to refresh recipient data
                      queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/participants`] });
                      queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/recipients`] });
                      queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}`] }); // Also invalidate main invitation data
                      queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${huntId}/recipient-status`, recipientEmail] }); // Invalidate recipient status
                      
                      // Clear form after successful submission
                      setComment('');
                      setOsaSelection(null);
                      
                      // Show success message without redirect for testing
                      alert('Tack för ditt svar! RSVP och meddelande har skickats.');
                    } else {
                      console.error('❌ RSVP failed');
                      alert('Kunde inte skicka svar. Försök igen.');
                    }
                  } catch (error) {
                    console.error('Error submitting RSVP:', error);
                    alert('Kunde inte skicka svar. Försök igen.');
                  }
                }}
                style={{
                  padding: '10px 20px',
                  borderRadius: '20px',
                  border: '1px solid #000000',
                  backgroundColor: '#000000',
                  color: '#ffffff',
                  fontSize: '14px',
                  fontFamily: 'Georgia, serif',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  minWidth: '100px',
                  opacity: osaSelection ? '1' : '0.3',
                  transform: buttonPulse ? 'scale(1.1)' : 'scale(1)'
                }}
                onMouseOver={(e) => {
                  if (osaSelection) {
                    e.currentTarget.style.backgroundColor = '#333333';
                  }
                }}
                onMouseOut={(e) => {
                  if (osaSelection) {
                    e.currentTarget.style.backgroundColor = '#000000';
                  }
                }}
              >
                Skicka ditt svar
              </button>
            </div>
          </div>
        </div>

          {/* Hunt Schedule Section */}
          <div className="full-invitation-section">
            <div className="schedule-content">
              {invitation?.huntDayConfigs && Array.isArray(invitation.huntDayConfigs) && invitation.huntDayConfigs.length > 0 ? (
                invitation.huntDayConfigs.filter((dayConfig: any) => {
                  // Determine if current recipient is a hundförare
                  const recipientParam = urlParams.get('recipient');
                  let currentRecipientData = null;
                  
                  if (recipientParam && participants.length > 0) {
                    // Try to find recipient by email first, then by ID
                    currentRecipientData = participants.find(p => p.recipientEmail === decodeURIComponent(recipientParam)) ||
                                         participants.find(p => p.id.toString() === recipientParam);
                  }
                  
                  // If recipient is hundförare, only show hunt days (not social events)
                  if (currentRecipientData && currentRecipientData.recipientRole === 'Hundförare') {
                    return dayConfig.isHuntDay; // Only show "Jaktdag" events
                  }
                  
                  // For hunters, show all events
                  return true;
                }).map((dayConfig: any, index: number) => {
                  const date = new Date(dayConfig.date);
                  const dayName = date.toLocaleDateString('sv-SE', { weekday: 'long' });
                  const formattedDate = date.toLocaleDateString('sv-SE', { 
                    day: 'numeric',
                    month: 'long'
                  });

                  return (
                    <div key={index} className="schedule-day">
                      <div className="schedule-day-header">
                        <div className="schedule-day-info">
                          <h3 className="schedule-day-name">{dayName} – {formattedDate}</h3>
                        </div>
                        <div className="schedule-time-badge">
                          <Clock className="time-icon" />
                          {dayConfig.time}
                        </div>
                      </div>
                      
                      <div className="schedule-day-tags">
                        {dayConfig.isArrivalDay && (
                          <span className="schedule-tag arrival-tag">
                            <UtensilsCrossed className="tag-icon" />
                            Socialt
                          </span>
                        )}
                        {dayConfig.isHuntDay && (
                          <span className="schedule-tag hunt-tag">
                            <Trees className="tag-icon" />
                            Jaktdag
                          </span>
                        )}
                      </div>

                      <div className="schedule-location">
                        <Target className="location-icon" />
                        <div className="location-details">
                          <span className="location-name">{dayConfig.meetingPoint}</span>
                          {dayConfig.googleMapsAddress && (
                            <div className="location-address">
                              {dayConfig.googleMapsAddress}
                              {dayConfig.mapsUrl && (
                                <a href={dayConfig.mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-link">
                                  (Öppna i Google Maps)
                                </a>
                              )}
                            </div>
                          )}
                          {dayConfig.drivingInstructions && (
                            <div className="driving-instructions">
                              <strong>Info:</strong> {dayConfig.drivingInstructions}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="no-schedule">Ingen detaljerad agenda tillgänglig</p>
              )}
            </div>
        </div>

          {/* Participants Section - only show if showParticipantsToAll is enabled */}
          {invitation?.showParticipantsToAll && (() => {
            // Hide participants section for hundförare and drev
            const recipientParam = urlParams.get('recipient');
            let currentRecipientData = null;
            
            if (recipientParam && participants.length > 0) {
              // Try to find recipient by email first, then by ID
              currentRecipientData = participants.find(p => p.recipientEmail === decodeURIComponent(recipientParam)) ||
                                   participants.find(p => p.id.toString() === recipientParam);
            }
            
            // Hide for hundförare and drev
            if (currentRecipientData && (currentRecipientData.recipientRole === 'Hundförare' || currentRecipientData.recipientRole === 'Drev')) {
              return false;
            }
            
            return true;
          })() && (
            <div className="full-invitation-section" style={{ margin: '10px auto 5px auto' }}>
              <div style={{ 
                position: 'relative',
                backgroundColor: 'transparent',
                borderRadius: '0px',
                marginBottom: '5px',
                border: '1px solid #d3d3d3',
                borderLeft: 'none',
                borderRight: 'none'
              }}>
                <div 
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '20px',
                    cursor: 'pointer',
                    fontFamily: 'Georgia, serif'
                  }}
                  onClick={() => setCollapsedSections(prev => ({ ...prev, participants: !prev.participants }))}
                >
                  <h3 style={{ 
                    fontFamily: 'Georgia, serif',
                    fontWeight: 'bold',
                    fontSize: '18px',
                    color: 'rgba(0, 0, 0, 1)',
                    margin: '0'
                  }}>
                    Deltagare
                  </h3>
                  <ChevronDown 
                    className={`transition-transform duration-200 ${collapsedSections.participants ? 'transform rotate-0' : 'transform rotate-180'}`}
                    size={24}
                  />
                </div>
                {!collapsedSections.participants && (
                  <div style={{ padding: '0 20px 20px 20px' }}>
                    {participants.filter(p => p.status === 'accepted').length > 0 ? (
                      <div>
                        {participants
                          .filter(p => p.status === 'accepted')
                          .map((participant, index) => (
                            <div 
                              key={index}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '8px 0',
                                borderBottom: index < participants.filter(p => p.status === 'accepted').length - 1 ? '1px solid #f0f0f0' : 'none'
                              }}
                            >
                              <div style={{
                                width: '20px',
                                height: '20px',
                                backgroundColor: '#10b981',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: '12px'
                              }}>
                                <svg 
                                  width="12" 
                                  height="12" 
                                  viewBox="0 0 24 24" 
                                  fill="none" 
                                  stroke="white" 
                                  strokeWidth="3" 
                                  strokeLinecap="round" 
                                  strokeLinejoin="round"
                                >
                                  <polyline points="20,6 9,17 4,12"></polyline>
                                </svg>
                              </div>
                              <span style={{
                                fontFamily: 'Georgia, serif',
                                fontSize: '14px',
                                color: '#000000'
                              }}>
                                {participant.personalMessage || participant.recipientName || 'Deltagare'}
                              </span>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <p style={{ 
                        fontFamily: 'Georgia, serif', 
                        fontSize: '14px', 
                        color: '#666666',
                        fontStyle: 'italic',
                        textAlign: 'center',
                        margin: '20px 0'
                      }}>
                        Inga bekräftelser ännu
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Information om jakten Section */}
          <div className="full-invitation-section" style={{ margin: '10px auto 20px auto' }}>
            <div style={{ 
              position: 'relative',
              backgroundColor: 'transparent',
              borderRadius: '0px',
              marginBottom: '20px',
              border: '1px solid #d3d3d3',
              borderLeft: 'none',
              borderRight: 'none'
            }}>
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '20px',
                  cursor: 'pointer',
                  fontFamily: 'Georgia, serif'
                }}
                onClick={() => setCollapsedSections(prev => ({ ...prev, huntInfo: !prev.huntInfo }))}
              >
                <h3 style={{ 
                  fontFamily: 'Georgia, serif',
                  fontWeight: 'bold',
                  fontSize: '18px',
                  color: 'rgba(0, 0, 0, 1)',
                  margin: '0'
                }}>
                  Information om jakten
                </h3>
                <ChevronDown 
                  className={`transition-transform duration-200 ${collapsedSections.huntInfo ? 'transform rotate-0' : 'transform rotate-180'}`}
                  size={24}
                />
              </div>
              {!collapsedSections.huntInfo && (
                <div style={{ padding: '0 20px 20px 20px' }}>
                  
                  {/* Jaktmark */}
                  {property?.name && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>
                        Jaktmark
                      </h4>
                      <p style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.6' }}>
                        {property.name}
                      </p>
                    </div>
                  )}
                  
                  {/* Tillåtet vilt */}
                  <div style={{ marginBottom: '20px' }}>
                    <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>
                      Tillåtet vilt
                    </h4>
                    <p style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.2' }}>
                      Älg, Rådjur, Räv
                    </p>
                  </div>
                  
                  {/* Radio */}
                  {invitation?.radioFrequency && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>
                        Radio
                      </h4>
                      <p style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.6' }}>
                        {invitation.radioFrequency}
                      </p>
                    </div>
                  )}
                  
                  {/* Additional Notes */}
                  {invitation?.additionalNotes && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>
                        Övrig information
                      </h4>
                      <p style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                        {invitation.additionalNotes}
                      </p>
                    </div>
                  )}
                  
                  {/* Säkerhet och regler */}
                  {invitation?.securityDetails && (
                    <div style={{ marginBottom: '20px' }}>
                      <h4 style={{ fontFamily: 'Georgia, serif', fontSize: '16px', fontWeight: 'bold', marginBottom: '10px' }}>
                        Säkerhet och regler
                      </h4>
                      <p style={{ fontFamily: 'Georgia, serif', fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                        {invitation.securityDetails}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Contact & RSVP Section */}
          <div className="full-invitation-section" style={{ margin: '20px auto', width: 'calc(100% - 80px)', maxWidth: '600px' }}>
            <div className="contact-rsvp-grid">
              {/* Contact Information */}
              <div className="contact-section">
                <h3 className="contact-title">Inbjudan skickad av:</h3>
                <div className="contact-hosts">
                  {invitation?.huntHosts && Array.isArray(invitation.huntHosts) && invitation.huntHosts.length > 0 ? (
                    invitation.huntHosts.map((host: any, index: number) => (
                      <div key={index} className="contact-host">
                        <Mail className="contact-host-icon" />
                        <div className="contact-host-name">
                          {host.firstName} {host.lastName}
                        </div>
                        {invitation.huntLeaderPhone && (
                          <a href={`tel:${invitation.huntLeaderPhone}`} className="contact-host-phone">
                            {invitation.huntLeaderPhone}
                          </a>
                        )}
                        {host.email && (
                          <a href={`mailto:${host.email}`} className="contact-host-email">
                            {host.email}
                          </a>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="contact-host">
                      <Mail className="contact-host-icon" />
                      <div className="contact-host-name">
                        {invitation.huntLeaderName || 'Jaktvärd'}
                      </div>
                      {invitation.huntLeaderPhone && (
                        <a href={`tel:${invitation.huntLeaderPhone}`} className="contact-host-phone">
                          {invitation.huntLeaderPhone}
                        </a>
                      )}
                      {invitation.huntLeaderEmail && (
                        <a href={`mailto:${invitation.huntLeaderEmail}`} className="contact-host-email">
                          {invitation.huntLeaderEmail}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
        </div>
        
        {/* Action buttons removed per user request */}
        
          {/* Footer section */}
          <div className="footer-section">
            <div className="huntbase-logo">
              <img src={huntcenterLogo} alt="Huntcenter" />
            </div>
            <div className="footer-text">
              Inbjudan skapad i Huntcenter. Registrera dig gärna innan jakten på <a href="https://www.huntcenter.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntcenter.se</a>
            </div>
          </div>
          

        </div>
      </div>
    );
  }

  // Regular Save the Date view - New flexbox layout
  return (
    <div 
      className="save-the-date-container"
      style={{
        '--custom-bg-image': invitation?.backgroundImageUrl ? `url(${invitation.backgroundImageUrl})` : 'none',
        '--content-bg-image': contentBackground?.imageUrl ? `url(${contentBackground.imageUrl})` : 'none'
      } as React.CSSProperties}
    >
      {/* Header image */}
      <img 
        src={(property as any)?.backgroundImageUrl || invitation?.headerImageUrl || "/save-the-date-images/img_0701-1-3.png"}
        className="header-image" 
        alt="Hunting property"
      />
      
      <div className="save-the-date-content">
        {/* SAVE THE DATE text positioned below image */}
        <div className="save-the-date-badge">
          <span className="save-the-date-text">– SAVE THE DATE –</span>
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
          {invitation.description || `Välkomstmiddag på fredagen kl. 18:00 (Klädsel: Kavaj). Dagen efter jagar vi klövvilt på minst två såtar. Efter sått samlas vi för lunch, och därefter fortsätter vi med ytterligare ett såt. Allt med`}
        </div>
        
        {/* Action buttons */}
        <div className="action-buttons">
          <button 
            className="action-button save-date-btn"
            onClick={handleSaveTheDate}
          >
            Save the date
          </button>
          <button 
            className="action-button property-btn"
            onClick={handleHuntAreaClick}
          >
            Se jaktmarken
          </button>
        </div>
        
        {/* Host section */}
        <div className="host-section">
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
        
        {/* Footer section */}
        <div className="footer-section">
          <div className="huntbase-logo">
            <img src={huntcenterLogo} alt="HuntAi" />
          </div>
          <div className="footer-text">
            Inbjudan skapad i HuntAi. Registrera dig gärna innan jakten på <a href="https://www.huntai.se" target="_blank" rel="noopener noreferrer" className="footer-link">www.huntai.se</a>
          </div>
        </div>
        

      </div>
    </div>
  );
}