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
  return (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      {/* White circle container - sized to fit content snugly */}
      <div 
        className="bg-white rounded-full shadow-lg flex items-center justify-center p-2"
        style={{ width: size + 16, height: size + 16 }}
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          width={size}
          height={size}
          className="rounded-full object-cover"
          style={{ width: size, height: size }}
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