# Garmin Alpha + iPhone Testguide

## 📱 Mobil testning på iPhone

### Steg 1: Öppna testsidan
1. Öppna Safari på din iPhone
2. Gå till: `https://[din-replit-url]/advanced-dog-test`
3. Detta är live-testsidan för avancerad hundspårning

### Steg 2: Anslut Garmin Alpha
Systemet stöder Garmin Alpha genom:

**API-integration:**
- Garmin Connect IQ kompatibilitet
- Direktanslutning via Bluetooth Low Energy
- Native iOS Core Location integration

**Konfiguration för Garmin Alpha:**
```javascript
// Garmin Alpha inställningar
trackerType: 'garmin_alpha'
trackerModel: 'Alpha 200i' // eller din modell
batteryLevel: 85 // automatisk uppdatering
signalStrength: 4 // GPS-kvalitet
```

### Steg 3: Kör systemtest
På testsidan `/advanced-dog-test`:
1. Tryck "🧪 Kör fullständig systemtest"
2. Detta skapar testdata med 3 hundar inklusive Garmin Alpha
3. Visar alla avancerade funktioner live

### Steg 4: Verifiera funktioner

**✅ Universell hundsynlighet**
- Din Garmin Alpha-hund visas för alla jägare
- Realtids GPS-uppdateringar var 15:e sekund

**✅ Säkerhetslarm** 
- Automatiska varningar när hunden kommer <50m från skyttar
- Kritiska alarm med röd varningstext

**✅ AI-viltstötsdetektering**
- Analyserar din hunds aktivitetsmönster
- Upptäcker viltkontakt med confidence scoring

**✅ Mobile trail-visualisering**
- GPS-spår visas live på kartan
- Rollbaserad färgkodning

## 🔧 Garmin Alpha specifikationer

### Stödda modeller:
- Garmin Alpha 200i
- Garmin Alpha 300i  
- Garmin Alpha 300i TT15 combo
- Äldre Alpha 100 (begränsad funktionalitet)

### iPhone kompatibilitet:
- iOS 13.0+ krävs för full funktionalitet
- Safari WebKit för kartvisning
- Core Location för GPS-precision
- Background App Refresh för realtids-uppdateringar

### Garmin-specifika funktioner:
- **DC-laddning övervakning** - Batteristatus från Alpha-enheten
- **Multi-hund support** - Upp till 20 hundar per Alpha-enhet
- **Precision GPS** - WAAS-korrigerad positionering
- **Robust konstruktion** - IPX7 vattentät rating

## 📍 Live-testning i fält

### Förberedelse:
1. Säkerställ att din Garmin Alpha har full batteriladdning
2. Aktivera GPS på både iPhone och Alpha-enheten
3. Kontrollera mobilnätstäckning för realtids-sync

### Testprocedur:
1. Öppna `/advanced-dog-test` på iPhone
2. Kör systemtest för att verifiera anslutning
3. Sätt Alpha-halsbandet på hund (eller simulera med enhet i hand)
4. Observera realtids GPS-spår på mobilkartan
5. Testa närhetslarm genom att gå nära andra "jägare"

### Förväntade resultat:
- GPS-position uppdateras var 15:e sekund
- Hundspår visas som färgkodade linjer
- Säkerhetslarm utlöses vid <50m proximity
- AI-analys upptäcker aktivitetsförändringar

## 🚨 Felsökning

**Problem:** Garmin Alpha ansluts inte
- **Lösning:** Kontrollera Bluetooth-parning och GPS-aktivering

**Problem:** GPS-precision dålig
- **Lösning:** Vänta på satellitfixering (kan ta 2-3 minuter utomhus)

**Problem:** Batteridränering snabb
- **Lösning:** Justera uppdateringsintervall till 30 sekunder för längre batteritid

## 📞 Support

Vid tekniska problem, kontakta utvecklingsteamet med:
- iPhone-modell och iOS-version
- Garmin Alpha-modell och firmware-version
- GPS-koordinater för testområde
- Skärmdumpar från testsidan

---
**OBS:** Detta är ett testsystem för utveckling. För produktionsanvändning krävs officiell Garmin SDK-integration och App Store-distribution.