interface HuntInvitationData {
  huntTitle: string;
  huntDate: string;
  huntEndDate?: string;
  huntTime: string;
  endTime: string;
  propertyName: string;
  meetingPoint: string;
  recipientName: string;
  recipientFirstName?: string;
  recipientLastName?: string;
  huntLeaderName: string;
  huntLeaderPhone: string;
  huntLeaderEmail: string;
  huntHosts?: Array<{ firstName: string; lastName: string; phone?: string; email?: string; isPrimary?: boolean }>;
  allowedAnimals: string[];
  securityDetails: string;
  drivingInstructions: string;
  description?: string;
  logoUrl?: string;
  headerImageUrl?: string;
  rsvpDeadline?: string;
  rsvpLink?: string;
  invitationType?: string;
}

export function generateSaveTheDateHTML(data: HuntInvitationData): string {
  // Use huntDate as the start date for display - ensure we have a valid date
  let formattedDate = 'Datum ej angivet';
  
  if (data.huntDate) {
    try {
      // Handle both Date objects and ISO strings
      const huntDate = typeof data.huntDate === 'string' ? new Date(data.huntDate) : data.huntDate;
      if (huntDate && !isNaN(huntDate.getTime())) {
        formattedDate = huntDate.toLocaleDateString('sv-SE', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
      }
    } catch (error) {
      console.error('Error formatting hunt date:', error);
    }
  }

  // Use huntEndDate for RSVP deadline (Slutdatum)
  const rsvpDeadline = data.huntEndDate ? new Date(data.huntEndDate) : null;
  const formattedRsvpDeadline = rsvpDeadline && !isNaN(rsvpDeadline.getTime()) ? 
    rsvpDeadline.toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' }) : 'Datum ej angivet';

  // Get hunt hosts names for display (full names) - filter out empty names
  const huntHostsNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName || ''} ${host.lastName || ''}`.trim()).filter(name => name).join(', ')
    : '';

  // Get hunt hosts first names only for welcome message - filter out empty names
  const huntHostsFirstNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => host.firstName || '').filter(name => name).join(', ')
    : '';

  // Generate calendar download URL for .ics file
  const calendarData = encodeURIComponent(JSON.stringify({
    title: data.huntTitle,
    date: data.huntDate,
    time: data.huntTime || '08:00',
    location: data.propertyName,
    description: data.description || `Jaktinbjudan: ${data.huntTitle}`
  }));
  const calendarDownloadUrl = `${process.env.BASE_URL || 'https://huntbase.com'}/api/calendar-download?data=${calendarData}`;

  return `
<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Save the Date - ${data.huntTitle}</title>
  <style>
    /* Email-safe CSS with Georgia font fallback */
    @import url('https://fonts.googleapis.com/css2?family=Georgia:wght@400;700&display=swap');
    
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: Georgia, 'Times New Roman', serif;
      background-color: #f5f5f5;
      margin: 0;
      padding: 20px;
    }
    
    .save-the-date-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      position: relative;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
    
    .background {
      background-color: #fffcef;
      padding: 40px 30px;
      position: relative;
    }
    
    .save-the-date-badge {
      background-color: #f97315;
      color: white;
      padding: 12px 24px;
      border-radius: 25px;
      font-size: 16px;
      font-weight: 700;
      text-align: center;
      margin: 20px auto 30px auto;
      display: inline-block;
      width: fit-content;
      text-decoration: none;
      cursor: pointer;
      transition: background-color 0.3s ease;
    }
    
    .save-the-date-badge:hover {
      background-color: #e06412;
      color: white;
      text-decoration: none;
    }
    
    .save-the-date-container-center {
      text-align: center;
    }
    
    .header-image {
      width: 100%;
      height: 200px;
      object-fit: cover;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    
    .hunt-date {
      font-size: 34px;
      font-weight: normal;
      color: #000000;
      margin-bottom: 10px;
      text-align: center;
    }
    
    .hunt-title {
      font-size: 24px;
      font-weight: normal;
      color: #000000;
      margin-bottom: 20px;
      text-align: center;
    }
    
    .hunt-hosts {
      font-size: 16px;
      font-weight: 700;
      color: #000000;
      margin-bottom: 20px;
      text-align: center;
    }
    
    .rsvp-deadline {
      font-size: 16px;
      font-weight: normal;
      color: #000000;
      margin-bottom: 30px;
      text-align: center;
    }
    
    .description {
      font-size: 16px;
      line-height: 22px;
      color: #000000;
      margin-bottom: 30px;
      text-align: center;
      padding: 0 20px;
    }
    
    .footer-info {
      font-size: 11px;
      line-height: 22px;
      color: #000000;
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e3e3e3;
    }
    
    .footer-info a {
      color: #000000;
      text-decoration: underline;
    }
    
    .bottom-logo {
      text-align: center;
      margin-top: 10px;
    }
    
    .bottom-logo svg {
      width: 80px;
      height: auto;
    }
    
    .sent-by {
      font-size: 11px;
      color: #000000;
      text-align: center;
      margin-top: 5px;
    }
    
    /* Mobile responsive */
    @media (max-width: 768px) {
      .save-the-date-container {
        margin: 10px;
      }
      
      .background {
        padding: 30px 20px;
      }
      
      .hunt-date {
        font-size: 28px;
      }
      
      .hunt-title {
        font-size: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="save-the-date-container">
    <div class="background">
      <!-- Centered Save the Date Badge -->
      <div class="save-the-date-container-center">
        <a href="${calendarDownloadUrl}" class="save-the-date-badge" style="color: white; text-decoration: none;">Save the date</a>
      </div>
      
      <!-- Header Image -->
      ${data.headerImageUrl ? `<img src="${data.headerImageUrl}" alt="Jaktbild" class="header-image">` : ''}
      
      <!-- Hunt Date -->
      <div class="hunt-date">${formattedDate}</div>
      
      <!-- Hunt Title -->
      <div class="hunt-title">${data.huntTitle}</div>
      
      <!-- Hunt Hosts -->
      ${huntHostsNames ? `<div class="hunt-hosts">${huntHostsNames}</div>` : ''}
      
      <!-- Invitee Name -->
      <div class="hunt-hosts">${data.recipientName === 'Förhandsgranskning' ? 'Ditt Namn' : data.recipientName}</div>
      
      <!-- Description for Save the Date -->
      ${data.description ? `<div class="description">${data.description.replace(/\n/g, '<br>')}</div>` : ''}
      
      <!-- RSVP Deadline -->
      <div class="rsvp-deadline">O.S.A senast ${formattedRsvpDeadline}</div>
      
      <!-- Default Welcome Message if no description -->
      ${!data.description ? `<div class="description">
        Vi hoppas att få se dig på som gäst på ${data.huntTitle.toLowerCase()} på ${data.propertyName}. Vi planerar välkomstmiddag på kvällen och jakt med kula hela dagen efter. Under jakten bjuds på lunch.
        <br><br>
        Varmt välkommen!
        ${huntHostsFirstNames ? `<br><br>${huntHostsFirstNames}` : ''}
      </div>` : ''}
      
      <!-- First Line -->
      <div style="border-top: 1px solid #e3e3e3; margin: 30px 0 20px 0;"></div>
      
      <!-- Bottom Logo under the first line -->
      <div class="bottom-logo">
        <svg width="80" height="21" viewBox="0 0 815.28 210.2">
          <defs>
            <style>
              .cls-1 { fill: #595959; }
              .cls-2 { fill: #f97315; }
            </style>
          </defs>
          <g>
            <path class="cls-2" d="M151.49,0H58.7C26.28,0,0,26.28,0,58.7v92.79c0,32.42,26.28,58.7,58.7,58.7h92.79c32.42,0,58.7-26.28,58.7-58.7V58.7c0-32.42-26.28-58.7-58.7-58.7ZM195.95,150.37c0,25.13-20.44,45.57-45.57,45.57H59.82c-25.13,0-45.57-20.44-45.57-45.57V59.82c0-25.13,20.44-45.57,45.57-45.57h90.55c25.13,0,45.57,20.44,45.57,45.57v90.55Z"/>
            <path class="cls-1" d="M280.58,65.5v62.57h-14.52V96.32h-31.94v31.75h-14.52V65.5h14.52v18.58h31.94V65.5h14.52Z"/>
            <path class="cls-1" d="M327.45,95.84c0,5.93-1.8,10.63-5.41,14.1-3.61,3.47-8.45,5.21-14.52,5.21s-10.91-1.74-14.52-5.21c-3.61-3.47-5.41-8.17-5.41-14.1V65.5h14.52v30.34c0,2.41.63,4.29,1.9,5.64,1.27,1.35,3.02,2.03,5.25,2.03s3.98-.68,5.25-2.03c1.27-1.35,1.9-3.23,1.9-5.64V65.5h14.52v30.34h.02Z"/>
            <path class="cls-1" d="M374.32,65.5v62.57h-12.14l-26.67-35.82v35.82h-14.52V65.5h12.14l26.67,35.82V65.5h14.52Z"/>
            <path class="cls-1" d="M425.81,65.5v12.14h-25.72v50.43h-14.52V77.64h-25.72V65.5h65.96Z"/>
            <path class="cls-1" d="M486.53,95.84c0,5.57-1.19,10.35-3.56,14.34-2.37,3.99-5.64,7.04-9.81,9.15-4.17,2.11-8.8,3.17-13.9,3.17H431.5V65.5h27.76c5.1,0,9.73,1.06,13.9,3.17,4.17,2.11,7.44,5.16,9.81,9.15,2.37,3.99,3.56,8.77,3.56,14.34v-.32Zm-14.52,0c0-3.8-.95-6.77-2.84-8.92-1.9-2.15-4.57-3.23-8.02-3.23h-14.76v24.3h14.76c3.45,0,6.12-1.08,8.02-3.23,1.9-2.15,2.84-5.12,2.84-8.92Z"/>
            <path class="cls-1" d="M534.17,95.84c0,5.57-1.03,10.35-3.08,14.34-2.05,3.99-4.89,7.04-8.5,9.15-3.61,2.11-7.69,3.17-12.22,3.17H489.2V65.5h21.17c4.53,0,8.61,1.06,12.22,3.17,3.61,2.11,6.45,5.16,8.5,9.15,2.05,3.99,3.08,8.77,3.08,14.34v-.32Zm-14.52,0c0-3.8-.71-6.77-2.14-8.92-1.43-2.15-3.42-3.23-5.97-3.23h-8.18v24.3h8.18c2.55,0,4.54-1.08,5.97-3.23,1.43-2.15,2.14-5.12,2.14-8.92Z"/>
            <path class="cls-1" d="M570.98,115.07l-4.76-11.42h-22.54l-4.76,11.42h-15.96L544.58,65.5h14.52l21.84,49.57h-9.96Zm-19.37-23.08h13.18l-6.59-15.81-6.59,15.81Z"/>
            <path class="cls-1" d="M599.66,109.17c2.7,0,4.89-.63,6.59-1.9,1.7-1.27,2.54-3.02,2.54-5.25s-.84-3.98-2.54-5.25c-1.7-1.27-3.89-1.9-6.59-1.9h-13.66v14.3h13.66Zm0-23.56c2.7,0,4.73-.55,6.11-1.66,1.38-1.11,2.06-2.62,2.06-4.53s-.69-3.42-2.06-4.53c-1.38-1.11-3.42-1.66-6.11-1.66h-13.66v12.38h13.66Zm14.52,4.29c3.49,1.59,6.2,3.89,8.11,6.91,1.91,3.02,2.86,6.43,2.86,10.23,0,5.89-1.94,10.63-5.81,14.22-3.87,3.59-9.47,5.39-16.8,5.39h-27.84V65.5h26.67c6.85,0,12.22,1.59,16.1,4.76,3.88,3.17,5.81,7.44,5.81,12.8,0,3.33-.79,6.2-2.38,8.61-1.59,2.41-3.64,4.29-6.15,5.65h-.57v-.02Z"/>
            <path class="cls-1" d="M658.84,115.07l-4.76-11.42h-22.54l-4.76,11.42h-15.96L632.44,65.5h14.52l21.84,49.57h-9.96Zm-19.37-23.08h13.18l-6.59-15.81-6.59,15.81Z"/>
            <path class="cls-1" d="M692.75,122.5c-4.45,0-8.45-.79-12.06-2.38-3.61-1.59-6.67-3.88-9.23-6.91l8.34-8.82c1.75,2.06,3.77,3.64,6.07,4.76,2.3,1.12,4.73,1.66,7.28,1.66,2.55,0,4.57-.48,6.07-1.43,1.5-.95,2.22-2.22,2.22-3.8,0-1.91-.95-3.34-2.86-4.29-1.91-.95-4.73-1.91-8.5-2.86-4.53-1.11-8.18-2.78-10.95-5.01-2.78-2.22-4.17-5.37-4.17-9.39,0-2.94.87-5.57,2.62-7.88,1.75-2.3,4.21-4.09,7.36-5.37,3.16-1.27,6.71-1.9,10.67-1.9,3.65,0,7.04.63,10.23,1.9,3.18,1.27,5.93,3.1,8.26,5.49l-7.76,8.82c-1.51-1.59-3.18-2.78-5.01-3.56-1.83-.79-3.8-1.19-5.89-1.19-2.38,0-4.25.48-5.61,1.43-1.35.95-2.03,2.22-2.03,3.8,0,1.67.87,2.94,2.62,3.8,1.75.87,4.41,1.75,7.96,2.62,4.29,1.03,7.8,2.62,10.55,4.76,2.74,2.14,4.09,5.25,4.09,9.31,0,2.94-.87,5.57-2.62,7.88-1.75,2.3-4.21,4.09-7.36,5.37-3.16,1.27-6.71,1.9-10.67,1.9h-.02Z"/>
            <path class="cls-1" d="M734.93,115.07V88.19h28.7v26.88h-14.52V100.43h-28.7v14.64h-14.52V65.5h65.96v12.14h-51.44v10.55h14.52Z"/>
            <path class="cls-1" d="M815.28,115.07h-64.8v-7.36l31.27-30.03h-30.51V65.5h62.04v7.36l-31.27,30.03h33.27v12.18Z"/>
          </g>
        </svg>
      </div>
      
      <!-- Footer Information below logo -->
      <div class="footer-info">
        Inbjudan skapad i Huntbase. Registrera dig gärna innan jakten på <a href="https://www.huntbase.se">www.huntbase.se</a>
      </div>

    </div>
  </div>
</body>
</html>`;
}

export function generateHuntInvitationHTML(data: HuntInvitationData): string {
  
  const huntDate = new Date(data.huntDate);
  const formattedDate = isNaN(huntDate.getTime()) ? 'Datum ej angivet' : huntDate.toLocaleDateString('sv-SE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const formattedEndDate = data.huntEndDate ? 
    new Date(data.huntEndDate).toLocaleDateString('sv-SE', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }) : null;

  return `
<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Jaktinbjudan - ${data.huntTitle}</title>
  <style>
    /* Email-safe CSS with inline fallbacks */
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #333333;
      background-color: #f5f5f5;
    }
    
    .email-container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    
    .header {
      background: linear-gradient(135deg, #2d4a22 0%, #4a7c59 100%);
      color: white;
      padding: 40px 30px;
      text-align: center;
      position: relative;
    }
    
    .header::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-image: url('${data.headerImageUrl || ''}');
      background-size: cover;
      background-position: center;
      opacity: 0.3;
      z-index: 1;
    }
    
    .header-content {
      position: relative;
      z-index: 2;
    }
    
    .logo {
      max-width: 150px;
      height: auto;
      margin-bottom: 20px;
    }
    
    .hunt-title {
      font-size: 28px;
      font-weight: bold;
      margin: 0 0 10px 0;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
    }
    
    .hunt-subtitle {
      font-size: 18px;
      margin: 0;
      opacity: 0.9;
    }
    
    .content {
      padding: 40px 30px;
    }
    
    .greeting {
      font-size: 18px;
      margin-bottom: 25px;
      color: #2d4a22;
    }
    
    .info-section {
      background-color: #f8faf9;
      border-left: 4px solid #4a7c59;
      padding: 20px;
      margin: 25px 0;
      border-radius: 0 8px 8px 0;
    }
    
    .info-title {
      font-size: 16px;
      font-weight: bold;
      color: #2d4a22;
      margin: 0 0 15px 0;
      display: flex;
      align-items: center;
    }
    
    .info-icon {
      font-size: 20px;
      margin-right: 10px;
    }
    
    .info-detail {
      margin: 8px 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    .info-label {
      font-weight: 600;
      color: #555;
      min-width: 120px;
    }
    
    .info-value {
      color: #333;
      text-align: right;
      flex: 1;
    }
    
    .animals-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    
    .animal-tag {
      background-color: #4a7c59;
      color: white;
      padding: 4px 12px;
      border-radius: 16px;
      font-size: 14px;
      font-weight: 500;
    }
    
    .rsvp-section {
      background: linear-gradient(135deg, #ff7800 0%, #ff9533 100%);
      color: white;
      padding: 25px;
      text-align: center;
      margin: 30px 0;
      border-radius: 8px;
    }
    
    .rsvp-button {
      display: inline-block;
      background-color: white;
      color: #ff7800;
      padding: 15px 30px;
      text-decoration: none;
      border-radius: 25px;
      font-weight: bold;
      font-size: 16px;
      margin-top: 15px;
      transition: transform 0.2s;
    }
    
    .rsvp-button:hover {
      transform: translateY(-1px);
    }
    
    .security-section {
      background-color: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 8px;
      padding: 20px;
      margin: 25px 0;
    }
    
    .security-title {
      color: #dc2626;
      font-weight: bold;
      margin-bottom: 15px;
      display: flex;
      align-items: center;
    }
    
    .security-content {
      color: #555;
      font-size: 14px;
      white-space: pre-line;
    }
    
    .contact-section {
      background-color: #f0f7ff;
      border-radius: 8px;
      padding: 20px;
      margin: 25px 0;
    }
    
    .footer {
      background-color: #2d4a22;
      color: white;
      padding: 30px;
      text-align: center;
      font-size: 14px;
    }
    
    .footer-logo {
      max-width: 100px;
      height: auto;
      margin-bottom: 15px;
      opacity: 0.8;
    }
    
    /* Mobile responsiveness */
    @media (max-width: 600px) {
      .email-container {
        margin: 0;
        border-radius: 0;
      }
      
      .header {
        padding: 30px 20px;
      }
      
      .content {
        padding: 30px 20px;
      }
      
      .hunt-title {
        font-size: 24px;
      }
      
      .info-detail {
        flex-direction: column;
        align-items: flex-start;
      }
      
      .info-value {
        text-align: left;
        margin-top: 5px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <!-- Header -->
    <div class="header">
      <div class="header-content">
        ${data.logoUrl ? `<img src="${data.logoUrl}" alt="Huntbase" class="logo">` : ''}
        <h1 class="hunt-title">${data.huntTitle}</h1>
        <p class="hunt-subtitle">${data.propertyName}</p>
      </div>
    </div>
    
    <!-- Main Content -->
    <div class="content">
      <div class="greeting">
        Hej ${data.recipientName}!
      </div>
      
      <p>Du är härmed inbjuden till <strong>${data.huntTitle}</strong> på ${data.propertyName}. Vi ser fram emot att jaga tillsammans med dig!</p>
      
      <!-- Hunt Details -->
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">📅</span>
          ${data.invitationType === 'save-the-date' ? 'Viktig information' : 'Jaktdetaljer'}
        </div>
        <div class="info-detail">
          <span class="info-label">Datum:</span>
          <span class="info-value">${formattedDate}</span>
        </div>
        ${data.invitationType !== 'save-the-date' && formattedEndDate ? `
        <div class="info-detail">
          <span class="info-label">Slutdatum:</span>
          <span class="info-value">${formattedEndDate}</span>
        </div>
        ` : ''}
        ${data.invitationType !== 'save-the-date' ? `
        <div class="info-detail">
          <span class="info-label">Tid:</span>
          <span class="info-value">${data.huntTime} - ${data.endTime}</span>
        </div>
        <div class="info-detail">
          <span class="info-label">Mötesplats:</span>
          <span class="info-value">${data.meetingPoint}</span>
        </div>
        ` : ''}
      </div>
      
      ${data.invitationType === 'save-the-date' ? `
      <!-- Save the Date - Limited content with Hunt Host -->
      ${data.huntHosts && data.huntHosts.length > 0 ? `
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">👤</span>
          Jaktvärd
        </div>
        ${data.huntHosts.map(host => `
        <div class="info-detail">
          <span class="info-label">Namn:</span>
          <span class="info-value">${host.firstName} ${host.lastName}</span>
        </div>
        ${host.phone ? `
        <div class="info-detail">
          <span class="info-label">Telefon:</span>
          <span class="info-value">${host.phone}</span>
        </div>
        ` : ''}
        ${host.email ? `
        <div class="info-detail">
          <span class="info-label">E-post:</span>
          <span class="info-value">${host.email}</span>
        </div>
        ` : ''}
        `).join('')}
      </div>
      ` : ''}
      
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">📌</span>
          Save the Date
        </div>
        <p style="color: #666; font-style: italic;">Mer detaljerad information följer närmare jaktdatumet.</p>
      </div>
      ` : `
      <!-- Full Invitation - Complete content -->
      
      <!-- Allowed Animals -->
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">🦌</span>
          Tillåtet vilt
        </div>
        <div class="animals-list">
          ${data.allowedAnimals.map(animal => `<span class="animal-tag">${animal}</span>`).join('')}
        </div>
      </div>
      
      <!-- Driving Instructions -->
      ${data.drivingInstructions ? `
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">🚗</span>
          Vägbeskrivning
        </div>
        <div style="color: #555; white-space: pre-line;">${data.drivingInstructions}</div>
      </div>
      ` : ''}
      
      <!-- Security Information - Only for full invitations -->
      ${data.invitationType !== 'save-the-date' && data.securityDetails ? `
      <div class="security-section">
        <div class="security-title">
          <span class="info-icon">⚠️</span>
          Viktiga säkerhetsregler
        </div>
        <div class="security-content">${data.securityDetails}</div>
      </div>
      ` : ''}
      `}
      
      <!-- RSVP Section - Always included -->
      ${data.rsvpLink ? `
      <div class="rsvp-section">
        <h3 style="margin: 0 0 10px 0;">Bekräfta din deltagning</h3>
        <p style="margin: 0; opacity: 0.9;">Vänligen svara senast ${data.rsvpDeadline ? new Date(data.rsvpDeadline).toLocaleDateString('sv-SE') : 'snarast möjligt'}</p>
        <a href="${data.rsvpLink}" class="rsvp-button">Svara på inbjudan</a>
      </div>
      ` : ''}
      
      <!-- Contact Information - Only for full invitations -->
      ${data.invitationType !== 'save-the-date' ? `
      <div class="contact-section">
        <div class="info-title">
          <span class="info-icon">👨‍🦲</span>
          Jaktledare
        </div>
        <div class="info-detail">
          <span class="info-label">Namn:</span>
          <span class="info-value">${data.huntLeaderName}</span>
        </div>
        <div class="info-detail">
          <span class="info-label">Telefon:</span>
          <span class="info-value">${data.huntLeaderPhone}</span>
        </div>
        <div class="info-detail">
          <span class="info-label">E-post:</span>
          <span class="info-value">${data.huntLeaderEmail}</span>
        </div>
      </div>
      ` : ''}
      
      <p style="margin-top: 30px; color: #666;">Vi ser fram emot en säker och framgångsrik jakt tillsammans!</p>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      ${data.logoUrl ? `<img src="${data.logoUrl}" alt="Huntbase" class="footer-logo">` : ''}
      <p style="margin: 0;">Huntbase - Ditt digitala jaktverktyg</p>
      <p style="margin: 5px 0 0 0; opacity: 0.7; font-size: 12px;">Detta meddelande skickades från Huntbase</p>
    </div>
  </div>
</body>
</html>`;
}

export function generateHuntInvitationText(data: HuntInvitationData): string {
  
  const huntDate = new Date(data.huntDate);
  const formattedDate = isNaN(huntDate.getTime()) ? 'Datum ej angivet' : huntDate.toLocaleDateString('sv-SE');
  
  const huntEndDate = data.huntEndDate ? new Date(data.huntEndDate) : null;
  const formattedEndDate = huntEndDate && !isNaN(huntEndDate.getTime()) ? huntEndDate.toLocaleDateString('sv-SE') : null;
  
  return `
${data.huntTitle}
${data.propertyName}

Hej ${data.recipientName}!

Du är härmed inbjuden till ${data.huntTitle} på ${data.propertyName}. Vi ser fram emot att jaga tillsammans med dig!

${data.invitationType === 'save-the-date' ? 'VIKTIG INFORMATION:' : 'JAKTDETALJER:'}
Datum: ${formattedDate}${data.invitationType !== 'save-the-date' && formattedEndDate ? ` - ${formattedEndDate}` : ''}${data.invitationType !== 'save-the-date' ? `
Tid: ${data.huntTime} - ${data.endTime}
Mötesplats: ${data.meetingPoint}` : ''}

${data.invitationType === 'save-the-date' ? `
${data.huntHosts && data.huntHosts.length > 0 ? `
JAKTVÄRD:
${data.huntHosts.map(host => `${host.firstName} ${host.lastName}${host.phone ? `\nTelefon: ${host.phone}` : ''}${host.email ? `\nE-post: ${host.email}` : ''}`).join('\n\n')}

` : ''}
SAVE THE DATE:
Mer detaljerad information följer närmare jaktdatumet.
` : `
TILLÅTET VILT:
${data.allowedAnimals.join(', ')}

${data.drivingInstructions ? `
VÄGBESKRIVNING:
${data.drivingInstructions}
` : ''}

${data.securityDetails ? `
VIKTIGA SÄKERHETSREGLER:
${data.securityDetails}
` : ''}
`}

${data.invitationType !== 'save-the-date' ? `
JAKTLEDARE:
${data.huntLeaderName}
Telefon: ${data.huntLeaderPhone}
E-post: ${data.huntLeaderEmail}
` : ''}

${data.rsvpLink ? `
SVARA PÅ INBJUDAN:
${data.rsvpLink}
${data.rsvpDeadline ? `Svara senast: ${new Date(data.rsvpDeadline).toLocaleDateString('sv-SE')}` : ''}
` : ''}

Vi ser fram emot en säker och framgångsrik jakt tillsammans!

Huntbase - Ditt digitala jaktverktyg
`;
}