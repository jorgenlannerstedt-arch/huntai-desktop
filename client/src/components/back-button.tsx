import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

interface BackButtonProps {
  text?: string;
  onClick?: () => void;
  className?: string;
}

export default function BackButton({ 
  text = "Tillbaka", 
  onClick, 
  className = "text-orange-600 hover:text-orange-700 flex items-center mb-4" 
}: BackButtonProps) {
  const [, setLocation] = useLocation();
  
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      setLocation("/");
    }
  };

  return (
    <Button 
      variant="ghost" 
      className={className}
      onClick={handleClick}
    >
      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
      {text}
    </Button>
  );
}