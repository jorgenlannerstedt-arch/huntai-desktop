import { useQuery } from "@tanstack/react-query";
import TrophyCard from "@/components/trophy-card";
import CustomTrophyCard from "@/components/custom-trophy-card";

interface TrophyDisplayProps {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
  lastAmmunitionType: string | null;
  lastAnimalAge: number | null;
  lastAnimalWeight: number | null;
  clickable?: boolean;
}

interface TrophyCardData {
  id: number;
  species: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export default function TrophyDisplay({
  species,
  count,
  lastHuntDate,
  bestDistance,
  lastAmmunitionType,
  lastAnimalAge,
  lastAnimalWeight,
  clickable = true,
}: TrophyDisplayProps) {
  // Check if custom trophy card exists for this species
  const { data: customCard, isLoading } = useQuery<TrophyCardData>({
    queryKey: ["/api/trophy-cards", species],
    retry: false,
  });

  // Show loading state to prevent flicker
  if (isLoading) {
    return (
      <div 
        className="cursor-pointer flex flex-col" 
        style={{ width: "140px", height: "140px" }}
      >
        <div className="relative overflow-hidden bg-transparent" style={{ width: "140px", height: "140px" }}>
          {/* Transparent placeholder while loading */}
        </div>
      </div>
    );
  }

  // If custom card exists, show it; otherwise show default trophy card
  if (customCard) {
    console.log('Using custom trophy card for:', species);
    return (
      <CustomTrophyCard
        species={species}
        count={count}
        clickable={clickable}
      />
    );
  }

  console.log('Using default trophy card for:', species);
  return (
    <TrophyCard
      species={species}
      count={count}
      lastHuntDate={lastHuntDate}
      bestDistance={bestDistance}
      lastAmmunitionType={lastAmmunitionType}
      lastAnimalAge={lastAnimalAge}
      lastAnimalWeight={lastAnimalWeight}
      clickable={clickable}
    />
  );
}