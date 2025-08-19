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
  personalMessage?: string;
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
      const huntEndDate = data.huntEndDate ? (typeof data.huntEndDate === 'string' ? new Date(data.huntEndDate) : data.huntEndDate) : null;
      
      if (huntDate && !isNaN(huntDate.getTime())) {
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
      font-size: 16px;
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
        ${data.logoUrl ? `<img src="${data.logoUrl}" alt="Huntcenter" class="logo">` : ''}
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
      
      ${data.personalMessage ? `
      <!-- Personal Message -->
      <div class="info-section" style="background-color: #f9f9f9; border-left: 4px solid #e97316; padding: 20px; margin: 20px 0;">
        <div class="info-title">
          <span class="info-icon">💬</span>
          Personligt meddelande
        </div>
        <p style="color: #555; font-size: 14px; line-height: 1.6; margin: 10px 0 0 0;">${data.personalMessage}</p>
      </div>
      ` : ''}
      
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
      
      <!-- Jaktmark section for Save the Date -->
      <div class="info-section">
        <div class="info-title">
          <span class="info-icon">🏞️</span>
          Jaktmark
        </div>
        <div class="info-detail">
          <span class="info-label">Jaktmark:</span>
          <span class="info-value">${data.propertyName}</span>
        </div>
      </div>
      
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
      

      
      <p style="margin-top: 30px; color: #666;">Vi ser fram emot en säker och framgångsrik jakt tillsammans!</p>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      ${data.logoUrl ? `<img src="${data.logoUrl}" alt="Huntcenter" class="footer-logo">` : ''}
      <p style="margin: 0;">Huntcenter - Ditt digitala jaktverktyg</p>
      <p style="margin: 5px 0 0 0; opacity: 0.7; font-size: 12px;">Detta meddelande skickades från Huntcenter</p>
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
  
  // Save the Date text template
  if (data.invitationType === 'save-the-date') {
    // Format hunt hosts for Save the Date
    const huntHostsText = data.huntHosts && data.huntHosts.length > 0 
      ? data.huntHosts.map(host => 
          `${host.firstName} ${host.lastName}\n` +
          (host.phone ? `Telefon: ${host.phone}\n` : '') +
          (host.email ? `E-post: ${host.email}\n` : '')
        ).join('\n')
      : '';

    const huntHostSignatures = data.huntHosts && data.huntHosts.length > 0
      ? data.huntHosts.map(host => host.firstName).join(' & ')
      : '';

    return `Save the date

Hej ${data.recipientName}!

Du är härmed inbjuden till ${data.huntTitle}.

Länk till jaktsidan: ${data.rsvpLink || 'https://www.huntcenter.se'}

Datum: ${formattedDate}

JAKTVÄRD:
${huntHostsText}

SAVE THE DATE:
Mer detaljerad information följer närmare jaktdatumet.

Hälsningar 
${huntHostSignatures}

www.huntcenter.se - Ditt digitala jaktverktyg`;
  }
  
  // Full invitation text template (existing logic)
  return `
${data.huntTitle}
${data.propertyName}

Hej ${data.recipientName}!

Du är härmed inbjuden till ${data.huntTitle} på ${data.propertyName}. Vi ser fram emot att jaga tillsammans med dig!

JAKTDETALJER:
Datum: ${formattedDate}${formattedEndDate ? ` - ${formattedEndDate}` : ''}
Tid: ${data.huntTime} - ${data.endTime}
Mötesplats: ${data.meetingPoint}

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

JAKTLEDARE:
${data.huntLeaderName}
Telefon: ${data.huntLeaderPhone}
E-post: ${data.huntLeaderEmail}

${data.rsvpLink ? `
SVARA PÅ INBJUDAN:
${data.rsvpLink}
${data.rsvpDeadline ? `Svara senast: ${new Date(data.rsvpDeadline).toLocaleDateString('sv-SE')}` : ''}
` : ''}

Vi ser fram emot en säker och framgångsrik jakt tillsammans!

Huntcenter - Ditt digitala jaktverktyg`;
}