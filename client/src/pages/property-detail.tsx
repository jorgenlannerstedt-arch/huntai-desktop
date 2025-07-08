import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Popup, Marker, Tooltip as LeafletTooltip, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "leaflet.heat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Users, Calendar, Clock, MapPin, Maximize2, Minimize2, Target, NavigationIcon, Map, Trash2, X, UserPlus, Mail, Edit, Plus, Phone, UserMinus, Shield, Crown, QrCode, Copy, BarChart3, Upload } from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import Navigation from "@/components/navigation";
import { Link } from "wouter";
import BackButton from "@/components/back-button";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";
import StableMap from "@/components/stable-map";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import QRCodeComponent from "@/components/qr-code";


interface PropertyDetailData {
  id: number;
  name: string;
  description?: string;
  boundaryCoordinates: number[][];
  centerLatitude: number;
  centerLongitude: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  memberCount: number;
}

interface Hunt {
  id: number;
  species: string;
  huntDate: string;
  huntTime: string;
  latitude: number;
  longitude: number;
  hitLocation?: number;
  shootingDistance?: number;
  notes?: string;
}

// Component to handle map resize when fullscreen changes
function MapResizer({ isFullscreen }: { isFullscreen: boolean }) {
  const map = useMap();
  
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [isFullscreen, map]);
  
  return null;
}

// Heatmap component using leaflet.heat
function HeatmapLayer({ hunts, selectedSpecies }: { hunts: Hunt[], selectedSpecies: string }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);
  const [mapZoom, setMapZoom] = useState(map.getZoom());

  const updateHeatLayer = (filteredHunts: Hunt[], currentZoom: number) => {
    // Remove existing heat layer
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    if (filteredHunts.length === 0) return;

    // Convert hunts to heatmap data points [lat, lng, intensity]
    const heatPoints: [number, number, number][] = filteredHunts.map((hunt: Hunt) => [
      hunt.latitude,
      hunt.longitude,
      1.5 // moderate intensity for subtle appearance
    ]);

    // Zoom-responsive settings for better appearance at all zoom levels
    const radiusScale = Math.max(0.3, Math.min(1.5, currentZoom / 12));
    
    heatLayerRef.current = (L as any).heatLayer(heatPoints, {
      radius: Math.round(25 * radiusScale), // smaller, zoom-responsive radius
      blur: Math.round(35 * radiusScale), // more blur for smoother transitions
      maxZoom: 18,
      max: 3, // higher max for better color distribution
      minOpacity: 0.2, // very subtle minimum
      gradient: {
        0.0: 'transparent',
        0.2: 'rgba(0, 100, 255, 0.4)', // stronger blue
        0.4: 'rgba(0, 200, 255, 0.5)', // stronger cyan
        0.6: 'rgba(100, 255, 100, 0.6)', // stronger green
        0.8: 'rgba(255, 200, 0, 0.7)', // stronger yellow
        1.0: 'rgba(255, 100, 0, 0.8)' // stronger orange
      }
    }).addTo(map);
  };

  useEffect(() => {
    if (!hunts || hunts.length === 0) return;

    // Filter hunts based on selected species and harvested status
    const filteredHunts = hunts.filter((hunt: Hunt) => {
      const isHarvested = hunt.hitLocation === undefined || hunt.hitLocation === null || hunt.hitLocation > 0;
      const speciesMatch = !selectedSpecies || selectedSpecies === 'all' || hunt.species === selectedSpecies;
      return isHarvested && speciesMatch;
    });

    updateHeatLayer(filteredHunts, mapZoom);

    // Cleanup function
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map, hunts, selectedSpecies, mapZoom]);

  // Listen for zoom changes
  useEffect(() => {
    const handleZoom = () => {
      setMapZoom(map.getZoom());
    };

    map.on('zoomend', handleZoom);
    
    return () => {
      map.off('zoomend', handleZoom);
    };
  }, [map]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map]);

  return null;
}

function DrawingHandler({ 
  drawingMode, 
  drawingCoordinates, 
  setDrawingCoordinates, 
  onDrawingComplete 
}: { 
  drawingMode: 'area' | 'stand' | null;
  drawingCoordinates: number[][];
  setDrawingCoordinates: (coords: number[][]) => void;
  onDrawingComplete: (type: 'area' | 'stand', data: any) => void;
}) {
  const map = useMapEvents({
    click: (e) => {
      if (!drawingMode) return;
      
      const { lat, lng } = e.latlng;
      
      if (drawingMode === 'stand') {
        // For hunting stands, just place a marker
        onDrawingComplete('stand', { lat, lng });
      } else if (drawingMode === 'area') {
        // For areas, add to drawing coordinates
        const newCoords = [...drawingCoordinates, [lat, lng]];
        setDrawingCoordinates(newCoords);
      }
    },
    dblclick: (e) => {
      if (drawingMode === 'area' && drawingCoordinates.length >= 3) {
        // Complete the area on double-click
        const centerLat = drawingCoordinates.reduce((sum, coord) => sum + coord[0], 0) / drawingCoordinates.length;
        const centerLng = drawingCoordinates.reduce((sum, coord) => sum + coord[1], 0) / drawingCoordinates.length;
        
        onDrawingComplete('area', {
          coordinates: drawingCoordinates,
          center: { lat: centerLat, lng: centerLng }
        });
        
        setDrawingCoordinates([]);
      }
    }
  });
  
  return null;
}

