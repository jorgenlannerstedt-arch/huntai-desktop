import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface AnimalClassification {
  animalType: string;
  confidence: number;
  explanation: string;
}

// Fallback classification for when OpenAI is not available
function getFallbackClassification(species: string): AnimalClassification {
  const lowerSpecies = species.toLowerCase();
  
  if (lowerSpecies === "älg") {
    return {
      animalType: "tjur",
      confidence: 0.6,
      explanation: "Standardklassificering för älg - kontrollera och ändra vid behov"
    };
  } else if (["rådjur", "kronhjort", "dovhjort"].includes(lowerSpecies)) {
    return {
      animalType: "bock",
      confidence: 0.6,
      explanation: "Standardklassificering för hjortdjur - kontrollera och ändra vid behov"
    };
  } else if (lowerSpecies === "vildsvin") {
    return {
      animalType: "galt",
      confidence: 0.6,
      explanation: "Vildsvin: galt (hane), sugga (hona), hylta (ung hona), kultingar (ungar) - välj korrekt typ"
    };
  } else if (lowerSpecies === "ren") {
    return {
      animalType: "hane",
      confidence: 0.6,
      explanation: "Standardklassificering för ren - kontrollera och ändra vid behov"
    };
  }
  
  return {
    animalType: "övrig",
    confidence: 0.3,
    explanation: "Automatisk klassificering ej tillgänglig - välj manuellt"
  };
}

export async function classifyAnimalType(species: string): Promise<AnimalClassification> {
  try {
    console.log(`Classifying animal species: ${species}`);
    
    if (!process.env.OPENAI_API_KEY) {
      console.log("OpenAI API key not configured, using fallback");
      return getFallbackClassification(species);
    }

    const prompt = `Du är en expert på svensk jakt och djurklassificering. Baserat på artnamnet "${species}", bestäm vilken typ av djur det är enligt svenska jakttermer.

Möjliga kategorier:
- bock (hane av hjortdjur som rådjur, kronhjort, dovhjort)
- hondjur (hona av hjortdjur som rådjur, kronhjort, dovhjort)
- kalv (ung hjort, under 1 år)
- ungdjur (ungt djur, 1-2 år)
- tjur (hane av älg)
- ko (hona av älg)
- hane (hane av andra arter som vildsvin, ren)
- hona (hona av andra arter som vildsvin, ren)
- övrig (om ingen specifik kategori passar)

Svara endast med JSON i detta format: {"animalType": "kategori", "confidence": 0.95, "explanation": "kort förklaring"}`;

    console.log("Making OpenAI API request...");
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Du är en expert på svensk jakt och djurklassificering. Svara alltid med valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1, // Low temperature for consistent results
    });

    console.log("OpenAI API response received");
    const content = response.choices[0].message.content;
    console.log("Response content:", content);
    
    const result = JSON.parse(content || "{}");
    console.log("Parsed result:", result);
    
    return {
      animalType: result.animalType || "övrig",
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      explanation: result.explanation || "Automatisk klassificering baserad på artnamn"
    };
  } catch (error) {
    console.error("Error classifying animal type:", error);
    console.error("Error details:", error instanceof Error ? error.message : error);
    console.log("OpenAI API failed, using fallback classification");
    return getFallbackClassification(species);
  }
}