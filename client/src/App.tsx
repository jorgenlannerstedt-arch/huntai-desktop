import { Switch, Route } from "wouter";

function App() {
  console.log('SIMPLIFIED APP - BUILDING MOBILE HUNT INTERFACE');
  
  return (
    <Switch>
      <Route path="/navigate-to-stand">
        <div style={{ 
          backgroundColor: '#1f2937', 
          height: '100vh', 
          color: 'white', 
          display: 'flex', 
          flexDirection: 'column',
          alignItems: 'center', 
          justifyContent: 'center', 
          fontSize: '1.5rem',
          fontFamily: 'Arial, sans-serif',
          padding: '20px'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', color: '#f97316' }}>
              🎯 Hunt Navigation
            </h1>
            <p style={{ fontSize: '1.2rem', opacity: 0.9 }}>
              Magnus → Stand S1
            </p>
          </div>
          
          <div style={{ 
            backgroundColor: '#374151', 
            padding: '1.5rem', 
            borderRadius: '0.5rem',
            textAlign: 'center',
            maxWidth: '400px'
          }}>
            <div style={{ marginBottom: '1rem' }}>📍 Current Position</div>
            <div style={{ fontSize: '1rem', opacity: 0.8, marginBottom: '1.5rem' }}>
              Lat: 59.285876, Lng: 18.395489
            </div>
            
            <div style={{ 
              backgroundColor: '#f97316', 
              color: 'white', 
              padding: '1rem 2rem', 
              borderRadius: '0.375rem',
              fontWeight: 'bold',
              cursor: 'pointer',
              marginBottom: '1rem'
            }}>
              Start Navigation to S1
            </div>
            
            <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>
              React application restored successfully
            </div>
          </div>
        </div>
      </Route>
      
      <Route path="/">
        <div style={{ 
          backgroundColor: '#059669', 
          height: '100vh', 
          color: 'white', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          fontSize: '2rem',
          fontFamily: 'Arial, sans-serif'
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1>🏠 Huntbase Home</h1>
            <p style={{ fontSize: '1rem', marginTop: '1rem' }}>
              <a href="/navigate-to-stand" style={{ color: '#fbbf24', textDecoration: 'underline' }}>
                → Go to Hunt Navigation
              </a>
            </p>
          </div>
        </div>
      </Route>
    </Switch>
  );
}

export default App;
