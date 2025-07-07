import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Fix for default markers in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface LocationPickerProps {
  onLocationSelect: (lat: number, lng: number, address?: string) => void;
  initialPosition?: { lat: number; lng: number };
  className?: string;
}

interface LocationMarkerProps {
  position: { lat: number; lng: number } | null;
  onPositionChange: (lat: number, lng: number) => void;
}

function LocationMarker({ position, onPositionChange }: LocationMarkerProps) {
  const map = useMapEvents({
    click(e) {
      onPositionChange(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo([position.lat, position.lng], map.getZoom());
    }
  }, [position, map]);

  return position ? <Marker position={[position.lat, position.lng]} /> : null;
}

export default function LocationPicker({ onLocationSelect, initialPosition, className }: LocationPickerProps) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    initialPosition || null
  );
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [address, setAddress] = useState<string>('');

  // Default center on Sweden
  const defaultCenter: [number, number] = [62.0, 15.0];
  const defaultZoom = 5;

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setPosition({ lat: latitude, lng: longitude });
          setIsGettingLocation(false);
          alert(`Position hittad! Noggrannhet: ${Math.round(position.coords.accuracy)} meter`);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsGettingLocation(false);
          
          let errorMessage = "Kunde inte hämta din position.";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = "Du måste tillåta platsåtkomst i webbläsaren för att använda denna funktion.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Din position är inte tillgänglig just nu.";
              break;
            case error.TIMEOUT:
              errorMessage = "Det tog för lång tid att hämta din position. Försök igen.";
              break;
            default:
              errorMessage = "Ett fel uppstod när din position skulle hämtas.";
              break;
          }
          alert(errorMessage);
        },
        { 
          enableHighAccuracy: true, 
          timeout: 15000, // Increased to 15 seconds
          maximumAge: 60000 // Cache position for 1 minute
        }
      );
    } else {
      setIsGettingLocation(false);
      alert("Geolocation stöds inte av din webbläsare.");
    }
  };

  const handlePositionChange = async (lat: number, lng: number) => {
    setPosition({ lat, lng });
    
    // Try to get address using reverse geocoding (Nominatim - free OpenStreetMap service)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      const data = await response.json();
      if (data.display_name) {
        setAddress(data.display_name);
      }
    } catch (error) {
      console.error('Error getting address:', error);
      setAddress('');
    }
  };

  const handleConfirmLocation = () => {
    if (position) {
      onLocationSelect(position.lat, position.lng, address);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Välj Jaktplats</CardTitle>
        <p className="text-sm text-gray-600">
          Klicka på kartan för att välja position eller använd din nuvarande position
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={getCurrentLocation}
            disabled={isGettingLocation}
            className="flex-1"
          >
            {isGettingLocation ? (
              <>
                <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin mr-2" />
                Hämtar position...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Använd Min Position
              </>
            )}
          </Button>
          
          {position && (
            <Button
              type="button"
              onClick={handleConfirmLocation}
              className="flex-1 bg-forest hover:bg-hunter text-white"
            >
              Bekräfta Position
            </Button>
          )}
        </div>

        <div className="relative">
          <MapContainer
            center={position ? [position.lat, position.lng] : defaultCenter}
            zoom={position ? 13 : defaultZoom}
            style={{ height: '300px', width: '100%' }}
            className="rounded-lg border"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <LocationMarker position={position} onPositionChange={handlePositionChange} />
          </MapContainer>
        </div>

        {position && (
          <div className="text-sm space-y-1">
            <p className="font-medium text-charcoal">Vald Position:</p>
            <p className="text-gray-600">
              Latitud: {position.lat.toFixed(6)}, Longitud: {position.lng.toFixed(6)}
            </p>
            {address && (
              <p className="text-gray-600">
                <span className="font-medium">Adress:</span> {address}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}