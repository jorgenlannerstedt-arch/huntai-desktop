// Emergency minimal main.tsx to isolate React startup issues
console.log('=== EMERGENCY MAIN.TSX STARTING ===');

try {
  // Test if basic React imports work
  console.log('Step 1: Testing React imports...');
  const { createRoot } = await import("react-dom/client");
  console.log('Step 2: React DOM imported successfully');
  
  const App = await import("./App");
  console.log('Step 3: App component imported successfully');
  
  console.log('Step 4: Looking for root element...');
  const rootElement = document.getElementById("root");
  
  if (!rootElement) {
    console.error('CRITICAL: Root element not found');
    document.body.innerHTML = '<div style="background: red; color: white; padding: 20px; font-size: 2rem;">ROOT ELEMENT MISSING</div>';
  } else {
    console.log('Step 5: Root element found, creating React root...');
    const root = createRoot(rootElement);
    
    console.log('Step 6: Rendering App...');
    root.render(<App.default />);
    console.log('=== SUCCESS: App rendered ===');
  }
} catch (error) {
  console.error('=== CRITICAL ERROR IN MAIN.TSX ===', error);
  document.body.innerHTML = `
    <div style="background: red; color: white; padding: 20px; font-size: 1.5rem;">
      <h1>MAIN.TSX ERROR</h1>
      <p>Error: ${error instanceof Error ? error.message : 'Unknown error'}</p>
      <p>Stack: ${error instanceof Error ? error.stack : 'No stack'}</p>
    </div>
  `;
}
