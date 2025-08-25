import NavigateToStand from '@/components/mobile/NavigateToStand';
import { useEffect } from 'react';

export default function NavigateToStandPage() {
  console.log('🔧 NavigateToStandPage rendering');
  
  useEffect(() => {
    console.log('🔧 NavigateToStandPage mounted');
  }, []);
  
  try {
    return (
      <div style={{ width: '100%', height: '100vh' }}>
        <NavigateToStand />
      </div>
    );
  } catch (error) {
    console.error('🔧 Error rendering NavigateToStand:', error);
    return (
      <div style={{ padding: '20px', color: 'white', background: 'red' }}>
        Error loading mobile interface: {String(error)}
      </div>
    );
  }
}