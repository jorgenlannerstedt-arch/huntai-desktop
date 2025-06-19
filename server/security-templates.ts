export const DEFAULT_SECURITY_TEMPLATE = `SÄKERHETSREGLER FÖR JAKT

GRUNDLÄGGANDE SÄKERHETSREGLER:
• Behandla alltid vapnet som om det vore laddat
• Peka aldrig vapnet mot något du inte tänker skjuta
• Håll fingret utanför avtryckaren tills du är redo att skjuta
• Var säker på vad som finns bakom målet

SKJUTSEKTORER:
• Kontrollera dina skjutsektorer noggrant
• Skjut aldrig utanför tilldelade sektorer
• Var medveten om andra jägares positioner
• Håll kontakt via radio

RADIOFREKVENS:
• Använd angiven radiofrekvens: [RADIOFREKVENS]
• Testa radion innan jakten börjar
• Rapportera alla skott omedelbart
• Håll radiotrafiken kort och tydlig

NÖDSITUATIONER:
• Ring 112 vid allvarliga olyckor
• Kontakta jaktledaren vid alla incidenter
• Ha första hjälpen-utrustning tillgänglig
• Känner alla till mötesplatsen för evakuering

ÄLGSÄKERHET (vid älgjakt):
• Minsta skjutavstånd: 40 meter
• Skjut endast på stillastående älg
• Undvik skott i buskage eller dålig sikt
• Rapportera alla träffar omedelbart

VILDSVINSSÄKERHET (vid vildsvinsjakt):
• Extra försiktighet - vildsvin kan vara aggressiva
• Håll säkert avstånd efter skott
• Använd hund för eftersök
• Var extra försiktig med suggor med kultingar

HUNDARBETE:
• Hundförare ansvarar för sin hund
• Meddela när hund släpps
• Håll koll på hundens position
• Skjut aldrig när hund är i närheten

EFTERSÖK:
• Vänta minst 30 minuter efter skott på klövvilt
• Märk skottplatsen
• Följ blodspår metodiskt
• Kontakta jaktledaren vid behov av hjälp

VIKTIGT:
• Alkohol och droger är STRIKT FÖRBJUDET
• Använd reflexväst/orange kläder
• Håll vapnet avladdat under förflyttning
• Respektera naturens gränser och andra jägare

Vid frågor eller osäkerhet - kontakta jaktledaren omedelbart!

Jaktledare: [JAKTLEDARE]
Telefon: [TELEFON]
Nödnummer: 112`;

export const SPECIES_SPECIFIC_QUOTAS = {
  älg: {
    defaultDetails: "Ange antal horn, ålder eller andra krav",
    suggestions: ["Minst 4 horn", "Tjur 3+ år", "Ko med kalv", "Kalv"]
  },
  rådjur: {
    defaultDetails: "Ange kön och ålder",
    suggestions: ["Bock", "Råget", "Kött"]
  },
  vildsvin: {
    defaultDetails: "Ange storlek eller typ",
    suggestions: ["Galt över 80kg", "Sugga utan kultingar", "Övriga"]
  },
  kronhjort: {
    defaultDetails: "Ange antal horn eller ålder",
    suggestions: ["Minst 8 horn", "Hjort 4+ år", "Hind"]
  },
  fallvilt: {
    defaultDetails: "Ange art och begränsningar",
    suggestions: ["Dovhjort", "Mufflonfår", "Annat"]
  }
};