export default function PropertyDetailPage() {
  const [, params] = useRoute("/property/:id");
  const [, setLocation] = useLocation();

  // Function to capitalize species names
  const capitalizeSpecies = (species: string): string => {
    return species.charAt(0).toUpperCase() + species.slice(1);
  };
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHunters, setShowHunters] = useState(true);
  const [showWildlife, setShowWildlife] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showHuntingStands, setShowHuntingStands] = useState(false);
  const [showWeHuntBoundaries, setShowWeHuntBoundaries] = useState(true);
  const [showWeHuntStands, setShowWeHuntStands] = useState(false);
  const [showHunts, setShowHunts] = useState(true);

  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const [huntingStandSearch, setHuntingStandSearch] = useState<string>("");
  const [showStandNames, setShowStandNames] = useState<boolean>(false);
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [mapZoom, setMapZoom] = useState(12); // Start with medium zoom, will be updated by useEffect
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteList, setInviteList] = useState<Array<{name: string, email: string, phone: string, role: string}>>([
    {name: "", email: "", phone: "", role: "contributor"}
  ]);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [statisticsSpeciesFilter, setStatisticsSpeciesFilter] = useState<string>('all');
  const [drawingMode, setDrawingMode] = useState<'area' | 'stand' | null>(null);
  const [drawingCoordinates, setDrawingCoordinates] = useState<number[][]>([]);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Handle drawing completion
  const handleDrawingComplete = (type: 'area' | 'stand', data: any) => {
    if (type === 'area') {
      // Handle area creation
      const { coordinates, center } = data;
      fetch(`/api/properties/${property?.id}/areas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Nytt området ${areas.length + 1}`,
          boundaryCoordinates: coordinates,
          centerLatitude: center.lat,
          centerLongitude: center.lng
        })
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', property?.id, 'areas'] });
        toast({
          title: "Såt skapat",
          description: "Nytt såt-område har skapats.",
        });
        setDrawingMode(null);
      });
    } else if (type === 'stand') {
      // Handle hunting stand creation
      const { lat, lng } = data;
      fetch(`/api/properties/${property?.id}/hunting-stands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Pass ${huntingStands.length + 1}`,
          latitude: lat,
          longitude: lng
        })
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', property?.id, 'stands'] });
        toast({
          title: "Pass skapat",
          description: "Nytt pass har skapats.",
        });
        setDrawingMode(null);
      });
    }
  };

  // Calculate center coordinates using optimal map view
  const getMapCenter = (): [number, number] => {
    if (property && (huntingStands || areas || hunts)) {
      return getOptimalMapView().center;
    }
    
    if (property?.centerLatitude && property?.centerLongitude) {
      return [property.centerLatitude, property.centerLongitude];
    }
    
    if (property?.boundaryCoordinates && Array.isArray(property.boundaryCoordinates) && property.boundaryCoordinates.length > 0) {
      const lats = property.boundaryCoordinates.map(coord => coord[0]);
      const lngs = property.boundaryCoordinates.map(coord => coord[1]);
      
      const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
      const centerLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;
      
      return [centerLat, centerLng];
    }
    
    // Fallback to Stockholm
    return [59.3293, 18.0686];
  };

  const { data: property, isLoading, error } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    queryFn: () => fetch(`/api/properties/${params?.id}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: hunts } = useQuery<Hunt[]>({
    queryKey: ['/api/properties', params?.id, 'hunts'],
    queryFn: async () => {
      const res = await fetch(`/api/properties/${params?.id}/hunts`);
      if (!res.ok) {
        if (res.status === 404 || res.status === 403) {
          return []; // Return empty array if property not found or no access
        }
        throw new Error('Failed to fetch hunts');
      }
      return res.json();
    },
    enabled: !!params?.id,
  });

  // Get unique species from hunts data
  const uniqueSpecies = hunts && Array.isArray(hunts) ? [...new Set(hunts.map(hunt => hunt.species))].filter(Boolean) : [];

  const { data: areas = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'areas'],
    queryFn: () => fetch(`/api/properties/${params?.id}/areas`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch areas');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: huntingStands = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunting stands');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  // Remove the separate WeHunt data query since we're now getting categorized data from areas

  const { data: propertyBackground } = useQuery({
    queryKey: ['/api/property-background'],
    queryFn: () => fetch('/api/property-background').then(res => res.json()),
  });

  // Get general background
  const { data: generalBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/admin/general-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  // Get current user for permission checks
  const { data: user } = useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: async () => {
      const res = await fetch('/api/auth/user');
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'members'],
    queryFn: () => fetch(`/api/properties/${params?.id}/members`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch members');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: passStatistics = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'pass-statistics', statisticsSpeciesFilter],
    queryFn: () => fetch(`/api/properties/${params?.id}/pass-statistics?species=${statisticsSpeciesFilter}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch pass statistics');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  // Calculate optimal map view to show all content
  const getOptimalMapView = () => {
    const allPoints: [number, number][] = [];
    
    // Add property boundary points
    if (property?.boundaryCoordinates && property.boundaryCoordinates.length > 0) {
      property.boundaryCoordinates.forEach(coord => {
        allPoints.push([coord[0], coord[1]]);
      });
    }
    
    // Add hunting stands
    if (huntingStands && huntingStands.length > 0) {
      huntingStands.forEach((stand: any) => {
        allPoints.push([stand.latitude, stand.longitude]);
      });
    }
    
    // Add existing areas
    if (areas && areas.length > 0) {
      areas.forEach((area: any) => {
        if (area.boundaryCoordinates && area.boundaryCoordinates.length > 0) {
          area.boundaryCoordinates.forEach((coord: number[]) => {
            allPoints.push([coord[0], coord[1]]);
          });
        }
      });
    }
    
    // Add hunt locations
    if (hunts && hunts.length > 0) {
      hunts.forEach((hunt: any) => {
        if (hunt.latitude && hunt.longitude) {
          allPoints.push([hunt.latitude, hunt.longitude]);
        }
      });
    }
    
    // If no points, use property center or fallback
    if (allPoints.length === 0) {
      if (property?.centerLatitude && property?.centerLongitude) {
        return {
          center: [property.centerLatitude, property.centerLongitude] as [number, number],
          zoom: 15
        };
      }
      return {
        center: [59.3293, 18.0686] as [number, number], // Stockholm fallback
        zoom: 15
      };
    }
    
    // Calculate bounds
    const lats = allPoints.map(p => p[0]);
    const lngs = allPoints.map(p => p[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    // Calculate center
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    
    // Calculate zoom based on area size - much wider view for better overview
    const latDiff = maxLat - minLat;
    const lngDiff = maxLng - minLng;
    const maxDiff = Math.max(latDiff, lngDiff);
    
    let zoom = 12; // Higher base zoom for detail view
    if (maxDiff > 0.05) zoom = 10;      // Very large area  
    else if (maxDiff > 0.03) zoom = 11; // Large area
    else if (maxDiff > 0.02) zoom = 12; // Medium area
    else if (maxDiff > 0.01) zoom = 13; // Small area
    else zoom = 14;                     // Very small area
    
    return {
      center: [centerLat, centerLng] as [number, number],
      zoom
    };
  };

  // Update zoom when property data changes to use optimal view
  useEffect(() => {
    if (property) {
      const optimalView = getOptimalMapView();
      setMapZoom(optimalView.zoom);
    }
  }, [property, huntingStands, areas, hunts]);



  const deletePropertyMutation = useMutation({
    mutationFn: async (propertyId: number) => {
      return fetch(`/api/properties/${propertyId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte radera jaktmarken');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: "Jaktmark raderad",
        description: "Jaktmarken har raderats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setLocation('/properties');
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte radera jaktmarken.",
        variant: "destructive",
      });
    },
  });

  const renamePropertyMutation = useMutation({
    mutationFn: async (data: { propertyId: number; name: string }) => {
      return fetch(`/api/properties/${data.propertyId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: data.name }),
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte byta namn på jaktmarken');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: "Namn ändrat",
        description: "Jaktmarkens namn har ändrats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
      setShowRenameDialog(false);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte byta namn på jaktmarken.",
        variant: "destructive",
      });
    },
  });

  const inviteHunterMutation = useMutation({
    mutationFn: async (inviteData: { email?: string; phone?: string; role?: string }) => {
      const response = await fetch(`/api/properties/${params?.id}/invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(inviteData),
      });
      if (!response.ok) {
        throw new Error('Failed to send invitation');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Inbjudan skickad",
        description: "Inbjudan har skickats till jägaren.",
      });
      setShowInviteDialog(false);
      setInviteList([{name: "", email: "", phone: "", role: "contributor"}]);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', parseInt(params!.id), 'members'] });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte skicka inbjudan. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async ({ propertyId, userId }: { propertyId: number; userId: string }) => {
      const response = await fetch(`/api/properties/${propertyId}/members/${userId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to remove member');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Medlem borttagen",
        description: "Medlemmen har tagits bort från jaktmarken.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'members'] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte ta bort medlem. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteProperty = () => {
    if (!property || !params?.id) return;
    
    // This function is now only called after double confirmation from the button
    // No additional confirmation needed here since it's already been confirmed
    deletePropertyMutation.mutate(parseInt(params.id));
  };

  const handleInviteMultipleHunters = () => {
    for (const invite of inviteList) {
      if (invite.name.trim() && (invite.email.trim() || invite.phone.trim())) {
        const inviteData: { email?: string; phone?: string; role?: string } = {};
        if (invite.email.trim()) {
          inviteData.email = invite.email.trim();
        }
        if (invite.phone.trim()) {
          inviteData.phone = invite.phone.trim();
        }
        inviteData.role = invite.role;
        inviteHunterMutation.mutate(inviteData);
      }
    }
  };

  const handleRemoveMember = (userId: string, memberName: string) => {
    if (!property || !params?.id) return;
    
    if (window.confirm(`Är du säker på att du vill ta bort ${memberName} från jaktmarken "${property.name}"?`)) {
      removeMemberMutation.mutate({ propertyId: parseInt(params.id), userId });
    }
  };

  const updateMemberRoleMutation = useMutation({
    mutationFn: async ({ propertyId, userId, role, permissions }: { propertyId: number, userId: string, role: string, permissions: string[] }) => {
      const response = await fetch(`/api/properties/${propertyId}/members/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, permissions }),
      });
      if (!response.ok) throw new Error('Failed to update member role');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/properties', parseInt(params!.id), 'members'] });
      toast({
        title: "Medlemsroll uppdaterad",
        description: "Medlemmens roll har uppdaterats framgångsrikt.",
      });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte uppdatera medlemsroll. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const createAreaMutation = useMutation({
    mutationFn: async (areaData: { name: string; description: string; boundaryCoordinates: number[][]; centerLatitude: number; centerLongitude: number }) => {
      return fetch(`/api/properties/${params?.id}/areas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(areaData),
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte skapa jaktområde');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: "Jaktområde skapat",
        description: "Det nya jaktområdet har skapats framgångsrikt.",
      });
      setShowAreaDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: Error) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte skapa jaktområde.",
        variant: "destructive",
      });
    },
  });

  const importGPXMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('gpxFile', file);
      
      return fetch(`/api/properties/${params?.id}/import-gpx`, {
        method: 'POST',
        body: formData,
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte importera GPX-fil');
        return res.json();
      });
    },
    onSuccess: (data) => {
      const weHuntData = data.weHuntData;
      const summaryParts = [];
      
      if (data.areas?.length > 0) {
        summaryParts.push(`${data.areas.length} jaktområden`);
      }
      if (weHuntData?.stands?.length > 0) {
        summaryParts.push(`${weHuntData.stands.length} såtar`);
      }
      if (weHuntData?.passes?.length > 0) {
        summaryParts.push(`${weHuntData.passes.length} pass`);
      }
      
      toast({
        title: "WeHunt GPX importerad",
        description: `Importerade: ${summaryParts.join(', ')} från WeHunt.`,
      });
      setShowGPXImportDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: Error) => {
      toast({
        title: "GPX-import misslyckades",
        description: error?.message || "Kunde inte importera GPX-fil från WeHunt.",
        variant: "destructive",
      });
    },
  });



  // Guest hunter invitation queries and mutations
  const { data: guestInvitations } = useQuery({
    queryKey: ['/api/properties', params?.id, 'guest-invitations'],
    queryFn: async () => {
      const res = await fetch(`/api/properties/${params?.id}/guest-invitations`);
      if (!res.ok) throw new Error('Failed to fetch guest invitations');
      return res.json();
    },
    enabled: !!params?.id,
  });

  const createGuestInvitationMutation = useMutation({
    mutationFn: async (invitationData: { guestName: string; guestPhone?: string; guestEmail?: string; huntStartDate: string; huntEndDate: string; assignedStands?: Array<{standName: string, description: string}> }) => {
      return fetch(`/api/properties/${params?.id}/guest-invitations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invitationData),
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte skapa gästjägarinbjudan');
        return res.json();
      });
    },
    onSuccess: (data) => {
      const hasEmail = guestEmail && guestEmail.trim();
      toast({
        title: "Gästjägarinbjudan skapad",
        description: hasEmail 
          ? "QR-kod genererad och e-post skickas till gästjägaren."
          : "QR-kod genererad. Dela QR-koden manuellt med gästjägaren.",
      });
      setGuestName("");
      setGuestPhone("");
      setGuestEmail("");
      setHuntStartDate("");
      setHuntEndDate("");
      setAssignedStands([{standName: "", description: "Såt 1"}]);
      setAssignedStands([{standName: "", description: "Såt 1"}]);
      setShowGuestInviteDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'guest-invitations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte skapa gästjägarinbjudan.",
        variant: "destructive",
      });
    },
  });

  const deleteGuestInvitationMutation = useMutation({
    mutationFn: async (invitationId: number) => {
      return fetch(`/api/properties/${params?.id}/guest-invitations/${invitationId}`, {
        method: 'DELETE',
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte ta bort gästjägarinbjudan');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: "Gästjägarinbjudan borttagen",
        description: "Inbjudan har tagits bort framgångsrikt.",
      });
      // Force a fresh fetch from the server
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'guest-invitations'] });
      queryClient.refetchQueries({ queryKey: ['/api/properties', params?.id, 'guest-invitations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte ta bort gästjägarinbjudan.",
        variant: "destructive",
      });
    },
  });

  const inviteUsersMutation = useMutation({
    mutationFn: async (emails: string[]) => {
      const response = await fetch(`/api/properties/${params?.id}/invite-users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ emails }),
      });
      if (!response.ok) {
        throw new Error('Failed to invite users');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'members'] });
      setInviteEmails('');
      setShowInviteDialog(false);
    },
  });

  const handleInviteUsers = () => {
    if (!inviteEmails.trim()) return;
    
    const emailList = inviteEmails
      .split(',')
      .map(email => email.trim())
      .filter(email => email.length > 0);
    
    if (emailList.length === 0) return;
    
    inviteUsersMutation.mutate(emailList);
  };

  const handleCreateGuestInvitation = () => {
    if (!guestName.trim() || !huntStartDate || !huntEndDate) return;
    
    const validStands = assignedStands.filter(stand => stand.standName.trim());
    
    createGuestInvitationMutation.mutate({
      guestName: guestName.trim(),
      guestPhone: guestPhone.trim() || undefined,
      guestEmail: guestEmail.trim() || undefined,
      huntStartDate,
      huntEndDate,
      assignedStands: validStands.length > 0 ? validStands : undefined,
    });
  };

  const addStandAssignment = () => {
    const nextNumber = assignedStands.length + 1;
    setAssignedStands([...assignedStands, {standName: "", description: `Såt ${nextNumber}`}]);
  };

  const removeStandAssignment = (index: number) => {
    setAssignedStands(assignedStands.filter((_, i) => i !== index));
  };

  const updateStandAssignment = (index: number, field: 'standName' | 'description', value: string) => {
    const updated = [...assignedStands];
    updated[index][field] = value;
    setAssignedStands(updated);
  };

  const handleDeleteGuestInvitation = (invitationId: number, guestName: string) => {
    if (window.confirm(`Är du säker på att du vill ta bort inbjudan för ${guestName}?`)) {
      deleteGuestInvitationMutation.mutate(invitationId);
    }
  };

  const handleCreateArea = () => {
    if (!areaName.trim() || areaBoundary.length < 3) return;
    
    // Calculate center from boundary coordinates
    const lats = areaBoundary.map(coord => coord[0]);
    const lngs = areaBoundary.map(coord => coord[1]);
    const centerLat = (Math.max(...lats) + Math.min(...lats)) / 2;
    const centerLng = (Math.max(...lngs) + Math.min(...lngs)) / 2;
    
    createAreaMutation.mutate({
      name: areaName.trim(),
      description: areaDescription.trim(),
      boundaryCoordinates: areaBoundary,
      centerLatitude: centerLat,
      centerLongitude: centerLng,
    });
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar jaktmarksinformation...</p>
          </div>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-600 mb-2">Jaktmark hittades inte</h2>
            <p className="text-gray-500 mb-6">Den begärda jaktmarken kunde inte hittas.</p>
            <Link href="/properties">
              <Button>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Tillbaka till jaktmarker
              </Button>
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: generalBackground?.imageUrl ? `url(${generalBackground.imageUrl})` : 'none',
          backgroundColor: '#f0eddf',
          backgroundSize: '100vw auto',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* Overlay for better readability */}
        <div className="absolute inset-0 bg-sage/90"></div>
        <div className="relative z-10">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 lg:py-6">
        <div className="mb-4 lg:mb-6">
          <BackButton text="Tillbaka" onClick={() => setLocation("/properties")} />
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Jaktmark – {property?.name || 'Laddar...'}
              </h1>
              {(property?.name?.includes("Importerad") || property?.name?.includes("Import")) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNewPropertyName(property.name);
                    setShowRenameDialog(true);
                  }}
                  className="p-1 h-auto text-gray-600 hover:text-gray-900"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400 mt-2">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{property?.memberCount || 0} medlemmar</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>Skapad {new Date(property?.createdAt || Date.now()).toLocaleDateString('sv-SE')}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Ändrad {new Date(property?.updatedAt || Date.now()).toLocaleDateString('sv-SE')}</span>
              </div>
            </div>
          </div>
        </div>



        {/* Map and Controls Section - Clean White Box Design */}
        <div className={`${isFullscreen ? 'h-screen fixed inset-0 bg-white dark:bg-gray-900 z-50 p-3 sm:p-6' : ''}`}>
          <Card className="bg-white shadow-lg border-0">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Left Column - Map (4/5 width) */}
                <div className="space-y-3 lg:col-span-4">
                  <div className="h-[500px] border rounded-lg overflow-hidden bg-white relative">
                <div className="absolute inset-0">
                  {property ? (
                    <div className="w-full h-full flex flex-col">
                      {/* Edit and Fullscreen buttons */}
                      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-2 sm:p-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setLocation(`/properties/${params?.id}/edit`)}
                            className="w-full sm:w-auto"
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            <span className="hidden sm:inline">Redigera kartan</span>
                            <span className="sm:hidden">Redigera</span>
                          </Button>
                          
                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            {/* Map Type Toggle */}
                            <div className="flex gap-1 bg-gray-100 rounded-md p-1">
                              <Button
                                variant={mapType === 'street' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setMapType('street')}
                                className="text-xs px-2 py-1 h-auto"
                              >
                                Karta
                              </Button>
                              <Button
                                variant={mapType === 'satellite' ? 'default' : 'ghost'}
                                size="sm"
                                onClick={() => setMapType('satellite')}
                                className="text-xs px-2 py-1 h-auto"
                              >
                                Satellit
                              </Button>
                            </div>
                            
                            {/* Separator */}
                            <div className="hidden sm:block w-px h-6 bg-gray-300"></div>
                            
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setIsFullscreen(!isFullscreen)}
                              className="p-2"
                            >
                              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="flex-1">
                        <MapContainer
                          center={getMapCenter()}
                          zoom={mapZoom}
                          className="w-full h-full"
                          style={{ height: '100%' }}
                        >
                          {showHeatmap ? (
                            // CartoDB grayscale map for heatmap mode
                            <TileLayer
                              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                              subdomains="abcd"
                              maxZoom={20}
                            />
                          ) : mapType === 'street' ? (
                            <TileLayer
                              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                          ) : (
                            <TileLayer
                              attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                            />
                          )}
                          <MapResizer isFullscreen={isFullscreen} />
                          
                          {/* Drawing Handler */}
                          <DrawingHandler 
                            drawingMode={drawingMode}
                            drawingCoordinates={drawingCoordinates}
                            setDrawingCoordinates={setDrawingCoordinates}
                            onDrawingComplete={handleDrawingComplete}
                          />
                          
                          {/* Drawing preview */}
                          {drawingMode === 'area' && drawingCoordinates.length > 0 && (
                            <Polygon
                              positions={drawingCoordinates}
                              color="red"
                              fillColor="red"
                              fillOpacity={0.2}
                              weight={2}
                              dashArray="5, 5"
                            />
                          )}
                          
                          {/* Property boundary (Område) */}
                          {showWeHuntBoundaries && property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                            <Polygon
                              positions={property.boundaryCoordinates}
                              color="orange"
                              fillColor="orange"
                              fillOpacity={0.1}
                              weight={2}
                            />
                          )}
                          
                          {/* Hunting areas (Såt) */}
                          {showWeHuntStands && property.areas && property.areas.map((area: any) => (
                            <Polygon
                              key={area.id}
                              positions={area.coordinates}
                              color="green"
                              fillColor="green"
                              fillOpacity={0.2}
                              weight={2}
                            />
                          ))}
                          
                          {/* Hunting stands (Pass) */}
                          {showHuntingStands && property.stands && property.stands.map((stand: any) => (
                            <Marker
                              key={stand.id}
                              position={[stand.latitude, stand.longitude]}
                              icon={huntingStandIcon}
                            >
                              <Popup>
                                <span className="font-medium">{stand.name}</span>
                                {stand.description && <div className="text-sm text-gray-600">{stand.description}</div>}
                              </Popup>
                            </Marker>
                          ))}
                          
                          {/* Heatmap layer */}
                          {showHeatmap && hunts && Array.isArray(hunts) && hunts.length > 0 && (
                            <HeatmapLayer hunts={hunts} selectedSpecies={selectedSpecies} />
                          )}
                          
                          {/* Hunt markers */}
                          {!showHeatmap && showHunts && hunts && Array.isArray(hunts) && hunts
                            .filter((hunt: Hunt) => {
                              if (selectedSpecies === 'all') return true;
                              return hunt.species === selectedSpecies;
                            })
                            .map((hunt: Hunt) => (
                              <Marker
                                key={hunt.id}
                                position={[hunt.latitude, hunt.longitude]}
                                icon={huntIcon}
                              >
                                <Popup>
                                  <div className="text-sm">
                                    <div className="font-medium">{hunt.species}</div>
                                    <div>{hunt.huntDate}</div>
                                  </div>
                                </Popup>
                              </Marker>
                            ))}
                          
                        </MapContainer>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-gray-500">Laddar karta...</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Right Column - Controls (1/5 width) */}
            <div className="space-y-4 lg:col-span-1">
              {/* Pass Statistics Bar Graph */}
              {passStatistics && passStatistics.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm">Pass statistik</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={passStatistics}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="pass" 
                          tick={{ fontSize: 12 }}
                          interval={0}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis tick={{ fontSize: 12 }} />
                        <RechartsTooltip 
                          formatter={(value) => [value, 'Antal vilt']}
                          labelFormatter={(label) => `Pass: ${label}`}
                        />
                        <Bar dataKey="count" fill="#22c55e" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              
              {/* Spacer */}
              <div className="border-t border-gray-200 pt-4"></div>
              {/* Filter Controls */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Artfilter</h4>
                <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Välj art" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alla arter</SelectItem>
                    {uniqueSpecies.map((species) => (
                      <SelectItem key={species} value={species}>
                        {capitalizeSpecies(species)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Map Display Controls */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Visa på karta</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Område</span>
                    <Switch
                      checked={showWeHuntBoundaries}
                      onCheckedChange={setShowWeHuntBoundaries}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Såt</span>
                    <Switch
                      checked={showWeHuntStands}
                      onCheckedChange={setShowWeHuntStands}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Pass</span>
                    <Switch
                      checked={showHuntingStands}
                      onCheckedChange={setShowHuntingStands}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Vilt</span>
                    <Switch
                      checked={showHunts}
                      onCheckedChange={setShowHunts}
                    />
                  </div>
                </div>
              </div>

              {/* Drawing Controls */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Lägg till</h4>
                <div className="space-y-2">
                  <Button
                    variant={drawingMode === 'area' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDrawingMode(drawingMode === 'area' ? null : 'area')}
                    className="w-full text-xs justify-start"
                  >
                    <MapPin className="h-3 w-3 mr-1" />
                    {drawingMode === 'area' ? 'Avsluta Såt' : 'Lägg till Såt'}
                  </Button>
                  <Button
                    variant={drawingMode === 'stand' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDrawingMode(drawingMode === 'stand' ? null : 'stand')}
                    className="w-full text-xs justify-start"
                  >
                    <Target className="h-3 w-3 mr-1" />
                    {drawingMode === 'stand' ? 'Avsluta Pass' : 'Lägg till Pass'}
                  </Button>
                </div>
                {drawingMode && (
                  <div className="text-xs text-gray-600 p-2 bg-gray-50 rounded">
                    {drawingMode === 'area' ? 'Klicka på kartan för att rita Såt-område, dubbelklicka för att slutföra' : 'Klicka på kartan för att placera Pass'}
                  </div>
                )}
              </div>
              
              {/* Heatmap Toggle */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Heatmap</h4>
                <Button 
                  variant={showHeatmap ? "default" : "outline"}
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className="w-full"
                >
                  {showHeatmap ? "Dölj heatmap" : "Visa heatmap"}
                </Button>
              </div>
              
              {/* Statistics */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Statistik</h4>
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span>Totalt antal jakter:</span>
                    <span className="font-medium">
                      {hunts && Array.isArray(hunts) ? hunts.length : 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Filtrerade jakter:</span>
                    <span className="font-medium">
                      {hunts && Array.isArray(hunts) ? hunts.filter((hunt: Hunt) => {
                        if (selectedSpecies === 'all') return true;
                        return hunt.species === selectedSpecies;
                      }).length : 0}
                    </span>
                  </div>
                </div>
              </div>

              {/* Member Management */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm">Jaktlag</h4>
                <div className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <span>Markägare:</span>
                    <span className="font-medium">1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medlemmar:</span>
                    <span className="font-medium">
                      {members ? members.length - 1 : 0}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Button
                    onClick={() => setShowMembersDialog(true)}
                    variant="outline"
                    className="w-full text-sm"
                    size="sm"
                  >
                    <Users className="h-3 w-3 mr-1" />
                    Hantera medlemmar
                  </Button>
                </div>
              </div>
            </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Action Buttons */}
        <div className="mt-6">
          <Card className="bg-white shadow-lg border-0">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                {/* Only show invite button for property owners */}
                {user?.id === property?.ownerId && (
                  <Button
                    onClick={() => setShowInviteDialog(true)}
                    className="flex-1 sm:flex-none"
                    size="lg"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Bjud in jaktlag
                  </Button>
                )}
                
                {/* Only show delete button for property owners */}
                {property?.ownerId === user?.id && (
                  <Button
                    onClick={() => {
                      if (window.confirm(`Är du säker på att du vill radera jaktmarken "${property.name}"? Detta kan inte ångras.`)) {
                        if (window.confirm('Detta kommer att radera all jaktdata permanent. Fortsätt?')) {
                          deletePropertyMutation.mutate(property.id);
                        }
                      }
                    }}
                    variant="destructive"
                    className="flex-1 sm:flex-none"
                    size="lg"
                    disabled={deletePropertyMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {deletePropertyMutation.isPending ? 'Raderar...' : 'Radera jaktmark'}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Dialogs */}
        <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Bjud in jaktlag till {property.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="inviteEmails">E-postadresser (separera med kommatecken)</Label>
                <Textarea
                  id="inviteEmails"
                  placeholder="exempel@email.com, annat@email.com"
                  value={inviteEmails}
                  onChange={(e) => setInviteEmails(e.target.value)}
                  rows={3}
                />
              </div>
              <Button
                onClick={handleInviteUsers}
                disabled={inviteUsersMutation.isPending}
                className="w-full"
              >
                {inviteUsersMutation.isPending ? 'Skickar...' : 'Skicka inbjudningar'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Jaktlag för {property.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Owner Section */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Crown className="h-4 w-4 text-yellow-600" />
                  Markägare
                </h4>
                <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-200 rounded-full flex items-center justify-center">
                      <Crown className="h-4 w-4 text-yellow-600" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">Du (Markägare)</div>
                      <div className="text-xs text-gray-500">Fullständig behörighet</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Members Section */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Medlemmar ({members ? members.length - 1 : 0})
                </h4>
                <div className="space-y-2">
                  {members && members.filter(member => member.userId !== property.ownerId).map((member) => (
                    <div key={member.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-700">
                            {member.username?.charAt(0).toUpperCase() || 'M'}
                          </span>
                        </div>
                        <div>
                          <div className="font-medium text-sm">{member.username}</div>
                          <div className="text-xs text-gray-500">{member.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          Medlem
                        </Badge>
                        {/* Only show remove button for property owners */}
                        {user?.id === property?.ownerId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (window.confirm(`Ta bort ${member.username} från jaktlaget?`)) {
                                removeMemberMutation.mutate(member.id);
                              }
                            }}
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                            disabled={removeMemberMutation.isPending}
                          >
                            <UserMinus className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!members || members.length <= 1) && (
                    <div className="text-center py-4 text-gray-500 text-sm">
                      Inga medlemmar än. Bjud in jägare nedan.
                    </div>
                  )}
                </div>
              </div>

              {/* Only show invite button for property owners */}
              {user?.id === property?.ownerId ? (
                <Button
                  onClick={() => setShowInviteDialog(true)}
                  className="w-full"
                  variant="outline"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Bjud in fler jägare
                </Button>
              ) : (
                <div className="text-center py-4 text-sm text-gray-500">
                  Endast markägaren kan bjuda in nya medlemmar
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
        </div>
        
        {/* Farlig zon - Danger Zone Section */}
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4">
          <div className="mt-8 pt-6 border-t border-red-200">
            <Card className="bg-white shadow-lg border-red-200">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-red-600">
                  <Trash2 className="h-5 w-5 inline mr-2" />
                  Farlig zon
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    <p className="font-medium">Radera jaktmark</p>
                    <p className="text-gray-500">Detta kommer att permanent ta bort jaktmarken och all relaterad data.</p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      if (window.confirm('Är du säker på att du vill radera denna jaktmark? Detta kan inte ångras.')) {
                        if (window.confirm('Sista varningen: Detta kommer att permanent ta bort all data för denna jaktmark. Fortsätt?')) {
                          // Delete property logic here
                          deletePropertyMutation.mutate(parseInt(params?.id || '0'));
                        }
                      }
                    }}
                    disabled={deletePropertyMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    {deletePropertyMutation.isPending ? 'Raderar...' : 'Radera jaktmark'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        
        </div>
      </div>
    </>
  );
}
