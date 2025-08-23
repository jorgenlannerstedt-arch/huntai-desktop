export default function BlankTrophyCard() {
  const handleClick = () => {
    // Navigate to add new hunt/trophy page
    window.location.href = '/add-hunt';
  };

  return (
    <div 
      className="cursor-pointer hover:scale-[1.06] flex flex-col" 
      style={{ 
        width: "140px",
        transition: 'transform 0.5s ease-in',
        willChange: 'transform'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transition = 'transform 0.2s ease-out';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transition = 'transform 0.5s ease-in';
      }}
      onClick={handleClick}
    >
      {/* Blank trophy SVG with text overlay */}
      <div className="relative overflow-hidden flex items-center justify-center" style={{ width: "140px", height: "140px" }}>
        <svg 
          width="140" 
          height="140" 
          viewBox="0 0 173 174"
          className="w-full h-full object-contain absolute inset-0"
          style={{ 
            imageRendering: 'auto',
            filter: 'blur(0)',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden'
          }}
        >
          <path 
            fill="#e8e3d1" 
            d="M150.33,0H22.67S0,3.22,0,27.16v82.45s.33,64.39,83.84,64.39c.91,0,1.79-.03,2.66-.07.87.04,1.75.07,2.66.07,83.51,0,83.84-64.39,83.84-64.39V27.16c0-23.94-22.67-27.16-22.67-27.16Z"
          />
        </svg>
        
        {/* Text overlaid inside the trophy */}
        <button 
          type="button"
          className="font-bold text-xs leading-tight text-center bg-transparent border-none cursor-pointer relative z-10"
          style={{ 
            background: 'none',
            border: 'none',
            padding: 0,
            margin: 0,
            color: 'rgba(0, 0, 0, 0.7)'
          }}
        >
          + Nytt vilt
        </button>
      </div>
      
      {/* Empty space below to match other trophy cards */}
      <div className="flex flex-col items-center justify-center text-center mt-2" style={{ width: "140px" }}>
        {/* Empty space for consistent layout */}
      </div>
    </div>
  );
}