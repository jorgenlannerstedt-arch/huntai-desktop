interface SimplifiedEmailData {
  huntTitle: string;
  huntDate: string;
  huntTime?: string;
  propertyName: string;
  huntHosts?: Array<{ firstName: string; lastName: string }>;
  recipientName?: string;
  hostedUrl: string;
  creator?: any;
  rsvpDeadline?: string;
}

export function generatePaperlessPostHTML(data: SimplifiedEmailData): string {
  // Format the hunt date
  let formattedDate = 'Datum ej angivet';
  if (data.huntDate) {
    try {
      const huntDate = new Date(data.huntDate);
      if (!isNaN(huntDate.getTime())) {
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

  // Format RSVP deadline
  let formattedRsvpDeadline = '';
  if (data.rsvpDeadline) {
    try {
      const rsvpDate = new Date(data.rsvpDeadline);
      if (!isNaN(rsvpDate.getTime())) {
        formattedRsvpDeadline = rsvpDate.toLocaleDateString('sv-SE', {
          day: 'numeric',
          month: 'long'
        });
      }
    } catch (error) {
      console.error('Error formatting RSVP deadline:', error);
    }
  }

  // Hunt hosts names
  const huntHostsNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName} ${host.lastName}`).join(', ')
    : '';

  // Use the provided hosted URL
  const hostedInvitationUrl = data.hostedUrl;

  return `
<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Jaktinbjudan - ${data.huntTitle}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #f5f5f5;
      line-height: 1.6;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    .header {
      background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
      color: white;
      padding: 40px 30px;
      text-align: center;
    }
    .save-the-date-badge {
      background-color: rgba(255,255,255,0.2);
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      display: inline-block;
      margin-bottom: 20px;
    }
    .hunt-title {
      font-size: 28px;
      font-weight: bold;
      margin: 0 0 10px 0;
    }
    .hunt-date {
      font-size: 20px;
      opacity: 0.9;
      margin: 0;
    }
    .content {
      padding: 40px 30px;
    }
    .hunt-info {
      background-color: #f8f9fa;
      border-radius: 8px;
      padding: 25px;
      margin-bottom: 30px;
    }
    .info-row {
      display: flex;
      align-items: center;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .info-row:last-child {
      margin-bottom: 0;
    }
    .info-icon {
      width: 20px;
      margin-right: 12px;
      opacity: 0.7;
    }
    .view-invitation-btn {
      background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
      color: white;
      padding: 16px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 18px;
      display: inline-block;
      text-align: center;
      width: 100%;
      box-sizing: border-box;
      margin: 20px 0;
      transition: transform 0.2s ease;
    }
    .view-invitation-btn:hover {
      transform: translateY(-2px);
    }
    .footer {
      text-align: center;
      color: #666;
      font-size: 14px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
    }
    .logo {
      margin: 20px 0;
    }
    .rsvp-notice {
      background-color: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="save-the-date-badge">Save the Date</div>
      <h1 class="hunt-title">${data.huntTitle}</h1>
      <p class="hunt-date">${formattedDate}</p>
    </div>
    
    <div class="content">
      <div class="hunt-info">
        <div class="info-row">
          <span class="info-icon">📍</span>
          <strong>${data.propertyName}</strong>
        </div>
        ${data.huntTime ? `
        <div class="info-row">
          <span class="info-icon">🕐</span>
          Starttid: ${data.huntTime}
        </div>
        ` : ''}
        ${huntHostsNames ? `
        <div class="info-row">
          <span class="info-icon">👥</span>
          Jaktvärd: ${huntHostsNames}
        </div>
        ` : ''}
      </div>

      ${data.recipientName ? `<p>Hej ${data.recipientName}!</p>` : '<p>Hej!</p>'}
      
      <p>Du är inbjuden till ${data.huntTitle}. Klicka på knappen nedan för att se alla detaljer och bekräfta din närvaro.</p>

      <a href="${hostedInvitationUrl}" class="view-invitation-btn">
        Visa fullständig inbjudan
      </a>

      ${formattedRsvpDeadline ? `
      <div class="rsvp-notice">
        <strong>Viktigt:</strong> Svara senast ${formattedRsvpDeadline}
      </div>
      ` : ''}

      <div class="footer">
        <div class="logo">
          <svg width="80" height="21" viewBox="0 0 815.28 210.2">
            <defs>
              <style>
                .cls-1 { fill: #595959; }
                .cls-2 { fill: #f97315; }
              </style>
            </defs>
            <g>
              <path class="cls-2" d="M151.49,0H58.7C26.28,0,0,26.28,0,58.7v92.79c0,32.42,26.28,58.7,58.7,58.7h92.79c32.42,0,58.7-26.28,58.7-58.7V58.7c0-32.42-26.28-58.7-58.7-58.7ZM195.95,150.37c0,25.13-20.44,45.57-45.57,45.57H59.82c-25.13,0-45.57-20.44-45.57-45.57V59.82c0-25.13,20.44-45.57,45.57-45.57h90.55c25.13,0,45.57,20.44,45.57,45.57v90.55Z"/>
              <path class="cls-2" d="M117.23,167.7c-18.53-1.57-28.22-14.05-25.02-32.01.99-5.57,3.45-7.13,8.71-4.97,5.92,2.43,11.86,4.37,18.37,3.94,2.75-.18,5.34-.59,6.98-3.29-1.66-.97-2.32.66-3.44.81-4.08.57-6.69-1.87-9.14-4.5-1.5-1.6-1.71-3.72-.59-5.51,1.88-3,5.02-1.66,7.63-1.6,7.72.19,7.81.28,7.12-7.52-.33-3.73-.8-7.49-1.65-11.13-1.92-8.21-7.57-13.14-15.91-13.48-10.03-.41-18.73,3-23.12,12.45-7.56,16.29-15.61,32.5-19.19,50.28-2.64,13.1-2.77,25.44,2.76,35.84h79.65c9.07,0,17.38-3.31,23.78-8.79-11.05-5.7-20.46-7.7-27.34-8.41-11.04-1.15-16.28-.97-29.59-2.1ZM104.66,101.4c2.24.09,3.84,1.27,3.73,3.65-.11,2.58-1.78,3.9-4.33,3.72-2.35-.17-3.36-1.75-3.45-3.83.32-2.52,1.79-3.63,4.05-3.54Z"/>
              <path class="cls-2" d="M138.34,99.25c8.45,1.66,16.42.88,23.28-4.91,1.28-1.08,3.37-2.27,2.78-4.11-.66-2.06-3.02-1-4.64-1.19-1.36-.15-2.74-.03-4.12-.03-6.84.04-13.3,1.21-18.54,6.09-.82.77-2.04,1.49-1.7,2.85.37,1.51,1.89,1.09,2.94,1.3Z"/>
              <path class="cls-2" d="M150.37,23.18H59.82c-20.2,0-36.64,16.44-36.64,36.64v90.55c0,20.2,16.44,36.64,36.64,36.64h2.7c-2.69-6.45-3.72-13.29-3.69-20.39.08-18.66,6.57-35.6,13.94-52.3,3.51-7.95,3.57-7.98-4.98-8.34-12.03-.52-21.94-4.79-28.16-15.67-2.14-3.75-2.02-7.12,2.8-8.25,13.74-3.21,27.06-3.21,39.01,5.91,1.28.98,2.34,3.88,4.74,1.37,2.08-2.18,1.44-4.18-.27-6.29-3.56-4.39-8.54-6.23-13.65-7.87-6.76-2.17-13.75-3.66-20.15-6.9-8.92-4.51-14.06-11.86-16.32-21.42-.57-2.42-.89-4.98,2.14-5.92,3.39-1.05,4.47,1.49,5.35,4.06.96,2.79,1.7,5.7,3,8.33,1.36,2.74,3.16,5.34,6.87,6.56.48-5.75.94-11.05,1.36-16.35.21-2.61,1.05-4.92,4.05-4.84,3.23.08,3.5,2.69,3.35,5.19-.34,5.53-.73,11.06-1.18,16.58-.27,3.37,1.94,4.36,4.54,5.22,3.05,1,3.77-1.05,4.52-3.2.46-1.31.87-2.64,1.48-3.87,1.13-2.27,2.14-5.2,5.52-3.88,3.31,1.28,2.56,3.94,1.46,6.48-.7,1.63-1.23,3.35-1.98,4.95-.94,1.98,0,2.8,1.69,3.59,1.83.85,3.01.54,3.8-1.29.39-.91.77-1.82,1.2-2.71,1.17-2.42,2.58-4.98,5.77-3.45,3.14,1.51,1.94,4.28,1.05,6.73-.2.55-.47,1.09-.76,1.61-3.01,5.38,3.35,6.78,4.49,10.44.96,3.08,3.6,1.68,5.55,1.15,5.26-1.43,10.77-2.21,15.8-.43,4.93,1.75,7.11.29,10.72-3.14,5.04-4.79,8.5-8.53,3.77-15.3-.96-1.38-.56-3.61,1.46-4.56,2.14-1.01,3.91-.27,5.01,1.72.95,1.72,1.91,3.51,2.46,5.38,1.32,4.47,4.27,2.91,7.1,2.2,2.93-.73,5.89-1.11,5.17-5.49-.89-5.46-1.4-10.98-2.08-16.48-.3-2.46-.5-5.19,2.53-5.81,3.44-.71,4.28,2.09,4.7,4.74.67,4.29,1.18,8.61,1.82,12.92.19,1.28-.35,3.15,1.42,3.5,1.49.29,2.33-1.28,3.19-2.31,2.71-3.24,4.27-7.05,5.43-11.09.67-2.34,1.17-5.75,4.8-4.6,3.3,1.04,2.42,4.17,1.87,6.63-2.48,11.05-8.86,18.83-19.66,22.63-5.03,1.77-10.18,3.21-15.25,4.85-4.48,1.45-8.09,4.05-10.51,8.19-.88,1.52-1.26,2.98.2,4.27,1.59,1.4,2.42-.26,3.44-1.03,11.26-8.49,23.91-8.38,36.84-5.66,5.08,1.07,6,3.61,3.45,8.25-5.51,10.03-14.12,15.08-25.5,15.7-3.91.22-9.01-2.09-11.38.4-2.65,2.78-.26,7.88-.18,11.97.35,18.3-8.85,25.75-26.75,21.58-.77-.18-1.53-.66-2.28-.62-2.47.16-5.03-3.57-6.81-1.11-1.61,2.22-.59,5.7.26,8.6,1.86,6.35,6.3,9.95,12.52,11.31,3.46.75,7.05.94,10.59,1.21,0,0,7.32-.38,28.41,2.05,6.95.8,16.41,3.22,27.56,10.26,4.89-6.23,7.8-14.07,7.8-22.58V59.82c0-20.2-16.44-36.64-36.64-36.64Z"/>
              <path class="cls-2" d="M47.82,88.51c5.71,8.82,19.7,12.78,30.93,8.74-4.29-8.29-18.59-12.33-30.93-8.74Z"/>
            </g>
            <g>
              <path class="cls-1" d="M302.28,151h-41.89v-6.41c5.51,0,10.63-1.28,10.63-8.2v-60.46c0-7.04-5.12-8.33-10.63-8.33v-6.4h41.89v6.4c-5.51,0-10.63,1.15-10.63,8.33v22.42h33.95v-22.42c0-7.04-5-8.33-10.5-8.33v-6.4h41.76v6.4c-5.51,0-10.5,1.15-10.5,8.33v59.95c0,7.56,5,8.71,10.5,8.71v6.41h-41.76v-6.41c5.51,0,10.5-1.28,10.5-8.2v-30.49h-33.95v29.97c0,7.56,5.12,8.71,10.63,8.71v6.41Z"/>
              <path class="cls-1" d="M395.92,97.07h12.55c7.43,0,15.63-.38,15.63,10.89v27.8c0,5.51,1.67,8.58,7.69,8.58v6.66h-16.78c-7.17,0-10.38-4.61-10.38-10.89-2.05,4.23-7.17,11.79-18.32,11.79-11.91,0-18.83-7.94-18.83-20.24v-20.24c0-5.38-2.69-7.56-8.58-7.56v-6.79h15.5c8.07,0,12.43,3.33,12.43,11.78v21.78c0,8.71,2.69,11.4,6.92,11.4,6.4,0,10.89-10.12,10.89-21.01v-9.48c0-6.79-4.36-7.69-8.71-7.69v-6.79Z"/>
              <path class="cls-1" d="M435.49,151v-6.41c4.48,0,7.81-2.31,7.81-7.43v-25.36c0-6.4-3.2-7.94-8.71-7.94v-6.79h16.78c7.04,0,10.89,3.2,11.14,11.14,3.33-7.56,10.38-12.04,18.19-12.04,10.76,0,18.96,5.89,18.96,20.37v20.62c0,6.15,4.61,7.43,7.81,7.43v6.41h-13.19c-8.07,0-11.66-2.31-12.94-6.92-.51-1.92-.64-4.23-.64-6.92v-22.29c0-5.89-2.31-8.84-7.04-8.84-6.53,0-11.27,8.84-11.27,23.31v7.81c0,5.12,3.46,7.43,7.81,7.43v6.41h-34.71Z"/>
              <path class="cls-1" d="M558.98,136.14c-2.43,9.48-10.12,16.01-21.78,16.01-13.58,0-21.01-7.43-21.01-22.93v-25.36h-9.99v-6.15c12.17,0,21.78-5.38,21.78-18.57h8.58v17.93h14.35v6.79h-14.35v29.85c0,6.79,3.46,9.09,7.94,9.09,2.56,0,5.89-1.92,8.33-8.84l6.15,2.18Z"/>
              <path class="cls-1" d="M577.55,142.42c-3.46,0-4.74,5.64-5.12,8.58h-7.43v-80.83c0-7.3-3.71-8.46-8.71-8.46v-6.53h15.63c5.89,0,12.55.9,12.55,11.91v38.04c2.69-4.48,8.07-8.58,17.04-8.58,13.19,0,23.57,9.09,23.57,26.77,0,13.96-10.5,28.18-28.31,28.18-13.58,0-16.01-9.1-19.21-9.1ZM583.57,125.13c0,13.83,5.25,18.19,10.25,18.19,6.28,0,10.76-4.74,10.76-18.57,0-11.79-2.69-18.7-9.61-18.7s-11.4,8.33-11.4,19.09Z"/>
              <path class="cls-1" d="M667.08,142.68c-2.95,5-9.86,9.22-18.57,9.22-7.05,0-16.78-2.31-16.01-14.47.64-12.81,19.09-16.78,33.82-20.37,0-2.82,1.54-14.47-9.74-14.47-3.2,0-5.89,1.41-7.3,3.07,1.67,1.03,2.69,2.95,2.69,5.25,0,4.1-3.2,7.3-7.81,7.3-4.23,0-7.3-3.2-7.3-7.3,0-9.61,11.27-14.99,22.67-14.99,14.73,0,26.13,5.12,26.13,20.62v21.01c0,4.61,1.79,5.51,3.33,5.51,1.67,0,2.95-1.15,3.84-2.95l5,2.31c-2.18,5.64-7.3,9.48-14.86,9.48-6.92,0-13.19-2.95-15.88-9.22ZM651.2,137.3c0,3.71,1.92,5.64,5.25,5.64,3.08,0,7.05-2.69,8.84-8.84.77-2.31,1.03-4.87,1.03-11.91-8.84,2.56-15.12,8.07-15.12,15.12Z"/>
              <path class="cls-1" d="M698.33,137.43c0-4.87,3.97-7.94,8.2-7.94s7.3,3.2,7.3,7.05c0,3.07-1.92,5.51-4.61,6.28,2.69,2.05,6.28,3.2,11.91,3.2,4.61,0,10.5-1.67,10.5-7.04,0-6.28-7.81-7.3-15.63-10.38-7.94-3.07-16.14-6.79-16.14-16.14,0-11.53,12.43-16.4,26.13-16.4,10.76,0,24.59,4.1,24.59,13.07,0,3.71-2.82,7.69-7.43,7.69-4.1,0-7.69-2.56-7.69-6.66,0-2.05.77-4.23,2.69-5.64-1.15-.9-4.48-2.31-9.74-2.31-5.64,0-9.22,2.31-9.22,5.89,0,5.64,7.3,7.05,13.58,9.61,10.12,3.84,19.21,7.3,19.21,17.29,0,12.55-15.12,16.91-29.21,16.91s-24.47-5-24.47-14.47Z"/>
              <path class="cls-1" d="M813.49,137.17c-3.97,9.48-13.45,14.99-25.49,14.99-16.14,0-30.23-8.97-30.23-27.54,0-16.91,12.81-28.44,29.08-28.44,19.6,0,28.44,11.91,28.44,29.59h-36.12c0,11.79,5,18.19,13.19,18.19,5.89,0,11.66-3.46,14.99-10.38l6.15,3.59ZM796.32,120.26c0-8.58-2.18-17.68-8.97-17.68-5.12,0-8.2,6.53-8.2,17.68h17.17Z"/>
            </g>
          </svg>
        </div>
        <p>Inbjudan skapad i Huntbase</p>
        <p style="font-size: 12px; color: #888;">Meddelande skickat av ${huntHostsNames}</p>
      </div>
    </div>
  </div>
</body>
</html>
`;
}

export function generatePaperlessPostText(data: SimplifiedEmailData): string {
  // Format the hunt date
  let formattedDate = 'Datum ej angivet';
  if (data.huntDate) {
    try {
      const huntDate = new Date(data.huntDate);
      if (!isNaN(huntDate.getTime())) {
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

  const huntHostsNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName} ${host.lastName}`).join(', ')
    : '';

  const hostedInvitationUrl = data.hostedUrl;

  return `
SAVE THE DATE

${data.huntTitle}
${formattedDate}

📍 ${data.propertyName}
${data.huntTime ? `🕐 Starttid: ${data.huntTime}` : ''}
${huntHostsNames ? `👥 Jaktvärd: ${huntHostsNames}` : ''}

${data.recipientName ? `Hej ${data.recipientName}!` : 'Hej!'}

Du är inbjuden till ${data.huntTitle}. 

Visa fullständig inbjudan och bekräfta din närvaro:
${hostedInvitationUrl}

${data.rsvpDeadline ? `Viktigt: Svara senast ${new Date(data.rsvpDeadline).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long' })}` : ''}

---
Inbjudan skapad i Huntbase
Meddelande skickat av ${huntHostsNames}
`;
}

// Main export function used by routes
export function generatePaperlessPostEmail(data: SimplifiedEmailData): string {
  return generatePaperlessPostHTML(data);
}