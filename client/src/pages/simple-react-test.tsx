export default function SimpleReactTest() {
  return (
    <div style={{ 
      height: '100vh', 
      width: '100%', 
      backgroundColor: 'white', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      flexDirection: 'column'
    }}>
      <h1 style={{ color: 'black', fontSize: '24px' }}>React Works on iPhone!</h1>
      <p style={{ color: 'gray', marginTop: '16px' }}>Simple React test successful</p>
    </div>
  );
}