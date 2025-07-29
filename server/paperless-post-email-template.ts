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
  letterImageBase64?: string;
}

export function generateCleanEmailHTML(data: SimplifiedEmailData): string {
  // Format the hunt date exactly as in Figma: "8 augusti 2025"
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

  // Format RSVP deadline exactly as in Figma: "O.S.A senast 5 augusti"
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

  // Hunt hosts names exactly as in Figma: "Fredrik & Marie"
  const huntHostsNames = data.huntHosts && data.huntHosts.length > 0 
    ? data.huntHosts.map(host => `${host.firstName}`).join(' & ')
    : (data.creator ? `${data.creator.firstName || ''}` : '');

  // Recipient name exactly as in Figma
  const recipientDisplayName = data.recipientName || 'Jörgen Lannerstedt';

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
  <title>Exported Figma Design</title>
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
      padding: 24px;
      background: linear-gradient(135deg, #f8f6f3 0%, #f5f3f0 50%, #f0ede8 100%);
      border: 2px solid #e8e5e0;
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
    }

    .text-3 {
      position: absolute;
      top: 80px;
      left: 40px;
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 16px;
      line-height: 22px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
    }

    .text-4 {
      position: absolute;
      top: 110px;
      left: 40px;
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 16px;
      line-height: 22px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
    }

    .text-5 {
      position: absolute;
      top: 150px;
      left: 40px;
      font-family: var(--font-family-helvetica-neue);
      font-weight: 500;
      font-size: 12px;
      letter-spacing: 0.17em;
      line-height: 22px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
    }

    .text-5 a {
      color: var(--text-black);
      text-decoration: none;
    }

    .huntbase-logo-6 {
      position: absolute;
      top: 190px;
      left: 40px;
      width: 120px;
      height: 40px;
    }

    .text-25 {
      position: absolute;
      top: 300px;
      left: 50%;
      transform: translateX(-50%);
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 24px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
      text-align: center;
      white-space: nowrap;
    }

    .text-26 {
      position: absolute;
      top: 340px;
      left: 50%;
      transform: translateX(-50%);
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 24px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
      text-align: center;
      white-space: nowrap;
    }

    .text-27 {
      position: absolute;
      top: 390px;
      left: 50%;
      transform: translateX(-50%);
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 20px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
      text-align: center;
      white-space: nowrap;
    }

    .text-28 {
      position: absolute;
      bottom: 120px;
      left: 50%;
      transform: translateX(-50%);
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 11px;
      line-height: 22px;
      text-decoration: underline;
      text-transform: none;
      color: var(--text-black);
      text-align: center;
    }

    .text-29 {
      position: absolute;
      bottom: 90px;
      left: 50%;
      transform: translateX(-50%);
      font-family: var(--font-family-georgia);
      font-weight: normal;
      font-size: 11px;
      line-height: 22px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-black);
      text-align: center;
    }

    .rectangle-1-30 {
      position: absolute;
      bottom: 160px;
      left: 50%;
      transform: translateX(-50%);
      background-color: rgba(249, 115, 21, 1);
      border-radius: 20px;
      padding: 8px 16px;
    }

    .text-31 {
      font-family: var(--font-family-georgia);
      font-weight: 700;
      font-size: 14px;
      text-decoration: none;
      text-transform: none;
      color: var(--text-white);
      margin: 0;
    }

    .rectangle-2-32 {
      position: absolute;
      border: 0.5px solid rgba(0, 0, 0, 1);
      height: 1px;
      left: 40px;
      right: 40px;
    }

    .rectangle-2-32.top {
      bottom: 140px;
    }

    .rectangle-2-32.bottom {
      bottom: 60px;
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
  <div class="clean-1">
    <p class="text-3"><span class="text-black">${huntHostsNames}</span></p>
    <p class="text-4"><span class="text-black">O.S.A senast ${formattedRsvpDeadline}</span></p>
    <p class="text-5"><span class="text-black"><a href="${data.hostedUrl}">SE DIN INBJUDAN</a></span></p>
    
    <div class="huntbase-logo-6">
      <!-- Huntbase Logo SVG - simplified for email compatibility -->
      <svg width="120" height="40" viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg">
        <text x="60" y="25" text-anchor="middle" fill="rgba(249, 115, 21, 1)" font-family="Georgia" font-size="16" font-weight="bold">HUNTBASE</text>
      </svg>
    </div>
    
    <p class="text-25"><span class="text-black">${data.huntTitle}</span></p>
    <p class="text-26"><span class="text-black">${formattedDate}</span></p>
    <p class="text-27"><span class="text-black">${recipientDisplayName}</span></p>
    <p class="text-28"><span class="text-black">Inbjudan skapad i Huntbase</span></p>
    <p class="text-29"><span class="text-black">Meddelande skickat av: ${huntHostSignatures}</span></p>
    
    <div class="rectangle-2-32 top"></div>
    
    <div class="rectangle-1-30">
      <p class="text-31"><span class="text-white">Save the date</span></p>
    </div>
    
    <div class="rectangle-2-32 bottom"></div>
  </div>
</body>
</html>
  `;
}