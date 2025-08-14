import TheBox from '@/components/mobile/TheBox';

export default function VoiceRecognitionTest() {
  return (
    <div className="min-h-screen bg-sage relative">
      {/* Mobile-optimized meta tags */}
      <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
      <meta name="theme-color" content="#f97316" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      
      {/* The Box with voice recognition in completed hunt state */}
      <TheBox
        huntName="Test Hunt - Voice Recognition"
        passName="Test Pass"
        userName="Test User"
        distanceToPass={5} // Close distance
        isNavigatingToPass={false}
        onNavigateToPass={() => {}}
        huntMode="started" // Hunt started mode
        selectedMode="active"
        onModeSelect={() => {}}
        currentDay={1}
        totalDays={1}
        currentSat={1}
        totalSats={1}
        hasConfirmedArrival={true}
        isNearPass={true}
        showModeSelection={false}
        isStartingNewDay={false}
        isFinalDayComplete={true} // This triggers the voice recognition interface
        currentDayStatus="active"
      />
      
      {/* Background content to make it look authentic */}
      <div className="pt-80 p-6">
        <div className="bg-white rounded-lg p-4 shadow">
          <h2 className="text-lg font-bold mb-2">Voice Recognition Test</h2>
          <p className="text-gray-600 text-sm">
            This is a test page for voice recognition functionality. 
            The voice recording interface should appear in the brown box above.
          </p>
          <ul className="mt-4 text-sm text-gray-600 space-y-1">
            <li>• Try the microphone button for voice recording</li>
            <li>• Use "Test rapport (debug)" to verify API connection</li>
            <li>• Use manual text input if voice doesn't work</li>
            <li>• Check Hunt Leader Admin to see reports appear in real-time</li>
          </ul>
        </div>
      </div>
    </div>
  );
}