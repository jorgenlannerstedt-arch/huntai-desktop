import React from 'react';
import HuntNavigationMapbox from '@/components/mobile/hunt-navigation-mapbox';

export default function HuntNavigationTest() {
  return (
    <div>
      <HuntNavigationMapbox 
        huntId={25}
        userId="test-user-123"
      />
    </div>
  );
}