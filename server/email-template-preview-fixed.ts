import { generateHuntInvitationHTML, generateHuntInvitationText } from './hunt-invitation-email-templates';

export function generateEmailPreviewHTML(huntInvitationData: any, invitationType: string = 'full'): string {
  // Parse hunt hosts data
  let huntHosts = [];
  if (huntInvitationData.huntHosts) {
    try {
      huntHosts = typeof huntInvitationData.huntHosts === 'string' 
        ? JSON.parse(huntInvitationData.huntHosts) 
        : huntInvitationData.huntHosts;
    } catch (e) {
      huntHosts = [];
    }
  }

  const previewHTML = generateHuntInvitationHTML({
    huntTitle: huntInvitationData.title || 'Jaktinbjudan',
    huntDate: huntInvitationData.huntDate || new Date().toISOString(),
    huntEndDate: huntInvitationData.huntEndDate,
    huntTime: huntInvitationData.huntTime || '08:00',
    endTime: huntInvitationData.endTime || '16:00',
    propertyName: huntInvitationData.propertyName || 'Jaktmark',
    meetingPoint: huntInvitationData.meetingPoint || 'Huvudentrén',
    recipientName: 'Förhandsgranskning',
    recipientFirstName: 'Förnamn',
    recipientLastName: 'Efternamn',
    huntLeaderName: huntInvitationData.huntLeaderName || 'Jaktledaren',
    huntLeaderPhone: huntInvitationData.huntLeaderPhone || '070-123 45 67',
    huntLeaderEmail: huntInvitationData.huntLeaderEmail || 'jaktledare@huntbase.se',
    huntHosts: huntHosts,
    allowedAnimals: huntInvitationData.allowedAnimals || ['Älg', 'Rådjur', 'Vildsvin'],
    securityDetails: huntInvitationData.securityDetails || 'Följ alla säkerhetsregler...',
    drivingInstructions: huntInvitationData.drivingInstructions || 'Vägbeskrivning kommer här...',
    logoUrl: huntInvitationData.logoUrl,
    headerImageUrl: huntInvitationData.headerImageUrl,
    rsvpDeadline: huntInvitationData.rsvpDeadline,
    rsvpLink: (process.env.BASE_URL || 'https://huntbase.com') + '/rsvp/preview',
    invitationType: invitationType
  });

  const textPreview = generateHuntInvitationText({
    huntTitle: huntInvitationData.title || 'Jaktinbjudan',
    huntDate: huntInvitationData.huntDate || new Date().toISOString(),
    huntEndDate: huntInvitationData.huntEndDate,
    huntTime: huntInvitationData.huntTime || '08:00',
    endTime: huntInvitationData.endTime || '16:00',
    propertyName: huntInvitationData.propertyName || 'Jaktmark',
    meetingPoint: huntInvitationData.meetingPoint || 'Huvudentrén',
    recipientName: 'Förhandsgranskning',
    recipientFirstName: 'Förnamn',
    recipientLastName: 'Efternamn',
    huntLeaderName: huntInvitationData.huntLeaderName || 'Jaktledaren',
    huntLeaderPhone: huntInvitationData.huntLeaderPhone || '070-123 45 67',
    huntLeaderEmail: huntInvitationData.huntLeaderEmail || 'jaktledare@huntbase.se',
    huntHosts: huntHosts,
    allowedAnimals: huntInvitationData.allowedAnimals || ['Älg', 'Rådjur', 'Vildsvin'],
    securityDetails: huntInvitationData.securityDetails || 'Följ alla säkerhetsregler...',
    drivingInstructions: huntInvitationData.drivingInstructions || 'Vägbeskrivning kommer här...',
    logoUrl: huntInvitationData.logoUrl,
    headerImageUrl: huntInvitationData.headerImageUrl,
    rsvpDeadline: huntInvitationData.rsvpDeadline,
    rsvpLink: (process.env.BASE_URL || 'https://huntbase.com') + '/rsvp/preview',
    invitationType: invitationType
  });

  return `<!DOCTYPE html>
<html>
<head>
  <title>E-postförhandsgranskning - ${huntInvitationData.title}</title>
  <style>
    body {
      margin: 0;
      padding: 20px;
      font-family: Arial, sans-serif;
      background-color: #f0f0f0;
    }
    .preview-container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .preview-header {
      background: #2d4a22;
      color: white;
      padding: 20px;
      text-align: center;
    }
    .preview-content {
      padding: 20px;
    }
    .tabs {
      display: flex;
      border-bottom: 1px solid #ddd;
      margin-bottom: 20px;
    }
    .tab {
      padding: 10px 20px;
      cursor: pointer;
      border: none;
      background: none;
      font-size: 16px;
    }
    .tab.active {
      background: #4a7c59;
      color: white;
    }
    .tab-content {
      display: none;
    }
    .tab-content.active {
      display: block;
    }
    .email-frame {
      border: 1px solid #ddd;
      background: white;
      max-height: 600px;
      overflow-y: auto;
    }
    .text-preview {
      background: #f8f8f8;
      padding: 20px;
      border-radius: 4px;
      white-space: pre-line;
      font-family: monospace;
      max-height: 600px;
      overflow-y: auto;
    }
    .actions {
      margin-top: 20px;
      text-align: center;
    }
    .btn {
      padding: 10px 20px;
      margin: 0 10px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 16px;
    }
    .btn-primary {
      background: #4a7c59;
      color: white;
    }
    .btn-secondary {
      background: #6b7280;
      color: white;
    }
  </style>
</head>
<body>
  <div class="preview-container">
    <div class="preview-header">
      <h1>📧 E-postförhandsgranskning</h1>
      <p>Förhandsgranska hur din jaktinbjudan kommer att se ut i e-post</p>
    </div>
    
    <div class="preview-content">
      <div class="tabs">
        <button class="tab active" onclick="showTab('html')">HTML E-post</button>
        <button class="tab" onclick="showTab('text')">Text E-post</button>
      </div>
      
      <div class="tab-content active" id="html-tab">
        <div class="email-frame">
          ${previewHTML}
        </div>
      </div>
      
      <div class="tab-content" id="text-tab">
        <div class="text-preview">${textPreview}</div>
      </div>
      
      <div class="actions">
        <button class="btn btn-primary" onclick="sendTestEmail()">Skicka test-e-post</button>
        <button class="btn btn-secondary" onclick="downloadHTML()">Ladda ner HTML</button>
        <button class="btn btn-secondary" onclick="window.close()">Stäng förhandsgranskning</button>
      </div>
    </div>
  </div>

  <script>
    function showTab(tabName) {
      document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
      });
      document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
      });
      
      document.getElementById(tabName + '-tab').classList.add('active');
      event.target.classList.add('active');
    }
    
    function sendTestEmail() {
      const email = prompt('Ange e-postadress för test:');
      if (email) {
        fetch('/api/email-preview/send-test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            email: email,
            invitationData: ${JSON.stringify(huntInvitationData)}
          })
        })
        .then(response => response.json())
        .then(data => {
          if (data.success) {
            alert('Test-e-post skickad till ' + email);
          } else {
            alert('Fel vid skickning: ' + data.error);
          }
        })
        .catch(error => {
          alert('Fel vid skickning: ' + error.message);
        });
      }
    }
    
    function downloadHTML() {
      const htmlContent = ${JSON.stringify(previewHTML)};
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hunt-invitation-template.html';
      a.click();
      window.URL.revokeObjectURL(url);
    }
  </script>
</body>
</html>`;
}