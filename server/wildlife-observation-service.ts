import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface ParsedAnimal {
  species: string;
  count: number;
  type?: string; // e.g., "ko", "kalv", "bock", "hondjur"
  action: 'observed' | 'shot'; // Distinguish between observation and shot
}

interface ParsedObservation {
  animals: ParsedAnimal[];
  confidence: number;
  hasShots: boolean; // Indicates if any shots were reported
}

/**
 * Parse Swedish wildlife observation from voice text with enhanced shot/observation detection
 * Examples:
 * - "Jag såg två rådjur och en älgko" -> [{species: "rådjur", count: 2, action: "observed"}, {species: "älg", count: 1, type: "ko", action: "observed"}]
 * - "Jag sköt ett rådjur och såg ytterligare ett rådjur och ett vildsvin" -> [{species: "rådjur", count: 1, action: "shot"}, {species: "rådjur", count: 1, action: "observed"}, {species: "vildsvin", count: 1, action: "observed"}]
 * - "En sugga med kultingar" -> [{species: "vildsvin", count: 1, type: "sugga", action: "observed"}, {species: "vildsvin", count: 2, type: "kultingar", action: "observed"}]
 * - "Träffade en råbock" -> [{species: "rådjur", count: 1, type: "råbock", action: "shot"}]
 */
