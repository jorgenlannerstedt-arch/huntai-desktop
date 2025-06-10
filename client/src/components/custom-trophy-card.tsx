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

  const handleClick = () => {
    window.location.href = `/hunts/species/${species}`;
  };

  return (
    <div 
      className={`relative overflow-hidden cursor-pointer hover:scale-105 transition-transform ${className}`} 
      style={{ width: "179px", height: "179px" }}
      onClick={handleClick}
    >
      {/* PNG image with transparent background */}
      <img
        src={trophyCard.imageUrl}
        alt={species}
        className="w-full h-full object-contain"
        style={{ imageRendering: 'crisp-edges' }}
      />
      
      {/* Text content in the lower third of the illustration */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 flex flex-col items-center justify-center text-center">
        <h3 className="font-bold text-lg capitalize leading-tight text-black" style={{ marginBottom: '2px', transform: 'translateY(-2px)' }}>
          {species}
        </h3>
        <div className="bg-gray-800/50 w-6 h-6 rounded-full flex items-center justify-center" style={{ marginTop: '-5px' }}>
          <span className="text-xs font-bold text-white leading-none" style={{ transform: 'translate(1px, 1px)' }}>
            {count}
          </span>
        </div>
      </div>
    </div>
  );
}