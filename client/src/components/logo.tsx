import { useQuery } from "@tanstack/react-query";

interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export default function Logo({ size = 'medium', className = '' }: LogoProps) {
  const { data: appSettings } = useQuery({
    queryKey: ["/api/admin/app-settings"],
    retry: false,
  });

  const sizeClasses = {
    small: 'w-8 h-8',
    medium: 'w-12 h-12', 
    large: 'w-16 h-16'
  };
  
  const textSizeClasses = {
    small: 'text-sm',
    medium: 'text-lg',
    large: 'text-2xl'
  };

  // Show custom app logo if set, otherwise default to AH
  if (appSettings?.logoUrl) {
    return (
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden ${className}`}>
        <img 
          src={appSettings.logoUrl} 
          alt="AfterHunt" 
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Default app logo with AH initials
  return (
    <div className={`${sizeClasses[size]} bg-forest rounded-full flex items-center justify-center ${className}`}>
      <span className={`${textSizeClasses[size]} font-bold text-white`}>AH</span>
    </div>
  );
}