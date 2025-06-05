import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface AnimalClassification {
  animalType: string;
  confidence: number;
  explanation: string;
}

export async function classifyAnimalType(species: string): Promise<AnimalClassification> {
  try {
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

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      animalType: result.animalType || "övrig",
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      explanation: result.explanation || "Automatisk klassificering baserad på artnamn"
    };
  } catch (error) {
    console.error("Error classifying animal type:", error);
    return {
      animalType: "övrig",
      confidence: 0.1,
      explanation: "Kunde inte klassificera automatiskt - välj manuellt"
    };
  }
}