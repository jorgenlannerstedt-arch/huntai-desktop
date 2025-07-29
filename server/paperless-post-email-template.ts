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

export function generateCleanEmailHTML(data: SimplifiedEmailData): string {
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
    : (data.creator ? `${data.creator.firstName || ''} ${data.creator.lastName || ''}`.trim() || data.creator.email : '');

  // Create the recipient display name
  const recipientDisplayName = data.recipientName || 'Jörgen Lannerstedt';

  return `
<!DOCTYPE html>
<html lang="sv">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Jaktinbjudan - ${data.huntTitle}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Georgia:wght@400;700&display=swap');
    
    :root {
      --font-family-georgia: 'Georgia', serif;
      --font-family-helvetica: 'Helvetica Neue', Arial, sans-serif;
      --text-black: rgba(0, 0, 0, 1);
      --text-white: rgba(255, 255, 255, 1);
      --orange-color: rgba(249, 115, 21, 1);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      width: 100%;
      min-height: 100vh;
      background-color: #f5f5f5;
      font-family: var(--font-family-georgia);
      line-height: 1.4;
    }

    .email-container {
      max-width: 600px;
      margin: 20px auto;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }

    .postcard-wrapper {
      position: relative;
      background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==');
      background-color: #f8f6f3;
      background-size: cover;
      background-position: center;
      padding: 40px 30px;
      min-height: 400px;
    }

    .stamp-area {
      position: absolute;
      top: 20px;
      right: 20px;
      width: 80px;
      height: 60px;
      background: linear-gradient(45deg, #ff6b35, #f7931e);
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 12px;
      font-weight: bold;
      text-align: center;
    }

    .postmark {
      position: absolute;
      top: 30px;
      right: 120px;
      width: 80px;
      height: 80px;
      border: 2px solid #cc6666;
      border-radius: 50%;
      color: #cc6666;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      text-align: center;
      background: rgba(255,255,255,0.8);
    }

    .save-the-date-badge {
      background-color: var(--orange-color);
      color: white;
      padding: 8px 20px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 700;
      display: inline-block;
      margin-bottom: 30px;
      font-family: var(--font-family-georgia);
    }

    .hunt-title {
      font-family: var(--font-family-georgia);
      font-size: 24px;
      font-weight: normal;
      color: var(--text-black);
      margin-bottom: 5px;
      line-height: 1.2;
    }

    .hunt-date {
      font-family: var(--font-family-georgia);
      font-size: 24px;
      font-weight: normal;
      color: var(--text-black);
      margin-bottom: 30px;
    }

    .recipient-name {
      font-family: var(--font-family-georgia);
      font-size: 20px;
      font-weight: normal;
      color: var(--text-black);
      margin-bottom: 20px;
    }

    .rsvp-deadline {
      font-family: var(--font-family-georgia);
      font-size: 16px;
      font-weight: normal;
      color: var(--text-black);
      margin-bottom: 20px;
    }

    .cta-button {
      font-family: var(--font-family-helvetica);
      font-size: 12px;
      font-weight: 500;
      letter-spacing: 0.02em;
      color: var(--text-black);
      text-decoration: none;
      background: none;
      border: none;
      cursor: pointer;
      margin-bottom: 30px;
      display: inline-block;
    }

    .cta-button:hover {
      text-decoration: underline;
    }

    .divider-line {
      width: 100%;
      height: 0.5px;
      background-color: var(--text-black);
      margin: 20px 0;
    }

    .huntbase-logo {
      margin: 20px 0 10px 0;
    }

    .footer-text {
      font-family: var(--font-family-georgia);
      font-size: 11px;
      line-height: 22px;
      color: var(--text-black);
      margin: 5px 0;
    }

    .footer-signature {
      font-family: var(--font-family-georgia);
      font-size: 11px;
      line-height: 22px;
      color: var(--text-black);
    }

    @media (max-width: 768px) {
      .email-container {
        margin: 10px;
        border-radius: 4px;
      }
      
      .postcard-wrapper {
        padding: 20px 16px;
      }
      
      .hunt-title, .hunt-date {
        font-size: 20px;
      }
      
      .recipient-name {
        font-size: 18px;
      }
    }
  </style>
</head>
<body>
  <div class="email-container">
    <div class="postcard-wrapper">
      <!-- Stamp area -->
      <div class="stamp-area">
        🦌
        HUNT
      </div>
      
      <!-- Postmark -->
      <div class="postmark">
        SWEDEN
        <br>
        ${new Date().getFullYear()}
      </div>
      
      <!-- Main content -->
      <div class="save-the-date-badge">Save the date</div>
      
      <h1 class="hunt-title">${data.huntTitle}</h1>
      <p class="hunt-date">${formattedDate}</p>
      
      <p class="recipient-name">${recipientDisplayName}</p>
      
      ${formattedRsvpDeadline ? `<p class="rsvp-deadline">O.S.A senast ${formattedRsvpDeadline}</p>` : ''}
      
      <a href="${data.hostedUrl}" class="cta-button">SE DIN INBJUDAN</a>
      
      <!-- Divider line -->
      <div class="divider-line"></div>
      
      <!-- Huntbase logo -->
      <div class="huntbase-logo">
        <svg width="60" height="16" viewBox="0 0 815.28 210.2">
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
      
      <p class="footer-text">Inbjudan skapad i Huntbase</p>
      <p class="footer-signature">Meddelande skickat av: ${huntHostsNames}</p>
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
  return generateCleanEmailHTML(data);
}