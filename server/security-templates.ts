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

RADIOKANAL:
• Använd angiven radiokanal: Kanal 1
• Testa radion innan jakten börjar
• Rapportera alla skott omedelbart
• Håll radiotrafiken kort och tydlig

JAKTLEDARE:
• Namn: Katarina Salén
• Telefon: ‭+46 70-750 18 82‬
• E-post: [katarina@salenship.com](mailto:katarina@salenship.com)

NÖDSITUATIONER:
• Ring 112 vid allvarliga olyckor
• Kontakta jaktledaren vid alla incidenter
• Ha första hjälpen-utrustning tillgänglig
• Känner alla till mötesplatsen för evakuerings

ÄLGSÄKERHET (vid älgjakt):
• Minsta skjutavstånd: 40 meter
• Skjut endast på stillastående älg
• Undvik skott i buskage eller dålig sikt
• Rapportera alla träffar omedelbart

VILDSVINSSÄKERHET (vid vildsvinsjakt):
• Extra försiktighet - vildsvin kan vara aggressiva
• Håll säkert avstånd efter skott
• Var extra försiktig med suggor med kultingar

HUNDARBETE:
• Hundförare ansvarar för sin hund
• Meddela när hund släpps
• Håll koll på hundens position
• Skjut aldrig när hund är i närheten

VIKTIGT:
• Alkohol och droger är STRIKT FÖRBJUDET
• Använd reflexväst/orange kläder
• Håll vapnet avladdat under förflyttning
• Respektera naturens gränser och andra jägare
• **Du behöver aldrig ångra ett ej avlossat skott!**

Vid frågor eller osäkerhet - kontakta jaktledaren omedelbart!

Jaktledare: Katarina Salén
Telefon: ‭+46 70-750 18 82‬
E-post: [katarina@salenship.com](mailto:katarina@salenship.com)
Nödnummer: 112`;

export const SPECIES_SPECIFIC_QUOTAS = {
  älg: {
    defaultDetails: "Ange typ och krav",
    subtypes: {
      "älgtjur": { label: "Älgtjur", defaultDetails: "Ange horn och ålder" },
      "älgko": { label: "Älgko", defaultDetails: "Ange ålder och status" },
      "älgkalv": { label: "Älgkalv", defaultDetails: "Ange kön och ålder" }
    }
  },
  rådjur: {
    defaultDetails: "Ange kön och ålder",
    subtypes: {
      "råbock": { label: "Råbock", defaultDetails: "Ange ålder och hornstatus" },
      "råget": { label: "Råget", defaultDetails: "Ange ålder och status" },
      "råkött": { label: "Råkött", defaultDetails: "Ange ålder" }
    }
  },
  vildsvin: {
    defaultDetails: "Ange storlek eller typ",
    subtypes: {
      "galt": { label: "Galt", defaultDetails: "Ange vikt och ålder" },
      "sugga": { label: "Sugga", defaultDetails: "Ange status och vikt" },
      "kultingar": { label: "Kultingar", defaultDetails: "Ange ålder och antal" }
    }
  },
  kronhjort: {
    defaultDetails: "Ange antal horn eller ålder",
    subtypes: {
      "kronhjort": { label: "Kronhjort", defaultDetails: "Ange horn och ålder" },
      "kronhind": { label: "Kronhind", defaultDetails: "Ange ålder och status" },
      "kronkalv": { label: "Kronkalv", defaultDetails: "Ange ålder" }
    }
  },
  fallvilt: {
    defaultDetails: "Ange art och begränsningar",
    subtypes: {
      "dovhjort": { label: "Dovhjort", defaultDetails: "Ange kön och ålder" },
      "mufflonfår": { label: "Mufflonfår", defaultDetails: "Ange kön och ålder" },
      "annat": { label: "Annat fallvilt", defaultDetails: "Specificera art och krav" }
    }
  }
};