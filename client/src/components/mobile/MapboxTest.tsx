import { useEffect, useState } from 'react';

const MAPBOX_TOKEN = "pk.eyJ1Ijoid2hvb29vcCIsImEiOiJjbWRkMWh0MGowMzQ2MmxxeHV4Zml4YnZyIn0.5RjkOoxIU_xefFZR60epOw";

export default function MapboxTest() {
  const [testResults, setTestResults] = useState<any[]>([]);

  useEffect(() => {
    const runTests = async () => {
      const results: any[] = [];
      
      // Test 1: Basic token validation
      try {
        const response = await fetch(`https://api.mapbox.com/styles/v1/mapbox/outdoors-v12?access_token=${MAPBOX_TOKEN}`);
        results.push({
          test: "Token Validation",
          status: response.status,
          success: response.status === 200,
          details: `${response.status} ${response.statusText}`
        });
      } catch (error) {
        results.push({
          test: "Token Validation", 
          status: "ERROR",
          success: false,
          details: String(error)
        });
      }

      // Test 2: Tiles API
      try {
        const response = await fetch(`https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/tiles/512/0/0/0?access_token=${MAPBOX_TOKEN}`);
        results.push({
          test: "Tile Loading",
          status: response.status,
          success: response.status === 200,
          details: `${response.status} ${response.statusText} - Content-Type: ${response.headers.get('content-type')}`
        });
      } catch (error) {
        results.push({
          test: "Tile Loading",
          status: "ERROR", 
          success: false,
          details: String(error)
        });
      }

      // Test 3: Account info
      try {
        const response = await fetch(`https://api.mapbox.com/tokens/v2?access_token=${MAPBOX_TOKEN}`);
        results.push({
          test: "Account Info",
          status: response.status,
          success: response.status === 200,
          details: `${response.status} ${response.statusText}`
        });
      } catch (error) {
        results.push({
          test: "Account Info",
          status: "ERROR",
          success: false,
          details: String(error)
        });
      }

      setTestResults(results);
    };

    runTests();
  }, []);

  return (
    <div className="p-4 bg-gray-100 min-h-screen">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Mapbox Token Test</h1>
        
        <div className="bg-white p-4 rounded-lg shadow mb-4">
          <h2 className="font-semibold mb-2">Token Info</h2>
          <p className="text-sm font-mono break-all text-gray-600">{MAPBOX_TOKEN}</p>
          <p className="text-sm mt-2">Domain: {window.location.hostname}</p>
          <p className="text-sm">Full URL: {window.location.href}</p>
        </div>

        {testResults.map((result, index) => (
          <div key={index} className={`p-4 rounded-lg mb-4 ${result.success ? 'bg-green-100' : 'bg-red-100'}`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">{result.test}</h3>
              <span className={`px-2 py-1 rounded text-sm ${result.success ? 'bg-green-200 text-green-800' : 'bg-red-200 text-red-800'}`}>
                {result.success ? '✅ PASS' : '❌ FAIL'}
              </span>
            </div>
            <p className="text-sm text-gray-600">{result.details}</p>
          </div>
        ))}
      </div>
    </div>
  );
}