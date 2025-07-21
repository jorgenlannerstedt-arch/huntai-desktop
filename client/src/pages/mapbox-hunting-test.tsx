import MapboxHuntingMap from '@/components/mobile/MapboxHuntingMap';

export default function MapboxHuntingTest() {
  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Mapbox Hunting Map Test</h1>
        
        <div className="bg-white rounded-lg shadow-lg p-4">
          <h2 className="text-lg font-semibold mb-4">Terrain Map with Bergvik Marker</h2>
          <MapboxHuntingMap className="h-96 rounded" />
        </div>

        <div className="mt-6 bg-white rounded-lg shadow-lg p-4">
          <h2 className="text-lg font-semibold mb-2">Expected Results</h2>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>✅ Outdoor terrain map should load</li>
            <li>✅ Red marker at Bergvik coordinates (59.7249, 17.4506)</li>
            <li>✅ Popup showing "Bergvik Hunting Area" on marker click</li>
            <li>✅ "Ready" status indicator in top-left corner</li>
            <li>✅ No 403 errors in console</li>
          </ul>
        </div>
      </div>
    </div>
  );
}