import * as fs from 'fs';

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
  // Load the letter background image as base64
  let letterImageBase64 = '';
  try {
    const imagePath = 'attached_assets/Figma/Save the date Clean/images/letterResurs 5-100.jpg';
    const imageBuffer = fs.readFileSync(imagePath);
    letterImageBase64 = imageBuffer.toString('base64');
  } catch (error) {
    console.error('Error loading letter background:', error);
    // Fallback if image not found
    letterImageBase64 = '';
  }

  // Load the Huntbase logo SVG
  let huntbaseLogo = '';
  try {
    const logoPath = 'attached_assets/Figma/Huntbase_liggande.svg';
    huntbaseLogo = fs.readFileSync(logoPath, 'utf8');
  } catch (error) {
    console.error('Error loading Huntbase logo:', error);
    // Fallback SVG if logo not found
    huntbaseLogo = '<svg width="120" height="40" viewBox="0 0 120 40" xmlns="http://www.w3.org/2000/svg"><text x="60" y="25" text-anchor="middle" fill="rgba(249, 115, 21, 1)" font-family="Georgia" font-size="16" font-weight="bold">HUNTBASE</text></svg>';
  }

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
    }

    .letter-container {
      max-width: 520px;
      margin: 0 auto 40px auto;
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
      font-size: 28px;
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

    .save-the-date-badge {
      background-color: rgba(249, 115, 21, 1);
      color: white;
      padding: 12px 24px;
      border-radius: 25px;
      font-family: var(--font-family-georgia);
      font-size: 16px;
      font-weight: 700;
      display: inline-block;
      margin-bottom: 30px;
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

    .rsvp-info {
      font-family: var(--font-family-georgia);
      font-size: 18px;
      color: #333;
      margin-bottom: 20px;
      font-style: italic;
    }

    .footer-text {
      font-family: var(--font-family-georgia);
      font-size: 12px;
      color: #666;
      margin: 5px 0;
    }

    .footer-signature {
      font-family: var(--font-family-georgia);
      font-size: 12px;
      color: #666;
      margin: 5px 0;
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
    <!-- Huntbase Header -->
    <div class="huntbase-header">
      <div class="huntbase-logo-header">
        ${huntbaseLogo}
      </div>
      <a href="${data.hostedUrl}" class="se-din-inbjudan">SE DIN INBJUDAN</a>
    </div>

    <!-- Letter with Recipient Name -->
    <div class="letter-container">
      <h1 class="recipient-name">
        <span class="preview-text">Förhandsgranskning</span> <span class="actual-name">Jörgen Lannerstedt</span>
      </h1>
    </div>

    <!-- Hunt Details -->
    <div class="hunt-details">
      <div class="hunt-date">${formattedDate}</div>
      <div class="hunt-title">${data.huntTitle}</div>
    </div>

    <!-- Save the Date Badge -->
    <div class="save-the-date-badge">Save the date</div>

    <!-- Footer Section -->
    <div class="footer-section">
      <div class="host-info">${huntHostsNames}</div>
      <div class="rsvp-info">O.S.A senast ${formattedRsvpDeadline}</div>
      
      <div class="footer-text">Meddelande skickat av: ${huntHostSignatures}</div>
      <div class="footer-signature">Inbjudan skapad i <a href="${data.hostedUrl}" style="color: #666; text-decoration: underline;">Huntbase</a></div>
    </div>
  </div>
</body>
</html>
  `;
}