// Absolute minimal test - no external dependencies
function TestApp() {
  return (
    <div style={{ 
      padding: '50px', 
      textAlign: 'center', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f5f5f5',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: '#333', marginBottom: '20px' }}>
        Huntbase Test - Working!
      </h1>
      <p style={{ color: '#666', fontSize: '18px' }}>
        If you see this message, React is working correctly.
      </p>
      <p style={{ color: '#999', fontSize: '14px', marginTop: '30px' }}>
        Server time: {new Date().toLocaleString()}
      </p>
    </div>
  );
}

export default TestApp;