export async function parseWildlifeObservation(voiceText: string): Promise<ParsedObservation> {
  try {
    const prompt = `
Du är en expertjägare som analyserar viltrapporter på svenska. Parserera denna rapport och extrahera:
1. Vilt som SKÖTS (hunting action - shot/killed)
2. Vilt som OBSERVERADES (observation only - saw/spotted)

VIKTIGT: Skillj mellan skott och observationer:
- Skottverb: "sköt", "träffade", "fällde", "tog", "dödade"
- Observationsverb: "såg", "observerat", "upptäckt", "hittade", "tittade"

Exempel på komplexa meningar:
"jag sköt ett rådjur och såg ytterligare ett rådjur och ett vildsvin"
→ 1 shot rådjur + 1 observed rådjur + 1 observed vildsvin

"jag såg två rådjur och sköt det ena och sedan såg jag ett vildsvin"  
→ 1 shot rådjur + 1 observed rådjur + 1 observed vildsvin

Vanliga svenska viltarter:
KLÖVVILT: älg, dovhjort, kronhjort, mufflonfår, rådjur, vildsvin (kan kallas "gris")
ROVDJUR: björn, grävling, lodjur, mink, mårdhund, räv, varg  
SMÅVILT: bäver, hare, kanin, mård
FÅGEL: dalripa, ejder, fasan, fjällripa, grågås, gräsand, kanadagås, knipa, kricka, kråka, morkulla, nötskrika, orre, rapphöna, ringduva, storskrak, svärta, sädgås, tjäder

Vanliga typer/kategorier:
- För älg: ko, tjur, kalv
- För rådjur: bock, hondjur, kida, råbock, råget  
- För vildsvin: galt, sugga, kultingar (även "gris" som allmän term)
- För björn: hona, hane, unge
- För fågel: hane, hona

Text att parseera: "${voiceText}"

Svara i JSON-format med denna struktur:
{
  "animals": [
    {"species": "artnamn", "count": antal, "action": "shot" eller "observed", "type": "typ (valfritt)"}
  ],
  "hasShots": true/false,
  "confidence": 0.9
}

Exempel på svar:
{"animals": [{"species": "rådjur", "count": 1, "action": "shot"}, {"species": "rådjur", "count": 1, "action": "observed"}, {"species": "vildsvin", "count": 1, "action": "observed"}], "hasShots": true, "confidence": 0.95}
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Du är en expertjägare som analyserar svenska viltobservationer. Svara endast med giltig JSON utan extra formatering."
        },
        {
          role: "user", 
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1, // Low temperature for consistent parsing
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    // Validate the response structure
    if (!result.animals || !Array.isArray(result.animals)) {
      throw new Error("Invalid response structure from OpenAI");
    }

    // Ensure all animals have required fields
    const validatedAnimals = result.animals.map((animal: any) => ({
      species: animal.species?.toLowerCase() || "okänd",
      count: parseInt(animal.count) || 1,
      action: (animal.action as 'observed' | 'shot') || 'observed',
      ...(animal.type && { type: animal.type.toLowerCase() })
    }));

    return {
      animals: validatedAnimals,
      confidence: Math.min(Math.max(result.confidence || 0.8, 0), 1),
      hasShots: result.hasShots || validatedAnimals.some((animal: ParsedAnimal) => animal.action === 'shot')
    };

  } catch (error) {
    console.error("Error parsing wildlife observation:", error);
    
    // Fallback: simple text analysis for common patterns
    return parseWildlifeFallback(voiceText);
  }
}

/**
 * Fallback parser using simple text patterns when OpenAI fails
 */
function parseWildlifeFallback(text: string): ParsedObservation {
  const animals: ParsedAnimal[] = [];
  const lowercaseText = text.toLowerCase();
  
  // Common number words in Swedish
  const numberWords: { [key: string]: number } = {
    'en': 1, 'ett': 1, 'ena': 1,
    'två': 2, 'tre': 3, 'fyra': 4, 'fem': 5,
    'sex': 6, 'sju': 7, 'åtta': 8, 'nio': 9, 'tio': 10
  };
  
  // Common species patterns
  const speciesPatterns = [
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(älg|älgar)/g, species: 'älg' },
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(rådjur)/g, species: 'rådjur' },
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(vildsvin)/g, species: 'vildsvin' },
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(björn|björnar)/g, species: 'björn' },
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(hare|harar)/g, species: 'hare' },
    { pattern: /(\d+|en|ett|två|tre|fyra|fem)\s+(räv|rävar)/g, species: 'räv' }
  ];
  
  for (const { pattern, species } of speciesPatterns) {
    const matches = Array.from(lowercaseText.matchAll(pattern));
    for (const match of matches) {
      const countStr = match[1];
      const count = numberWords[countStr] || parseInt(countStr) || 1;
      animals.push({ species, count, action: 'observed' });
    }
  }
  
  // If no patterns matched, try to extract any species mentioned
  if (animals.length === 0) {
    const commonSpecies = ['älg', 'rådjur', 'vildsvin', 'björn', 'hare', 'räv', 'bäver'];
    for (const species of commonSpecies) {
      if (lowercaseText.includes(species)) {
        animals.push({ species, count: 1, action: 'observed' });
        break; // Only add the first found species
      }
    }
  }
  
  return {
    animals: animals.length > 0 ? animals : [{ species: 'okänd', count: 1, action: 'observed' }],
    confidence: 0.6, // Lower confidence for fallback parsing
    hasShots: animals.some(animal => animal.action === 'shot')
  };
}

/**
 * Validate if a species is a known Swedish wildlife species
 */
export function isValidSpecies(species: string): boolean {
  const validSpecies = [
    // KLÖVVILT
    'älg', 'dovhjort', 'kronhjort', 'mufflonfår', 'rådjur', 'vildsvin',
    // ROVDJUR  
    'björn', 'grävling', 'lodjur', 'mink', 'mårdhund', 'räv', 'varg',
    // SMÅVILT
    'bäver', 'hare', 'kanin', 'mård',
    // FÅGEL
    'dalripa', 'ejder', 'fasan', 'fjällripa', 'grågås', 'gräsand', 
    'kanadagås', 'knipa', 'kricka', 'kråka', 'morkulla', 'nötskrika', 
    'orre', 'rapphöna', 'ringduva', 'storskrak', 'svärta', 'sädgås', 'tjäder'
  ];
  
  return validSpecies.includes(species.toLowerCase());
}