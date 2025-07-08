import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Popup, Marker, Tooltip as LeafletTooltip, useMap } from "react-leaflet";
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
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import Navigation from "@/components/navigation";
import { Link } from "wouter";
import BackButton from "@/components/back-button";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";
import StableMap from "@/components/stable-map";
import { Textarea } from "@/components/ui/textarea";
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

export default function PropertyDetailPage() {
  const [, params] = useRoute("/property/:id");
  const [, setLocation] = useLocation();

  // Function to get species display name with proper capitalization
  const getSpeciesDisplayName = (species: string): string => {
    return species.charAt(0).toUpperCase() + species.slice(1);
  };
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHunters, setShowHunters] = useState(true);
  const [showWildlife, setShowWildlife] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showHuntingStands, setShowHuntingStands] = useState(false);
  const [showWeHuntBoundaries, setShowWeHuntBoundaries] = useState(true);
  const [showWeHuntStands, setShowWeHuntStands] = useState(false);

  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const [huntingStandSearch, setHuntingStandSearch] = useState<string>("");
  const [showStandNames, setShowStandNames] = useState<boolean>(false);
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [editingStand, setEditingStand] = useState<any>(null);
  const [standEditName, setStandEditName] = useState<string>("");
  const [mapZoom, setMapZoom] = useState(12); // Start with medium zoom, will be updated by useEffect
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [inviteList, setInviteList] = useState<Array<{name: string, email: string, phone: string, role: string}>>([
    {name: "", email: "", phone: "", role: "contributor"}
  ]);
  const [showAreaDialog, setShowAreaDialog] = useState(false);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showGuestInviteDialog, setShowGuestInviteDialog] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [huntStartDate, setHuntStartDate] = useState("");
  const [huntEndDate, setHuntEndDate] = useState("");
  const [assignedStands, setAssignedStands] = useState<Array<{standName: string, description: string}>>([{standName: "", description: "Såt 1"}]);
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [currentQRCode, setCurrentQRCode] = useState<string>("");
  const [currentGuestName, setCurrentGuestName] = useState<string>("");
  const [statisticsSpeciesFilter, setStatisticsSpeciesFilter] = useState<string>('all');
  const [areaName, setAreaName] = useState("");
  const [areaDescription, setAreaDescription] = useState("");
  const [areaBoundary, setAreaBoundary] = useState<number[][]>([]);
  const [showGPXImportDialog, setShowGPXImportDialog] = useState(false);
  const [gpxFile, setGpxFile] = useState<File | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Calculate optimal zoom level based on boundary coordinates
  const calculateOptimalZoom = (boundaryCoordinates: number[][], areas: any[] = []) => {
    if (!boundaryCoordinates || boundaryCoordinates.length === 0) return 13;

    const lats = boundaryCoordinates.map(coord => coord[0]);
    const lngs = boundaryCoordinates.map(coord => coord[1]);
    
    // Include area coordinates for a more comprehensive view
    if (areas && areas.length > 0) {
      areas.forEach(area => {
        if (area.boundaryCoordinates && Array.isArray(area.boundaryCoordinates)) {
          area.boundaryCoordinates.forEach((coord: number[]) => {
            lats.push(coord[0]);
            lngs.push(coord[1]);
          });
        }
      });
    }
    
    const latRange = Math.max(...lats) - Math.min(...lats);
    const lngRange = Math.max(...lngs) - Math.min(...lngs);
    const maxRange = Math.max(latRange, lngRange);

    // More conservative zoom levels to show larger areas
    if (maxRange > 0.08) return 9;
    if (maxRange > 0.04) return 10;
    if (maxRange > 0.02) return 11;
    if (maxRange > 0.01) return 12;
    if (maxRange > 0.005) return 13;
    return 14;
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
    queryFn: () => fetch(`/api/properties/${params?.id}/hunts`).then(res => res.json()),
    enabled: !!params?.id,
  });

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
      console.log('Property:', property.name, 'Setting new zoom level:', optimalView.zoom);
      setMapZoom(optimalView.zoom);
    }
  }, [property, huntingStands, areas, hunts]);



  const deletePropertyMutation = useMutation({
    mutationFn: async (propertyId: number) => {
      console.log('deletePropertyMutation.mutationFn called with propertyId:', propertyId);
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
      console.log('deletePropertyMutation.onSuccess called');
      toast({
        title: "Jaktmark raderad",
        description: "Jaktmarken har raderats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setLocation('/properties');
    },
    onError: (error: any) => {
      console.log('deletePropertyMutation.onError called:', error);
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
    console.log('handleDeleteProperty called with property:', property?.name, 'id:', params?.id);
    console.trace('Stack trace for handleDeleteProperty');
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
      setAreaName("");
      setAreaDescription("");
      setAreaBoundary([]);
      setShowAreaDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: any) => {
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
      setGpxFile(null);
      setShowGPXImportDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
    },
    onError: (error: any) => {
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



        <div className={`flex flex-col xl:flex-row gap-4 lg:gap-6 ${isFullscreen ? 'h-screen fixed inset-0 bg-white dark:bg-gray-900 z-50 p-3 sm:p-6' : ''}`}>
          <Card className="w-full xl:w-80 flex-shrink-0 flex flex-col min-h-[600px]">
            <CardHeader className="pb-4 flex-shrink-0">
            </CardHeader>
            <CardContent className="space-y-6 flex-1 overflow-y-auto">

              <div>
                <h4 className="font-medium text-sm mb-3">Artfilter</h4>
                <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Välj art" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alla arter</SelectItem>
                    
                    {/* Klövvilt section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800">
                      Klövvilt
                    </div>
                    {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Småvilt section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Småvilt
                    </div>
                    {SPECIES_CATEGORIES.SMÅVILT.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Rovdjur section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Rovdjur
                    </div>
                    {SPECIES_CATEGORIES.ROVDJUR.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Fågel section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Fågel
                    </div>
                    {SPECIES_CATEGORIES.FÅGEL.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3">Kartlager</h4>
                <div className="space-y-3">

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-orange-600 rounded"></div>
                      <span className="text-sm">Jaktgränser</span>
                    </div>
                    <Switch
                      checked={showWeHuntBoundaries}
                      onCheckedChange={setShowWeHuntBoundaries}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                      <span className="text-sm">Såtar</span>
                    </div>
                    <Switch
                      checked={showWeHuntStands}
                      onCheckedChange={setShowWeHuntStands}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-green-700" />
                        <span className="text-sm">Jaktpass</span>
                      </div>
                      <Switch
                        checked={showHuntingStands}
                        onCheckedChange={setShowHuntingStands}
                      />
                    </div>
                    {showHuntingStands && (
                      <div className="ml-6 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs">Visa namn</span>
                          <Switch
                            checked={showStandNames}
                            onCheckedChange={setShowStandNames}
                          />
                        </div>
                        <Input
                          placeholder={huntingStands && huntingStands.length > 0 ? "Sök jaktpass..." : "Inga jaktpass att söka"}
                          value={huntingStandSearch}
                          onChange={(e) => setHuntingStandSearch(e.target.value)}
                          className="h-8 text-xs"
                          disabled={!huntingStands || huntingStands.length === 0}
                        />
                        {huntingStands && huntingStands.length > 0 && huntingStandSearch && (
                          <div className="text-xs text-gray-500 mt-1">
                            {huntingStands.filter((stand: any) => 
                              stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase()) ||
                              (stand.description && stand.description.toLowerCase().includes(huntingStandSearch.toLowerCase()))
                            ).length} av {huntingStands.length} pass
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-red-500" />
                      <span className="text-sm">Fällt vilt</span>
                    </div>
                    <Switch
                      checked={showWildlife}
                      onCheckedChange={(checked) => {
                        setShowWildlife(checked);
                        if (checked) {
                          setShowHeatmap(false);
                        }
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Map className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Heatmap</span>
                    </div>
                    <Switch
                      checked={showHeatmap}
                      onCheckedChange={(checked) => {
                        setShowHeatmap(checked);
                        if (checked) {
                          setShowWildlife(false);
                        }
                      }}
                    />
                  </div>
                </div>
              </div>



              <div className="border-t pt-4 pb-6">
                <h4 className="font-medium text-sm mb-3">Hantera jaktlag för denna mark</h4>
                <div className="space-y-2">
                  <Button
                    onClick={() => setShowMembersDialog(true)}
                    className="w-full bg-white text-black border border-black hover:bg-gray-50"
                    variant="outline"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Visa medlemmar ({members.length})
                  </Button>

                </div>
              </div>

              <div className="border-t pt-2 space-y-3">
                <Button
                  type="button"
                  onClick={() => {
                    console.log('Delete button clicked for property:', property?.name);
                    if (window.confirm(`Vill du verkligen radera jaktmarken "${property?.name}"?`)) {
                      console.log('First confirmation accepted');
                      if (window.confirm('VARNING: Detta kommer att radera ALLT innehåll (jakter, områden, pass) permanent. Denna åtgärd kan INTE ångras!')) {
                        console.log('Second confirmation accepted, deleting property');
                        handleDeleteProperty();
                      } else {
                        console.log('Second confirmation rejected');
                      }
                    } else {
                      console.log('First confirmation rejected');
                    }
                  }}
                  disabled={deletePropertyMutation.isPending}
                  className="w-full bg-gray-300 text-gray-500 border border-gray-300 hover:bg-red-500 hover:text-white hover:border-red-500 transition-colors opacity-70"
                  variant="outline"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {deletePropertyMutation.isPending ? 'Raderar...' : 'Radera jaktmark'}
                </Button>
              </div>


            </CardContent>
          </Card>

          <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Bjud in jaktlag till {property.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Medlemmar att bjuda in</h4>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setInviteList([...inviteList, {name: "", email: "", phone: "", role: "contributor"}])}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Lägg till
                    </Button>
                  </div>
                  
                  {inviteList.map((invite, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-600">Medlem {index + 1}</span>
                        {inviteList.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setInviteList(inviteList.filter((_, i) => i !== index))}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      
                      <div className="grid gap-3">
                        <div>
                          <Label htmlFor={`name-${index}`}>Namn *</Label>
                          <Input
                            id={`name-${index}`}
                            placeholder="Förnamn Efternamn"
                            value={invite.name}
                            onChange={(e) => {
                              const newList = [...inviteList];
                              newList[index].name = e.target.value;
                              setInviteList(newList);
                            }}
                            required
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label htmlFor={`email-${index}`}>E-postadress *</Label>
                            <Input
                              id={`email-${index}`}
                              type="email"
                              placeholder="namn@exempel.se"
                              value={invite.email}
                              onChange={(e) => {
                                const newList = [...inviteList];
                                newList[index].email = e.target.value;
                                setInviteList(newList);
                              }}
                              required
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor={`phone-${index}`}>Telefonnummer *</Label>
                            <Input
                              id={`phone-${index}`}
                              type="tel"
                              placeholder="+46 70 123 45 67"
                              value={invite.phone}
                              onChange={(e) => {
                                const newList = [...inviteList];
                                newList[index].phone = e.target.value;
                                setInviteList(newList);
                              }}
                              required
                            />
                          </div>
                        </div>
                        
                        <div>
                          <Label htmlFor={`role-${index}`}>Roll</Label>
                          <Select
                            value={invite.role}
                            onValueChange={(value) => {
                              const newList = [...inviteList];
                              newList[index].role = value;
                              setInviteList(newList);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Välj roll" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="contributor">
                                <div className="flex items-center gap-2">
                                  <Shield className="h-4 w-4 text-blue-500" />
                                  <span>Medlem</span>
                                </div>
                              </SelectItem>
                              <SelectItem value="owner">
                                <div className="flex items-center gap-2">
                                  <Crown className="h-4 w-4 text-yellow-500" />
                                  <span>Markägare</span>
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-gray-500 mt-1">
                            {invite.role === 'owner' ? 'Markägare kan hantera medlemmar och redigera egenskaper' : 'Medlem kan lägga till jakter och se statistik'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    onClick={handleInviteMultipleHunters}
                    disabled={
                      inviteList.some(invite => 
                        !invite.name.trim() || 
                        !invite.email.trim() || 
                        !invite.phone.trim()
                      ) || inviteHunterMutation.isPending
                    }
                    className="flex-1"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    {inviteHunterMutation.isPending ? 'Skickar...' : `Skicka ${inviteList.length} inbjudan${inviteList.length > 1 ? 'ar' : ''}`}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowInviteDialog(false);
                      setInviteList([{name: "", email: "", phone: "", role: "contributor"}]);
                    }}
                  >
                    Avbryt
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Guest Hunter Invitation Dialog */}
          <Dialog open={showGuestInviteDialog} onOpenChange={setShowGuestInviteDialog}>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Bjud in Gästjägare</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="guest-name">Namn</Label>
                  <Input
                    id="guest-name"
                    placeholder="Förnamn Efternamn"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="guest-phone">Telefonnummer (valfritt)</Label>
                  <Input
                    id="guest-phone"
                    type="tel"
                    placeholder="+46 70 123 45 67"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="guest-email">E-post (valfritt)</Label>
                  <Input
                    id="guest-email"
                    type="email"
                    placeholder="namn@exempel.se"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="hunt-start-date">Jaktstart</Label>
                    <Input
                      id="hunt-start-date"
                      type="datetime-local"
                      value={huntStartDate}
                      onChange={(e) => setHuntStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="hunt-end-date">Jaktslut</Label>
                    <Input
                      id="hunt-end-date"
                      type="datetime-local"
                      value={huntEndDate}
                      onChange={(e) => setHuntEndDate(e.target.value)}
                    />
                  </div>
                </div>
                
                {/* Assigned Stands Section */}
                <div className="space-y-3 border border-blue-200 p-3 rounded-lg bg-blue-50">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-blue-800">Tilldelade jaktpass (Debug: {assignedStands.length} stands)</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addStandAssignment}
                      disabled={assignedStands.length >= 4}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Lägg till pass
                    </Button>
                  </div>
                  
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {assignedStands.map((stand, index) => (
                      <div key={index} className="flex gap-2 items-start p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                        <div className="flex-1 space-y-2">
                          <div>
                            <Label className="text-xs text-gray-600">{stand.description}</Label>
                            <Input
                              placeholder="T.ex. Torn24, Högstorp, Stenslätten..."
                              value={stand.standName}
                              onChange={(e) => updateStandAssignment(index, 'standName', e.target.value)}
                              className="h-8"
                            />
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeStandAssignment(index)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 mt-5"
                          disabled={assignedStands.length === 1}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  
                  <p className="text-xs text-gray-500">
                    Maximalt 4 jaktpass kan tilldelas per gästjägare. Lämna tomt för ingen tilldelning.
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    onClick={handleCreateGuestInvitation}
                    disabled={
                      !guestName.trim() || 
                      !huntStartDate || 
                      !huntEndDate ||
                      createGuestInvitationMutation.isPending
                    }
                    className="flex-1"
                  >
                    {createGuestInvitationMutation.isPending ? 'Skapar...' : 'Skapa QR-kod'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowGuestInviteDialog(false);
                      setGuestName("");
                      setGuestPhone("");
                      setGuestEmail("");
                      setHuntStartDate("");
                      setHuntEndDate("");
                      setAssignedStands([{standName: "", description: "Såt 1"}]);
                    }}
                    className="flex-1"
                  >
                    Avbryt
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Add Hunting Area Dialog */}
          <Dialog open={showAreaDialog} onOpenChange={setShowAreaDialog}>
            <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Lägg till Jaktområde till {property.name}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 space-y-4">
                  <div>
                    <Label htmlFor="area-name">Områdesnamn</Label>
                    <Input
                      id="area-name"
                      placeholder="T.ex. Norra området"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="area-description">Beskrivning (valfritt)</Label>
                    <Textarea
                      id="area-description"
                      placeholder="Beskrivning av området..."
                      value={areaDescription}
                      onChange={(e) => setAreaDescription(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button
                      onClick={handleCreateArea}
                      disabled={!areaName.trim() || areaBoundary.length < 3 || createAreaMutation.isPending}
                      className="flex-1"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {createAreaMutation.isPending ? 'Skapar...' : 'Skapa område'}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowAreaDialog(false)}
                    >
                      Avbryt
                    </Button>
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <div className="h-[500px] w-full">
                    <StableMap
                      onBoundaryComplete={(coordinates: number[][], center: { lat: number; lng: number }) => {
                        setAreaBoundary(coordinates);
                      }}
                      propertyBoundary={property?.boundaryCoordinates || []}
                      initialCenter={[property?.centerLatitude || 59.3293, property?.centerLongitude || 18.0686]}
                      existingAreas={areas}
                      className="h-full"
                    />
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Members Management Dialog */}
          <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Medlemmar på {property.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Add Member Button */}
                <div className="flex justify-between items-center pb-4 border-b">
                  <h3 className="text-lg font-medium">Permanenta jaktlagsmedlemmar</h3>
                  <Button
                    onClick={() => setShowInviteDialog(true)}
                    className="bg-orange-600 hover:bg-orange-700 text-white"
                    size="sm"
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    Lägg till medlem
                  </Button>
                </div>
                {members.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">Inga jaktlagsmedlemmar än</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {members.map((member: any) => (
                      <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            {member.user.profileImageUrl ? (
                              <img
                                src={member.user.profileImageUrl}
                                alt={member.user.firstName || member.user.username}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-medium text-gray-600">
                                {(member.user.firstName || member.user.username || 'U').charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">
                                {member.user.firstName && member.user.lastName
                                  ? `${member.user.firstName} ${member.user.lastName}`
                                  : member.user.username || 'Okänd användare'}
                              </p>
                              {member.role === 'owner' && (
                                <Crown className="h-4 w-4 text-yellow-500" />
                              )}
                              {member.role === 'contributor' && (
                                <Shield className="h-4 w-4 text-blue-500" />
                              )}
                            </div>
                            <p className="text-sm text-gray-500">
                              {member.role === 'owner' ? 'Ägare' : 'Bidragsgivare'}
                              {member.user.email && ` • ${member.user.email}`}
                            </p>
                            <p className="text-xs text-gray-400">
                              Medlem sedan {new Date(member.joinedAt).toLocaleDateString('sv-SE')}
                            </p>
                          </div>
                        </div>
                        {member.role !== 'owner' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveMember(
                              member.user.id,
                              member.user.firstName && member.user.lastName
                                ? `${member.user.firstName} ${member.user.lastName}`
                                : member.user.username || 'denna medlem'
                            )}
                            disabled={removeMemberMutation.isPending}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <UserMinus className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Guest Hunter Invitations Section */}
                {guestInvitations && guestInvitations.length > 0 && (
                  <div className="space-y-4 pt-4 border-t">
                    <h3 className="text-lg font-medium">Gästjägarinbjudningar</h3>
                    <div className="space-y-3">
                      {guestInvitations.map((invitation: any) => {
                        const now = new Date();
                        const startDate = new Date(invitation.huntStartDate);
                        const endDate = new Date(invitation.huntEndDate);
                        const isActive = now >= startDate && now <= endDate;
                        const isUpcoming = now < startDate;
                        const isExpired = now > endDate;
                        
                        return (
                          <div key={invitation.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                                <UserPlus className="h-5 w-5 text-orange-600" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium">{invitation.guestName}</p>
                                  <span className={`px-2 py-1 text-xs rounded-full ${
                                    isActive ? 'bg-green-100 text-green-800' :
                                    isUpcoming ? 'bg-blue-100 text-blue-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {isActive ? 'Aktiv' : isUpcoming ? 'Kommande' : 'Avslutad'}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-500">
                                  {startDate.toLocaleDateString('sv-SE')} - {endDate.toLocaleDateString('sv-SE')}
                                </p>
                                {invitation.assignedStands && invitation.assignedStands.length > 0 && (
                                  <div className="text-xs text-blue-600 mt-1">
                                    <span className="font-medium">Tilldelade pass: </span>
                                    {invitation.assignedStands.map((stand: any, index: number) => (
                                      <span key={index}>
                                        {stand.description}: {stand.standName}
                                        {index < invitation.assignedStands.length - 1 ? ', ' : ''}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {invitation.guestPhone && (
                                  <p className="text-xs text-gray-400">{invitation.guestPhone}</p>
                                )}
                                {invitation.guestEmail && (
                                  <p className="text-xs text-gray-400">{invitation.guestEmail}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setCurrentQRCode(`${window.location.origin}/guest-access/${invitation.qrCode}`);
                                    setCurrentGuestName(invitation.guestName);
                                    setShowQRDialog(true);
                                  }}
                                  className="flex-1"
                                >
                                  <QrCode className="h-4 w-4 mr-1" />
                                  QR-kod
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const url = `${window.location.origin}/guest-access/${invitation.qrCode}`;
                                    navigator.clipboard.writeText(url);
                                    toast({
                                      title: "Länk kopierad",
                                      description: "QR-kodlänken har kopierats till urklipp.",
                                    });
                                  }}
                                  className="flex-1"
                                >
                                  <Copy className="h-4 w-4 mr-1" />
                                  Kopiera
                                </Button>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const emailPreviewUrl = `${window.location.origin}/api/email-preview/${invitation.qrCode}`;
                                    window.open(emailPreviewUrl, '_blank');
                                  }}
                                  className="flex-1"
                                >
                                  <Mail className="h-4 w-4 mr-1" />
                                  E-post
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteGuestInvitation(invitation.id, invitation.guestName)}
                                  disabled={deleteGuestInvitationMutation.isPending}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50 flex-1"
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Radera
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setShowMembersDialog(false)}
                  >
                    Stäng
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* QR Code Display Dialog */}
          {/* Rename Property Dialog */}
          <Dialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Byt namn på jaktmark</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="propertyName">Namn</Label>
                  <Input
                    id="propertyName"
                    value={newPropertyName}
                    onChange={(e) => setNewPropertyName(e.target.value)}
                    placeholder="Ange nytt namn"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowRenameDialog(false)}>
                    Avbryt
                  </Button>
                  <Button
                    onClick={() => {
                      if (property && newPropertyName.trim()) {
                        renamePropertyMutation.mutate({
                          propertyId: property.id,
                          name: newPropertyName.trim()
                        });
                      }
                    }}
                    disabled={!newPropertyName.trim() || renamePropertyMutation.isPending}
                  >
                    {renamePropertyMutation.isPending ? "Sparar..." : "Spara"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
            <DialogContent className="max-w-md" data-dialog="qr-code">
              <DialogHeader>
                <DialogTitle>QR-kod för {currentGuestName}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-center">
                <div className="bg-white p-6 rounded-lg border-2 border-gray-200 inline-block">
                  <QRCodeComponent value={currentQRCode} size={200} />
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    Dela denna QR-kod med gästjägaren för att ge tillgång till jaktmarken.
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(currentQRCode);
                        toast({
                          title: "Länk kopierad",
                          description: "QR-kodlänken har kopierats till urklipp.",
                        });
                      }}
                    >
                      Kopiera länk
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const qrDialog = document.querySelector('[data-dialog="qr-code"]');
                        const canvas = qrDialog?.querySelector('canvas');
                        if (canvas) {
                          const link = document.createElement('a');
                          link.download = `qr-kod-${currentGuestName.replace(/\s+/g, '-').toLowerCase()}.png`;
                          link.href = canvas.toDataURL('image/png');
                          link.click();
                          toast({
                            title: "QR-kod nedladdad",
                            description: "QR-koden har sparats som PNG-fil.",
                          });
                        }
                      }}
                    >
                      Ladda ner QR-kod
                    </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <div className="flex-1 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 min-h-[600px]">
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
                    
                    {/* Property boundary - controlled by WeHunt boundaries toggle */}
                    {showWeHuntBoundaries && property.boundaryCoordinates && Array.isArray(property.boundaryCoordinates) && property.boundaryCoordinates.length > 0 && (
                      <Polygon
                        positions={property.boundaryCoordinates as [number, number][]}
                        pathOptions={{
                          color: '#ff7800',
                          weight: 3,
                          opacity: 0.8,
                          fillColor: '#ff7800',
                          fillOpacity: showHeatmap ? 0 : 0.2 // No fill in heatmap mode
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-semibold">{property.name}</h3>
                            {property.description && (
                              <p className="text-sm text-gray-600">{property.description}</p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    )}



                    {/* Regular hunting areas (non-WeHunt) */}
                    {areas && areas.filter((area: any) => !area.weHuntCategory).map((area: any) => (
                      <Polygon
                        key={`area-${area.id}`}
                        positions={area.boundaryCoordinates as [number, number][]}
                        pathOptions={{
                          color: '#ff7800',
                          weight: 2,
                          opacity: 0.8,
                          fillColor: '#ff7800',
                          fillOpacity: showHeatmap ? 0 : 0.15
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-semibold">{area.name}</h3>
                            {area.description && (
                              <p className="text-sm text-gray-600">{area.description}</p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    ))}



                    {/* WeHunt Boundaries */}
                    {showWeHuntBoundaries && areas && areas.filter((area: any) => area.weHuntCategory === 'boundaries').map((area: any) => (
                      <Polygon
                        key={`wehunt-boundary-${area.id}`}
                        positions={area.boundaryCoordinates as [number, number][]}
                        pathOptions={{
                          color: '#ea580c',
                          weight: 2,
                          opacity: 0.8,
                          fillColor: '#ea580c',
                          fillOpacity: 0.1,
                          dashArray: '5, 10'
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-semibold">Gräns: {area.name}</h3>
                            {area.description && (
                              <p className="text-sm text-gray-600">{area.description}</p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    ))}

                    {/* WeHunt Såtar (Hunting Areas) - combines both 'stands' and 'passes' categories */}
                    {showWeHuntStands && areas && areas.filter((area: any) => area.weHuntCategory === 'stands' || area.weHuntCategory === 'passes').map((area: any) => (
                      <Polygon
                        key={`wehunt-area-${area.id}`}
                        positions={area.boundaryCoordinates as [number, number][]}
                        pathOptions={{
                          color: '#2563eb',
                          weight: 2,
                          opacity: 0.8,
                          fillColor: '#2563eb',
                          fillOpacity: 0.15,
                          dashArray: '3, 6'
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-semibold">Område: {area.name}</h3>
                            {area.description && (
                              <p className="text-sm text-gray-600">{area.description}</p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    ))}



                    {/* Heatmap layer - color gradient based on hunt density */}
                    {showHeatmap && hunts && (
                      <HeatmapLayer hunts={hunts} selectedSpecies={selectedSpecies} />
                    )}

                    {/* Hunt markers - only show harvested animals when not in heatmap mode */}
                    {showWildlife && !showHeatmap && hunts && hunts.length > 0 && hunts
                      .filter((hunt: Hunt) => {
                        // Show only harvested animals (hitLocation exists and > 0, or if hitLocation doesn't exist assume it's harvested)
                        const isHarvested = hunt.hitLocation === undefined || hunt.hitLocation === null || hunt.hitLocation > 0;
                        return isHarvested && (selectedSpecies === 'all' || hunt.species === selectedSpecies);
                      })
                      .map((hunt: Hunt) => (
                        <Marker
                          key={hunt.id}
                          position={[hunt.latitude, hunt.longitude]}
                          icon={L.divIcon({
                            className: 'custom-hunt-marker',
                            html: `<div class="w-4 h-4 rounded-full bg-green-600 border-2 border-white shadow-lg" title="Fällt ${hunt.species}"></div>`,
                            iconSize: [16, 16],
                            iconAnchor: [8, 8]
                          })}
                        >
                          <LeafletTooltip permanent={false} direction="top" offset={[0, -10]} opacity={0.9}>
                            <div className="text-xs">
                              <strong>{hunt.subspecies ? `${hunt.species} (${hunt.subspecies})` : hunt.species.charAt(0).toUpperCase() + hunt.species.slice(1)}</strong><br />
                              <strong>Jägare:</strong> {hunt.user?.firstName && hunt.user?.lastName 
                                ? `${hunt.user?.firstName} ${hunt.user?.lastName}`
                                : hunt.user?.username || 'Okänd'}<br />
                              {hunt.huntDate ? new Date(hunt.huntDate).toLocaleDateString('sv-SE') : 'Okänt datum'}
                              {hunt.shootingDistance && <><br />Skottavstånd: {hunt.shootingDistance}m</>}
                            </div>
                          </LeafletTooltip>
                          <Popup>
                            <div className="p-2 min-w-[200px]">
                              <h3 className="font-semibold text-sm mb-2">
                                Fällt {hunt.subspecies ? `${hunt.species} (${hunt.subspecies})` : hunt.species.charAt(0).toUpperCase() + hunt.species.slice(1)}
                              </h3>
                              <div className="space-y-1 text-xs">
                                <p><span className="font-medium">Jägare:</span> {hunt.user?.firstName && hunt.user?.lastName 
                                  ? `${hunt.user?.firstName} ${hunt.user?.lastName}`
                                  : hunt.user?.username || 'Okänd jägare'}</p>
                                <p><span className="font-medium">Datum:</span> {hunt.huntDate ? new Date(hunt.huntDate).toLocaleDateString('sv-SE') : 'Okänt datum'}</p>
                                <p><span className="font-medium">Tid:</span> {hunt.huntTime}</p>
                                {hunt.shootingDistance && <p><span className="font-medium">Skottavstånd:</span> {hunt.shootingDistance}m</p>}
                                {hunt.notes && (
                                  <p><span className="font-medium">Anteckningar:</span> {hunt.notes}</p>
                                )}
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      ))}

                    {/* Hunting stands markers */}
                    {showHuntingStands && huntingStands && huntingStands.length > 0 && huntingStands
                      .filter((stand: any) => 
                        huntingStandSearch === "" || 
                        stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase()) ||
                        (stand.description && stand.description.toLowerCase().includes(huntingStandSearch.toLowerCase()))
                      )
                      .map((stand: any) => (
                      <Marker
                        key={`stand-${stand.id}`}
                        position={[stand.latitude, stand.longitude]}
                        icon={L.divIcon({
                          className: 'custom-stand-marker',
                          html: `<div style="
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            width: 28px;
                            height: 28px;
                            background: #15803d;
                            border: 2px solid white;
                            border-radius: 50%;
                            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                          " title="${stand.name}">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                              <circle cx="12" cy="12" r="10"/>
                              <circle cx="12" cy="12" r="6"/>
                              <circle cx="12" cy="12" r="2"/>
                            </svg>
                          </div>`,
                          iconSize: [28, 28],
                          iconAnchor: [14, 14]
                        })}
                      >
                        <Popup>
                          <div className="text-sm">
                            <div className="space-y-2">
                              <div className="font-semibold">{stand.name}</div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingStand(stand);
                                    setStandEditName(stand.name);
                                  }}
                                  className="text-xs px-2 py-1 h-6"
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Redigera
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    if (window.confirm(`Är du säker på att du vill radera passet "${stand.name}"?`)) {
                                      fetch(`/api/hunting-stands/${stand.id}`, { method: 'DELETE' })
                                        .then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                                          toast({
                                            title: "Pass raderat",
                                            description: `${stand.name} har raderats.`,
                                          });
                                        })
                                        .catch(() => {
                                          toast({
                                            title: "Fel",
                                            description: "Kunde inte radera passet.",
                                            variant: "destructive",
                                          });
                                        });
                                    }
                                  }}
                                  className="text-xs px-2 py-1 h-6"
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Radera
                                </Button>
                              </div>
                            </div>
                          </div>
                        </Popup>
                        {showStandNames && (
                          <LeafletTooltip permanent direction="top" offset={[0, -15]} className="stand-name-tooltip">
                            <div className="text-xs font-medium bg-white px-1 py-0.5 rounded shadow-lg border">
                              {stand.name}
                            </div>
                          </LeafletTooltip>
                        )}
                      </Marker>
                    ))}


                  </MapContainer>
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                <div className="text-center">
                  <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Laddar karta...</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pass Statistics Section */}
        <div className="mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-orange-600" />
                  <CardTitle>Statistik</CardTitle>
                </div>
                <Select value={statisticsSpeciesFilter} onValueChange={setStatisticsSpeciesFilter}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Filtrera på art" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alla arter</SelectItem>
                    
                    {/* Klövvilt section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800">
                      Klövvilt
                    </div>
                    {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Småvilt section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Småvilt
                    </div>
                    {SPECIES_CATEGORIES.SMÅVILT.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Rovdjur section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Rovdjur
                    </div>
                    {SPECIES_CATEGORIES.ROVDJUR.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                    
                    {/* Fågel section */}
                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 dark:text-gray-100 dark:bg-gray-800 mt-1">
                      Fågel
                    </div>
                    {SPECIES_CATEGORIES.FÅGEL.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {passStatistics.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Ingen passdata tillgänglig</p>
                  <p className="text-sm mt-1">Pass måste anges i jaktminnena för att visa statistik</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Pass med flest fällda djur {statisticsSpeciesFilter !== 'all' ? `(${statisticsSpeciesFilter})` : ''}
                  </p>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={passStatistics}
                        margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                      >
                        <XAxis 
                          dataKey="pass" 
                          tick={{ fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis 
                          tick={{ fontSize: 12 }}
                          label={{ value: 'Antal fällda djur', angle: -90, position: 'insideLeft' }}
                          allowDecimals={false}
                        />
                        <RechartsTooltip 
                          formatter={(value: number, name: string) => [value, 'Antal fällda']}
                          labelFormatter={(label: string) => `Pass: ${label}`}
                        />
                        <Bar 
                          dataKey="count" 
                          fill="#ff7800" 
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        </div>
        </div>

        {/* GPX Import Dialog */}
        <Dialog open={showGPXImportDialog} onOpenChange={setShowGPXImportDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Importera GPX-fil</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Välj en GPX-fil för att importera jaktområden och jaktpass.
              </p>
              <div>
                <Label htmlFor="gpx-file">GPX-fil</Label>
                <Input
                  id="gpx-file"
                  type="file"
                  accept=".gpx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setGpxFile(file);
                    }
                  }}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (gpxFile) {
                      importGPXMutation.mutate(gpxFile);
                    }
                  }}
                  disabled={!gpxFile || importGPXMutation.isPending}
                  className="flex-1"
                >
                  {importGPXMutation.isPending ? 'Importerar...' : 'Importera'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowGPXImportDialog(false);
                    setGpxFile(null);
                  }}
                >
                  Avbryt
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>



        {/* Edit Hunting Stand Dialog */}
        <Dialog open={!!editingStand} onOpenChange={() => setEditingStand(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Redigera Pass</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="stand-name">Passnamn</Label>
                <Input
                  id="stand-name"
                  value={standEditName}
                  onChange={(e) => setStandEditName(e.target.value)}
                  placeholder="Ange passnamn..."
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (!standEditName.trim()) return;
                    
                    fetch(`/api/hunting-stands/${editingStand.id}`, {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name: standEditName.trim() })
                    })
                      .then(() => {
                        queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                        toast({
                          title: "Pass uppdaterat",
                          description: `Passet har döpts om till "${standEditName.trim()}".`,
                        });
                        setEditingStand(null);
                        setStandEditName("");
                      })
                      .catch(() => {
                        toast({
                          title: "Fel",
                          description: "Kunde inte uppdatera passet.",
                          variant: "destructive",
                        });
                      });
                  }}
                  disabled={!standEditName.trim()}
                  className="flex-1"
                >
                  Spara
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingStand(null);
                    setStandEditName("");
                  }}
                >
                  Avbryt
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}