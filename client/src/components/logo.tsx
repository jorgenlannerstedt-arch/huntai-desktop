import { useQuery } from "@tanstack/react-query";

interface LogoProps {
  size?: 'small' | 'medium' | 'large' | 'extra-large';
  className?: string;
  type?: 'horizontal' | 'standing' | 'legacy';
}

export default function Logo({ size = 'medium', className = '', type = 'horizontal' }: LogoProps) {
  const endpoint = type === 'standing' ? "/api/logo-standing" : 
                   type === 'horizontal' ? "/api/logo-horizontal" : 
                   "/api/app-logo";
                   
  const { data: logoData } = useQuery<{ logoUrl?: string }>({
    queryKey: [endpoint],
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

  // Show custom logo if set, otherwise default based on type
  if (logoData?.logoUrl) {
    return (
      <img 
        src={logoData.logoUrl} 
        alt="Huntbook" 
        className={`${sizeClasses[size]} w-auto object-contain ${className}`}
      />
    );
  }

  // Default logo based on type
  if (type === 'standing') {
    return (
      <div className={`${sizeClasses[size]} bg-forest rounded flex items-center justify-center ${className}`} style={{ aspectRatio: '2/3' }}>
        <span className={`${textSizeClasses[size]} font-bold text-white`}>AH</span>
      </div>
    );
  } else if (type === 'horizontal') {
    return (
      <div className={`${sizeClasses[size]} bg-forest rounded flex items-center justify-center px-4 ${className}`} style={{ aspectRatio: '3/1', minWidth: '120px' }}>
        <span className={`${textSizeClasses[size]} font-bold text-white`}>HUNTBOOK</span>
      </div>
    );
  } else {
    // Legacy circular logo
    return (
      <div className={`${sizeClasses[size]} bg-forest rounded-full flex items-center justify-center ${className}`}>
        <span className={`${textSizeClasses[size]} font-bold text-white`}>HB</span>
      </div>
    );
  }
}