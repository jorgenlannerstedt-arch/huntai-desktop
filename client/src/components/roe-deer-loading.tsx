interface RoeDeerLoadingProps {
  size?: number;
  className?: string;
}

export default function RoeDeerLoading({ size = 40, className = "" }: RoeDeerLoadingProps) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className="animate-bounce"
      >
        {/* Roe deer body */}
        <ellipse
          cx="50"
          cy="60"
          rx="20"
          ry="15"
          fill="#8B4513"
          className="animate-pulse"
        >
          <animateTransform
            attributeName="transform"
            type="scale"
            values="1;1.1;1"
            dur="0.8s"
            repeatCount="indefinite"
          />
        </ellipse>
        
        {/* Roe deer head */}
        <circle
          cx="50"
          cy="35"
          r="12"
          fill="#A0522D"
        >
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0,0;2,0;0,0;-2,0;0,0"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </circle>
        
        {/* Ears */}
        <ellipse cx="45" cy="28" rx="3" ry="6" fill="#8B4513" transform="rotate(-30 45 28)" />
        <ellipse cx="55" cy="28" rx="3" ry="6" fill="#8B4513" transform="rotate(30 55 28)" />
        
        {/* Eyes */}
        <circle cx="47" cy="33" r="2" fill="#000" />
        <circle cx="53" cy="33" r="2" fill="#000" />
        <circle cx="47.5" cy="32.5" r="0.5" fill="#FFF" />
        <circle cx="53.5" cy="32.5" r="0.5" fill="#FFF" />
        
        {/* Nose */}
        <ellipse cx="50" cy="38" rx="1.5" ry="1" fill="#000" />
        
        {/* Small antlers (male roe deer) */}
        <path
          d="M 45 25 L 43 20 M 45 25 L 47 20"
          stroke="#654321"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M 55 25 L 57 20 M 55 25 L 53 20"
          stroke="#654321"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
        
        {/* Running legs with animation */}
        <g className="running-legs">
          {/* Front legs */}
          <line x1="40" y1="70" x2="35" y2="85" stroke="#8B4513" strokeWidth="3" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 40 70;15 40 70;0 40 70;-15 40 70;0 40 70"
              dur="0.6s"
              repeatCount="indefinite"
            />
          </line>
          <line x1="45" y1="70" x2="40" y2="85" stroke="#8B4513" strokeWidth="3" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="-15 45 70;0 45 70;15 45 70;0 45 70;-15 45 70"
              dur="0.6s"
              repeatCount="indefinite"
            />
          </line>
          
          {/* Back legs */}
          <line x1="55" y1="70" x2="60" y2="85" stroke="#8B4513" strokeWidth="3" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="15 55 70;0 55 70;-15 55 70;0 55 70;15 55 70"
              dur="0.6s"
              repeatCount="indefinite"
            />
          </line>
          <line x1="60" y1="70" x2="65" y2="85" stroke="#8B4513" strokeWidth="3" strokeLinecap="round">
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 60 70;-15 60 70;0 60 70;15 60 70;0 60 70"
              dur="0.6s"
              repeatCount="indefinite"
            />
          </line>
        </g>
        
        {/* Tail */}
        <ellipse
          cx="72"
          cy="58"
          rx="3"
          ry="5"
          fill="#8B4513"
        >
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="0 72 58;10 72 58;0 72 58;-10 72 58;0 72 58"
            dur="1s"
            repeatCount="indefinite"
          />
        </ellipse>
        
        {/* Motion lines to show running */}
        <g opacity="0.6">
          <line x1="20" y1="45" x2="25" y2="45" stroke="#DDD" strokeWidth="1">
            <animate attributeName="opacity" values="0;1;0" dur="0.8s" repeatCount="indefinite" />
          </line>
          <line x1="18" y1="50" x2="23" y2="50" stroke="#DDD" strokeWidth="1">
            <animate attributeName="opacity" values="0;1;0" dur="0.8s" begin="0.2s" repeatCount="indefinite" />
          </line>
          <line x1="16" y1="55" x2="21" y2="55" stroke="#DDD" strokeWidth="1">
            <animate attributeName="opacity" values="0;1;0" dur="0.8s" begin="0.4s" repeatCount="indefinite" />
          </line>
        </g>
      </svg>
    </div>
  );
}