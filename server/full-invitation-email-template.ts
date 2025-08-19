import * as fs from 'fs';

interface FullInvitationEmailData {
  huntTitle: string;
  huntDate: string;
  huntEndDate?: string;
  huntTime?: string;
  endTime?: string;
  propertyName: string;
  meetingPoint?: string;
  huntHosts?: Array<{ firstName: string; lastName: string }>;
  recipientName?: string;
  hostedUrl: string;
  fullInvitationUrl: string;
  creator?: any;
  rsvpDeadline?: string;
  letterImageBase64?: string;
  personalMessage?: string;
}

// Function to generate ICS calendar content for full invitation
function generateICSContent(data: FullInvitationEmailData): string {
  const now = new Date();
  const dtStamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  
  // Use hunt date or fallback to a future date
  let startDate = new Date('2025-08-08');
  if (data.huntDate && !isNaN(new Date(data.huntDate).getTime())) {
    startDate = new Date(data.huntDate);
  }
  
  // For full-day events, use the end date if provided, otherwise default to single day
  let endDate = new Date(startDate);
  if (data.huntEndDate && !isNaN(new Date(data.huntEndDate).getTime())) {
    endDate = new Date(data.huntEndDate);
    // For full-day events, DTEND should be the day AFTER the last day
    endDate.setDate(endDate.getDate() + 1);
  } else {
    // Single day event - end date is the day after start date
    endDate.setDate(startDate.getDate() + 1);
  }
  
  // Format dates as YYYYMMDD for full-day events
  const formatDateOnly = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  };
  
  const dtStart = formatDateOnly(startDate);
  const dtEnd = formatDateOnly(endDate);
  
  const summary = data.huntTitle || 'Jaktinbjudan';
  const description = `Jakt på ${data.propertyName || 'jaktmark'}\\n\\nMötesplats: ${data.meetingPoint || 'Se inbjudan'}\\n\\nArrangör: ${data.huntHosts && data.huntHosts.length > 0 ? data.huntHosts.map(h => `${h.firstName} ${h.lastName}`).join(', ') : 'Fredrik & Marie'}`;
  const location = data.meetingPoint || data.propertyName || 'Se inbjudan för detaljer';
  
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Huntcenter//Hunt Invitation//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
UID:hunt-${now.getTime()}@huntcenter.se
DTSTAMP:${dtStamp}
DTSTART;VALUE=DATE:${dtStart}
DTEND;VALUE=DATE:${dtEnd}
SUMMARY:${summary}
DESCRIPTION:${description}
LOCATION:${location}
STATUS:CONFIRMED
SEQUENCE:0
END:VEVENT
END:VCALENDAR`;
}

export function generateFullInvitationEmailHTML(data: FullInvitationEmailData): string {
  // Load the letter background image as base64
  let letterImageBase64 = '';
  try {
    const imagePath = 'attached_assets/Figma/Save the date Clean/images/letter.jpg';
    const imageBuffer = fs.readFileSync(imagePath);
    letterImageBase64 = imageBuffer.toString('base64');
  } catch (error) {
    console.error('Error loading letter background:', error);
    // Fallback if image not found
    letterImageBase64 = '';
  }

  // Load the Huntcenter logo SVG
  let huntcenterLogo = '';
  try {
    const logoPath = 'attached_assets/Figma/Huntbase_liggande.svg';
    huntcenterLogo = fs.readFileSync(logoPath, 'utf8');
  } catch (error) {
    console.error('Error loading Huntcenter logo:', error);
    // Fallback SVG if logo not found
    huntcenterLogo = '<svg width="120" height="40" viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg"><text x="60" y="25" text-anchor="middle" fill="rgba(249, 115, 21, 1)" font-family="Georgia" font-size="16" font-weight="bold">HUNTCENTER</text></svg>';
  }

  // Format the hunt date with support for date ranges: "29-30 augusti 2025"
  let formattedDate = 'Datum ej angivet';
  if (data.huntDate) {
    try {
      const huntDate = new Date(data.huntDate);
      const huntEndDate = data.huntEndDate ? new Date(data.huntEndDate) : null;
      
      if (!isNaN(huntDate.getTime())) {
        if (huntEndDate && !isNaN(huntEndDate.getTime()) && huntEndDate.getTime() !== huntDate.getTime()) {
          // Multi-day hunt - show date range
          const startDay = huntDate.getDate();
          const endDay = huntEndDate.getDate();
          const month = huntDate.toLocaleDateString('sv-SE', { month: 'long' });
          const year = huntDate.getFullYear();
          
          if (huntDate.getMonth() === huntEndDate.getMonth() && huntDate.getFullYear() === huntEndDate.getFullYear()) {
            // Same month and year
            formattedDate = `${startDay}-${endDay} ${month} ${year}`;
          } else {
            // Different months or years
            formattedDate = huntDate.toLocaleDateString('sv-SE', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            }) + ' - ' + huntEndDate.toLocaleDateString('sv-SE', {
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            });
          }
        } else {
          // Single day hunt
          formattedDate = huntDate.toLocaleDateString('sv-SE', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          });
        }
      }
    } catch (error) {
      console.error('Error formatting hunt date:', error);
    }
  }

  // Format RSVP deadline exactly as in Figma: "OSA: 5 augusti 2025"
  let formattedRsvpDeadline = 'OSA: 5 augusti 2025';
  if (data.rsvpDeadline) {
    try {
      const rsvpDate = new Date(data.rsvpDeadline);
      if (!isNaN(rsvpDate.getTime())) {
        formattedRsvpDeadline = `OSA: ${rsvpDate.toLocaleDateString('sv-SE', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        })}`;
      }
    } catch (error) {
      console.error('Error formatting RSVP deadline:', error);
      formattedRsvpDeadline = 'OSA: 5 augusti 2025';
    }
  }

  // Hunt hosts names exactly as in Figma: "Fredrik & Marie"
  const huntHostsNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName || 'Fredrik'}`).join(' & ')
    : 'Fredrik & Marie';

  // Recipient name - use personal message to override if available (for couples)
  const recipientDisplayName = data.personalMessage || data.recipientName || 'Jörgen Lannerstedt';

  // Hunt host signatures for footer
  const huntHostSignatures = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName} ${host.lastName}`).join(', ')
    : '';

  return `
