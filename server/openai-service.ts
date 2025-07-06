import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface AnimalClassification {
  animalType: string;
  confidence: number;
  explanation: string;
}

interface WeightEstimation {
  estimatedWeight: number;
  weightRange: {
    min: number;
    max: number;
  };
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

// Fallback weight estimation for when OpenAI is not available
function getFallbackWeightEstimation(species: string, animalType?: string): WeightEstimation {
  const lowerSpecies = species.toLowerCase();
  
  if (lowerSpecies === "älg") {
    if (animalType === "tjur") {
      return {
        estimatedWeight: 450,
        weightRange: { min: 350, max: 550 },
        confidence: 0.7,
        explanation: "Typisk vikt för älgtjur i Sverige"
      };
    } else if (animalType === "ko") {
      return {
        estimatedWeight: 350,
        weightRange: { min: 250, max: 450 },
        confidence: 0.7,
        explanation: "Typisk vikt för älgko i Sverige"
      };
    }
    return {
      estimatedWeight: 400,
      weightRange: { min: 250, max: 550 },
      confidence: 0.6,
      explanation: "Allmän viktskattning för älg"
    };
  } else if (lowerSpecies === "rådjur") {
    return {
      estimatedWeight: 25,
      weightRange: { min: 15, max: 35 },
      confidence: 0.7,
      explanation: "Typisk vikt för rådjur"
    };
  } else if (lowerSpecies === "vildsvin") {
    return {
      estimatedWeight: 80,
      weightRange: { min: 40, max: 120 },
      confidence: 0.6,
      explanation: "Vikt varierar kraftigt för vildsvin beroende på ålder och kön"
    };
  } else if (lowerSpecies === "kronhjort") {
    return {
      estimatedWeight: 180,
      weightRange: { min: 120, max: 240 },
      confidence: 0.7,
      explanation: "Typisk vikt för kronhjort"
    };
  }
  
  return {
    estimatedWeight: 50,
    weightRange: { min: 20, max: 100 },
    confidence: 0.3,
    explanation: "Allmän viktskattning - kontrollera med artspecifika referenser"
  };
}

export async function estimateAnimalWeight(
  species: string, 
  animalType?: string,
  animalAge?: number
): Promise<WeightEstimation> {
  try {
    console.log(`Estimating weight for species: ${species}, type: ${animalType}, age: ${animalAge}`);
    
    if (!process.env.OPENAI_API_KEY) {
      console.log("OpenAI API key not configured, using fallback");
      return getFallbackWeightEstimation(species, animalType);
    }

    const ageInfo = animalAge ? `djuret är ${animalAge} år gammalt` : "ålder ej specificerad";
    const typeInfo = animalType ? `djurtyp: ${animalType}` : "djurtyp ej specificerad";

    const prompt = `Du är en expert på svensk fauna och jakt. Skatta vikten för följande djur baserat på svensk data:
    
Art: ${species}
${typeInfo}
${ageInfo}

Baserat på svenska förhållanden och typiska vikter för denna art, ge en viktskattning med:
- En estimerad vikt i kg
- Ett viktintervall (min-max) som täcker 80% av populationen
- Konfidensgrad (0-1) för skattningen
- En kort förklaring

Svara endast med JSON i detta format: 
{
  "estimatedWeight": 150,
  "weightRange": {"min": 120, "max": 180},
  "confidence": 0.85,
  "explanation": "Baserat på svenska data för vuxen hane"
}`;

    console.log("Making OpenAI API request for weight estimation...");
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "Du är en expert på svensk fauna och jakt. Svara alltid med valid JSON och realistiska vikter baserat på svenska data."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    console.log("OpenAI weight estimation response received");
    const content = response.choices[0].message.content;
    console.log("Weight response content:", content);
    
    const result = JSON.parse(content || "{}");
    console.log("Parsed weight result:", result);
    
    return {
      estimatedWeight: result.estimatedWeight || 50,
      weightRange: {
        min: result.weightRange?.min || 30,
        max: result.weightRange?.max || 70
      },
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      explanation: result.explanation || "AI-baserad viktskattning"
    };
  } catch (error) {
    console.error("Error estimating animal weight:", error);
    console.error("Error details:", error instanceof Error ? error.message : error);
    console.log("OpenAI weight estimation failed, using fallback");
    return getFallbackWeightEstimation(species, animalType);
  }
}