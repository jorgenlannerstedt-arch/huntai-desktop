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
    small: 'w-8 h-8',
    medium: 'w-12 h-12', 
    large: 'w-16 h-16',
    'extra-large': 'w-24 h-24'
  };
  
  const textSizeClasses = {
    small: 'text-sm',
    medium: 'text-lg',
    large: 'text-2xl',
    'extra-large': 'text-4xl'
  };

  // Show custom app logo if set, otherwise default to HB
  if (appSettings && 'logoUrl' in appSettings && appSettings.logoUrl) {
    return (
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden ${className}`}>
        <img 
          src={appSettings.logoUrl} 
          alt="Huntbook" 
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Default app logo with HB initials
  return (
    <div className={`${sizeClasses[size]} bg-forest rounded-full flex items-center justify-center ${className}`}>
      <span className={`${textSizeClasses[size]} font-bold text-white`}>HB</span>
    </div>
  );
}