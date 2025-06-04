interface LogoProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export default function Logo({ size = 'medium', className = '' }: LogoProps) {
  const customLogo = localStorage.getItem('afterhunt-logo');
  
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

  if (customLogo) {
    return (
      <div className={`${sizeClasses[size]} rounded-full overflow-hidden ${className}`}>
        <img 
          src={customLogo} 
          alt="AfterHunt logotyp" 
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  // Default logo with AH initials
  return (
    <div className={`${sizeClasses[size]} bg-forest rounded-full flex items-center justify-center ${className}`}>
      <span className={`${textSizeClasses[size]} font-bold text-white`}>AH</span>
    </div>
  );
}