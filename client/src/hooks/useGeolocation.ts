import { useState, useEffect } from 'react';

interface GeolocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  error: string | null;
  loading: boolean;
}

export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    accuracy: null,
    error: null,
    loading: true,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState(prev => ({
        ...prev,
        error: 'Geolocation stöds inte av denna webbläsare',
        loading: false,
      }));
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setState({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          error: null,
          loading: false,
        });
      },
      (error) => {
        let errorMessage = 'Okänt fel vid positionering';
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Tillgång till position nekad';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Position ej tillgänglig';
            break;
          case error.TIMEOUT:
            errorMessage = 'Timeout vid positionering';
            break;
        }
        setState(prev => ({
          ...prev,
          error: errorMessage,
          loading: false,
        }));
      },
      {
        enableHighAccuracy: false, // Use network positioning only
        timeout: 5000, // Short 5-second timeout for fast response
        maximumAge: 900000, // Cache position for 15 minutes
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  return state;
}