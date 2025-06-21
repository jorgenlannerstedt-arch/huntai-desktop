# E-postleverantörer för Huntbook

## Tillgängliga alternativ till SendGrid

### 1. Resend (Rekommenderas)
**Enkel och pålitlig e-postleverantör**

- Webbplats: https://resend.com
- Pris: Gratis upp till 3000 e-post/månad
- API-nyckel: Börjar med `re_`

**Konfiguration:**
```env
RESEND_API_KEY=re_your_api_key_here
```

**Fördelar:**
- Mycket enkel att sätta upp
- Bra gratis nivå
- Utmärkt leveransbarhet
- Modern API

### 2. Mailgun
**Kraftfull e-postleverantör för utvecklare**

- Webbplats: https://www.mailgun.com
- Pris: Gratis upp till 5000 e-post/månad i 3 månader
- Kräver både API-nyckel och domän

**Konfiguration:**
```env
MAILGUN_API_KEY=your_api_key_here
MAILGUN_DOMAIN=your_domain.mailgun.org
```

**Fördelar:**
- Kraftfulla funktioner
- Bra för stora volymer
- Detaljerad statistik

### 3. SendGrid (Nuvarande)
**Populär e-postleverantör**

- Webbplats: https://sendgrid.com
- Pris: Gratis upp till 100 e-post/dag
- API-nyckel: Börjar med `SG.`

**Konfiguration:**
```env
SENDGRID_API_KEY=SG.your_api_key_here
```

### 4. SMTP (För egna servrar)
**Anpassat för företag med egna mailservrar**

**Konfiguration:**
```env
SMTP_HOST=smtp.your-domain.com
SMTP_PORT=587
SMTP_USER=your_email@your-domain.com
SMTP_PASS=your_password
```

## Rekommendation

**För att snabbt komma igång:**
1. Gå till https://resend.com
2. Skapa ett konto
3. Skapa en API-nyckel
4. Lägg till `RESEND_API_KEY=re_your_key` i miljövariabler

Systemet kommer automatiskt att använda den första tillgängliga leverantören i följande ordning:
1. Resend
2. Mailgun
3. SendGrid
4. SMTP

## Testning

Använd `/api/test-email` endpoint för att testa e-postfunktionalitet:

```bash
curl -X POST "http://localhost:5000/api/test-email" \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "name": "Test User"}'
```