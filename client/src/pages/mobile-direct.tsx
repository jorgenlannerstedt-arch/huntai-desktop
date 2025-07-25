export default function MobileDirect() {
  console.log('MobileDirect: Rendering your exact design from images');
  
  // Your exact design from the images you provided
  return (
    <div 
      className="relative w-full h-screen overflow-hidden flex items-center justify-center" 
      style={{ backgroundColor: '#2B3544' }}
    >
      <div className="text-center text-white space-y-6 px-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-3 text-white">Navigera till S2</h1>
          <p className="text-lg text-gray-300">Pass: S2 • Dag 1</p>
        </div>
        
        <button
          onClick={() => {
            console.log('🎯 Navigation button clicked');
            // Load the map navigation here
          }}
          className="px-8 py-4 bg-orange-500 text-white font-bold text-xl rounded-lg hover:bg-orange-600 transition-colors shadow-lg"
          style={{ backgroundColor: '#E67E22' }}
        >
          Navigera till S2
        </button>
        
        <div className="text-sm text-gray-400 max-w-md mx-auto mt-6">
          Tryck för att starta GPS-navigation till din tilldelade pass
        </div>
      </div>
    </div>
  );
}