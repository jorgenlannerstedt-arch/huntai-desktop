// Direct mobile component that bypasses all authentication and loading screens
export default function MobileDirect() {
  console.log('MobileDirect component rendered - bypassing all auth');
  
  // Render your exact design directly
  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
      <div className="text-center text-white space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Navigera till S2</h1>
          <p className="text-lg text-gray-300">Pass: S2 • Dag 1</p>
        </div>
        
        <button
          onClick={() => {
            console.log('🎯 Starting navigation to S2');
            // This will load your original NavigateToStand component
            import("@/components/mobile/NavigateToStand").then(({ default: NavigateToStand }) => {
              const root = document.getElementById('root');
              if (root) {
                // Dynamically render your original component
                const React = require('react');
                const ReactDOM = require('react-dom/client');
                const reactRoot = ReactDOM.createRoot(root);
                reactRoot.render(React.createElement(NavigateToStand));
              }
            });
          }}
          className="px-8 py-4 bg-orange-500 text-white font-bold text-xl rounded-lg hover:bg-orange-600 transition-colors"
        >
          Navigera till S2
        </button>
        
        <div className="text-sm text-gray-400 max-w-md mx-auto">
          Tryck för att starta GPS-navigation till din tilldelade pass
        </div>
      </div>
    </div>
  );
}