<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Inbjudan till jakt - ${data.huntTitle}</title>
  <style>
    /* Add font files for Georgia */
    @font-face {
      font-family: 'Georgia';
      font-weight: normal;
      font-style: normal;
    }

    /* Add font files for Helvetica Neue */
    @font-face {
      font-family: 'Helvetica Neue';
      font-weight: normal;
      font-style: normal;
    }
    
    :root {
      --font-family-georgia: 'Georgia', serif;
      --font-family-helvetica-neue: 'Helvetica Neue', Arial, sans-serif;
      --text-black: rgba(0, 0, 0, 1);
      --text-white: rgba(255, 255, 255, 1);
    }

    .text-black {
      color: var(--text-black);
    }

    .text-white {
      color: var(--text-white);
    }

    /* CSS Reset */
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      width: 100%;
      min-height: 100vh;
      overflow-x: hidden;
      font-family: var(--font-family-georgia);
    }

    img {
      max-width: 100%;
      height: auto;
    }

    .clean-1 {
      background-color: rgba(255, 255, 255, 1);
      position: relative;
      max-width: 600px;
      margin: 0 auto;
      min-height: 800px;
      padding: 40px;
      background-image: url('data:image/png;base64,${letterImageBase64}');
      background-size: contain;
      background-position: center;
      background-repeat: no-repeat;
    }

    /* Main container styles */
    .email-wrapper {
      text-align: center;
      padding: 40px 20px;
      background-color: white;
    }

    .huntbase-header {
      margin-bottom: 0px;
      text-align: center;
    }

    .huntbase-logo-header {
      display: block;
      text-align: center;
      margin-bottom: 40px;
    }

    .huntbase-logo-header svg {
      height: 28px;
      width: auto;
      max-width: 150px;
    }

    .se-din-inbjudan {
      border: 1px solid #333;
      padding: 12px 24px;
      text-decoration: none;
      color: #333;
      font-family: var(--font-family-helvetica-neue);
      font-size: 12px;
      letter-spacing: 0.2em;
      font-weight: 500;
      display: inline-block;
      text-align: center;
      margin-bottom: 20px;
      border-radius: 25px;
    }

    .letter-container {
      max-width: 520px;
      margin: 0 auto 20px auto;
      position: relative;
      background-image: url('data:image/jpeg;base64,${letterImageBase64}');
      background-size: contain;
      background-position: center;
      background-repeat: no-repeat;
      min-height: 400px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .recipient-name {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      text-align: center;
      margin: 0;
      font-weight: normal;
    }

    .preview-text {
      font-weight: normal;
    }

    .actual-name {
      font-weight: bold;
    }

    .hunt-details {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 520px;
      margin: 0 auto 30px auto;
      gap: 40px;
    }

    .hunt-date {
      font-family: var(--font-family-georgia);
      font-size: 28px;
      color: #333;
      margin: 0;
    }

    .hunt-title {
      font-family: var(--font-family-georgia);
      font-size: 28px;
      color: #333;
      margin: 0;
    }

    .property-name {
      font-family: var(--font-family-georgia);
      font-size: 20px;
      color: #666;
      margin: 5px 0 0 0;
      font-style: italic;
    }

    .letter-container {
      max-width: 520px;
      margin: 0 auto 20px auto;
      position: relative;
      background-image: url('data:image/jpeg;base64,${letterImageBase64}');
      background-size: contain;
      background-position: center;
      background-repeat: no-repeat;
      min-height: 400px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .recipient-name {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      text-align: center;
      margin: 0;
      font-weight: normal;
    }

    .hunt-details {
      display: flex;
      justify-content: space-between;
      align-items: center;
      max-width: 520px;
      margin: 0 auto 30px auto;
      gap: 40px;
    }

    .hunt-location {
      font-family: var(--font-family-georgia);
      font-size: 16px;
      color: #666;
      margin-bottom: 20px;
      font-style: italic;
    }

    .save-the-date-button {
      background-color: #e5e5e5;
      color: #555;
      padding: 12px 24px;
      border-radius: 25px;
      font-family: var(--font-family-georgia);
      font-size: 16px;
      font-weight: 700;
      display: inline-block;
      margin-bottom: 30px;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 0.3s ease;
      border: none;
    }
    
    .save-the-date-button:hover {
      background-color: #d0d0d0;
      color: #333;
      text-decoration: none;
    }

    .footer-section {
      max-width: 520px;
      margin: 0 auto;
      text-align: center;
    }

    .host-info {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      margin-bottom: 5px;
      font-style: italic;
    }

    .hunt-description {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      margin-bottom: 5px;
      font-style: italic;
    }

    .rsvp-info {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      margin-bottom: 20px;
      font-style: italic;
    }

    .footer-text {
      font-family: var(--font-family-georgia);
      font-size: 16px;
      color: #666;
      margin: 5px 0;
      font-weight: bold;
    }

    .footer-signature {
      font-family: var(--font-family-georgia);
      font-size: 12px;
      color: #666;
      margin: 5px 0;
    }

    .inbjudan-till-jakt-button {
      background-color: #f97316;
      color: white;
      border: none;
      padding: 12px 24px;
      text-decoration: none;
      font-family: var(--font-family-helvetica-neue);
      font-size: 12px;
      letter-spacing: 0.2em;
      font-weight: 500;
      display: inline-block;
      text-align: center;
      margin-bottom: 20px;
      border-radius: 25px;
    }

    @media (max-width: 1440px) {
      .clean-1 {
        padding-left: 24px;
        padding-right: 24px;
      }
    }

    @media (max-width: 768px) {
      .clean-1 {
        padding-left: 16px;
        padding-right: 16px;
      }
    }
  </style>
</head>
<body>
  <div class="email-wrapper">
    <!-- Huntcenter Header -->
    <div class="huntbase-header">
      <div class="huntbase-logo-header">
        ${huntcenterLogo}
      </div>
      <a href="${data.fullInvitationUrl}" target="_blank" rel="noopener noreferrer" class="inbjudan-till-jakt-button">INBJUDAN TILL JAKT</a>
    </div>

    <!-- Letter with Recipient Name -->
    <div class="letter-container">
      <h1 class="recipient-name">${recipientDisplayName}</h1>
    </div>

    <!-- Hunt Details -->
    <div class="hunt-details">
      <div class="hunt-date">${formattedDate}</div>
      <div class="hunt-title">${data.huntTitle}</div>
    </div>

    <!-- Save the Date Button -->
    <a href="data:text/calendar;charset=utf8,${encodeURIComponent(generateICSContent(data))}" 
       download="${data.huntTitle ? data.huntTitle.replace(/[^a-zA-Z0-9]/g, '_') : 'Hunt'}_${formattedDate.replace(/\s+/g, '_')}.ics"
       class="save-the-date-button">Save the date</a>

    <!-- Footer Section -->
    <div class="footer-section">
      <div class="footer-text">Inbjudan skickat av: ${huntHostSignatures}</div>
      <div class="footer-signature">
        Inbjudan skapad i <a href="${data.fullInvitationUrl}" style="color: #666; text-decoration: underline;">Huntcenter</a>
      </div>
    </div>
  </div>
</body>
</html>
  `;
}