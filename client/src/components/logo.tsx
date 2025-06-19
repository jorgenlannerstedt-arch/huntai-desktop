import { useQuery } from "@tanstack/react-query";

interface LogoProps {
  size?: 'small' | 'medium' | 'large' | 'extra-large';
  className?: string;
}

export default function Logo({ size = 'medium', className = '' }: LogoProps) {
  const { data: appSettings } = useQuery<{ logoUrl?: string }>({
    queryKey: ["/api/app-logo"],
    retry: false,
  });

  const sizeClasses = {
    small: 'h-8',
    medium: 'h-12', 
    large: 'h-16',
    'extra-large': 'h-24'
  };
  
  const textSizeClasses = {
    small: 'text-sm',
    medium: 'text-lg',
    large: 'text-2xl',
    'extra-large': 'text-4xl'
  };

  // Show custom app logo if set, otherwise default to HB
  if (appSettings?.logoUrl) {
    return (
      <img 
        src={appSettings.logoUrl} 
        alt="Huntbook" 
        className={`${sizeClasses[size]} w-auto object-contain ${className}`}
      />
    );
  }

  // Default app logo with HB initials
  return (
    <div className={`${sizeClasses[size]} bg-forest rounded-full flex items-center justify-center ${className}`}>
      <span className={`${textSizeClasses[size]} font-bold text-white`}>HB</span>
    </div>
  );
}