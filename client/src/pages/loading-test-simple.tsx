export default function LoadingTestSimple() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-3xl font-bold text-center text-gray-800">
          Simple Loading Test
        </h1>
        
        <div className="bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-lg font-semibold mb-4">Basic Spinner</h2>
          <div className="flex flex-col items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
            <p className="text-gray-600">This should work fine</p>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-lg text-center">
          <h2 className="text-lg font-semibold mb-4">Video Test (No Fox Yet)</h2>
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-12 h-12 mb-4">
              <video 
                className="w-full h-full object-contain"
                autoPlay
                loop
                muted
                playsInline
                onError={(e) => {
                  const target = e.target as HTMLVideoElement;
                  target.style.display = 'none';
                  const fallback = target.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'block';
                }}
              >
                <source src="/fox-loading.mp4" type="video/mp4" />
                <source src="/fox-loading.webm" type="video/webm" />
              </video>
              
              <div 
                className="animate-spin rounded-full border-2 border-gray-300 border-t-green-600 w-full h-full absolute inset-0"
                style={{ display: 'none' }}
              ></div>
            </div>
            <p className="text-gray-600">Video will fallback to spinner until fox files added</p>
          </div>
        </div>
      </div>
    </div>
  );
}