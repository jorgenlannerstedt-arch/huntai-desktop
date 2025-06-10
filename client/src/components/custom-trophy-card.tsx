import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";

interface CustomTrophyCardProps {
  species: string;
  count: number;
  className?: string;
}

interface TrophyCard {
  id: number;
  species: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export default function CustomTrophyCard({ species, count, className = "" }: CustomTrophyCardProps) {
  // Fetch all custom trophy cards
  const { data: trophyCards = [] } = useQuery<TrophyCard[]>({
    queryKey: ["/api/trophy-cards"],
    retry: false,
  });

  // Find trophy card for this specific species
  const trophyCard = trophyCards.find(card => card.species === species);

  // If no custom card exists, return null so we fall back to default trophy display
  if (!trophyCard) {
    return null;
  }

  return (
    <Card className={`relative overflow-hidden ${className}`} style={{ width: "179px", height: "179px" }}>
      {/* Transparent background to show the custom image properly */}
      <div className="absolute inset-0 bg-transparent">
        <img
          src={trophyCard.imageUrl}
          alt={species}
          className="w-full h-full object-contain"
          style={{ imageRendering: 'crisp-edges' }}
        />
      </div>
      
      {/* Text content with semi-transparent background for readability */}
      <div className="absolute bottom-0 left-0 right-0 p-2 bg-black/50 rounded-b-lg">
        <h3 className="font-bold text-sm capitalize leading-tight mb-1 text-white">
          {species}
        </h3>
        <p className="text-xs font-medium text-white">
          {count} {count === 1 ? 'trofe' : 'troféer'}
        </p>
      </div>
    </Card>
  );
}