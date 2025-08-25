import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export default function NavigateToStandPage() {
  console.log('🔧 NavigateToStandPage rendering - checking for active hunts');
  
  // Check if user has active hunts
  const { data: activeHunts, isLoading } = useQuery({
    queryKey: ['/api/my-active-hunts'],
    retry: false
  });
  
  useEffect(() => {
    console.log('🔧 NavigateToStandPage mounted');
    
    // Redirect to mobile app if no active hunts
    if (!isLoading && activeHunts && !activeHunts.hasActiveHunts) {
      console.log('🔧 No active hunts - redirecting to mobile app');
      window.location.href = '/navigate-to-stand';
    }
  }, [activeHunts, isLoading]);
  
  // Show loading while checking hunts
  if (isLoading) {
    return (
      <div style={{ width: '100%', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <p style={{ color: '#666', fontSize: '18px' }}>Kontrollerar aktiva jakter...</p>
        </div>
      </div>
    );
  }
  
  // Redirect message when no active hunts
  if (!activeHunts?.hasActiveHunts) {
    return (
      <div style={{ width: '100%', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <p style={{ color: '#666', fontSize: '18px', marginBottom: '16px' }}>
            Navigation blir tillgänglig när du har en aktiv jakt
          </p>
          <a href="/navigate-to-stand" style={{ color: '#f97316', textDecoration: 'none' }}>
            Tillbaka till HuntAi
          </a>
        </div>
      </div>
    );
  }
  
  // Only render NavigateToStand if there are active hunts
  const NavigateToStand = require('@/components/mobile/NavigateToStand').default;
  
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