import React from 'react';

export default function SimpleMobileTest() {
  return (
    <div style={{ 
      position: 'fixed', 
      inset: 0,
      backgroundColor: '#059669',
      color: 'white',
      padding: '20px',
      fontSize: '24px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center'
    }}>
      <h1 style={{ marginBottom: '20px' }}>Huntcenter Mobile</h1>
      <p style={{ marginBottom: '10px' }}>Phone Interface Working</p>
      <p style={{ fontSize: '18px', opacity: 0.8 }}>This confirms React is rendering on mobile</p>
      
      {/* Connection Status */}
      <div style={{ 
        position: 'fixed', 
        top: '8px', 
        right: '8px',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px',
        border: '1px solid #22c55e'
      }}>
        <span style={{ color: '#22c55e' }}>●</span> HTTP Polling
      </div>
    </div>
  );
}