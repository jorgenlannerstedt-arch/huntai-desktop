interface FoxLoaderProps {
  size?: number;
  message?: string;
  className?: string;
}

export const FoxLoader = ({ 
  size = 80, 
  message = "Laddar...", 
  className = "" 
}: FoxLoaderProps) => {
  // Calculate container size to ensure fox isn't cropped - much larger margin
  const containerSize = size + 50;
  
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* White circle container - generous sizing to prevent cropping */}
      <div 
        className="bg-white rounded-full shadow-lg flex items-center justify-center overflow-hidden"
        style={{ width: containerSize, height: containerSize }}
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          className="object-contain"
          style={{ 
            width: size * 1.1, 
            height: size * 1.1,
            maxWidth: containerSize - 16,
            maxHeight: containerSize - 16
          }}
          onLoadStart={() => console.log('Video loading started')}
          onCanPlay={() => console.log('Video can play')}
          onError={(e) => console.error('Video error:', e)}
        >
          <source src="/fox-loading.webm" type="video/webm" />
          <source src="/fox-loading.mp4" type="video/mp4" />
          {/* Fallback for browsers that don't support video */}
          Your browser does not support the video tag.
        </video>
      </div>
      
      {/* Loading text */}
      <p className="mt-3 text-sm text-gray-600 font-medium">
        {message}
      </p>
    </div>
  );
};