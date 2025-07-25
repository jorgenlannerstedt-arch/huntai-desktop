export default function MobileAppSimple() {
  console.log('MobileAppSimple component rendered');
  
  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      left: 0, 
      right: 0, 
      bottom: 0, 
      backgroundColor: '#3b82f6', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      <div style={{ textAlign: 'center', color: 'white' }}>
        <h1 style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '16px' }}>
          Mobile App Test
        </h1>
        <p style={{ fontSize: '18px', marginBottom: '16px' }}>
          This is a simple mobile app test
        </p>
        <button 
          onClick={() => console.log('Button clicked')}
          style={{ 
            backgroundColor: '#1e40af', 
            color: 'white', 
            padding: '12px 24px', 
            borderRadius: '8px', 
            border: 'none',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
        >
          Test Button
        </button>
      </div>
    </div>
  );
}