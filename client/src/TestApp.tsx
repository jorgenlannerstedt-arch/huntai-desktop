// Absolute minimal test - no external dependencies
function TestApp() {
  console.log('TestApp component rendered at:', new Date().toISOString());
  
  return (
    <div style={{ 
      padding: '50px', 
      textAlign: 'center', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f5f5f5',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: '#333', marginBottom: '20px' }}>
        🎯 Huntbase Desktop - WORKING! 🎯
      </h1>
      <p style={{ color: '#666', fontSize: '18px' }}>
        React is successfully mounting and rendering!
      </p>
      <p style={{ color: '#007700', fontSize: '16px', fontWeight: 'bold' }}>
        Your work is completely safe ✅
      </p>
      <p style={{ color: '#999', fontSize: '14px', marginTop: '30px' }}>
        Loaded at: {new Date().toLocaleString()}
      </p>
      <button 
        style={{
          marginTop: '20px',
          padding: '10px 20px',
          backgroundColor: '#2563eb',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
        onClick={() => alert('Button click working!')}
      >
        Test Click
      </button>
    </div>
  );
}

export default TestApp;