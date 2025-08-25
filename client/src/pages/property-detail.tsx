import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Popup, Marker, Tooltip as LeafletTooltip, useMap, useMapEvents, ZoomControl } from "react-leaflet";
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
import { ChevronLeft, ChevronRight, ChevronDown, Users, Calendar, Clock, MapPin, Target, NavigationIcon, Map, Trash2, X, UserPlus, Mail, Edit, Plus, Phone, UserMinus, Shield, Crown, QrCode, Copy, BarChart3, Upload, Eye, EyeOff, Save, Satellite, Flame } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import Navigation from "@/components/navigation";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";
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
  badgeUrl?: string;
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
  huntImageUrl?: string;
}

// Leaflet icon fixes
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons
const huntIcon = new L.DivIcon({
  className: 'hunt-marker-icon',
  html: `<div style="position: relative; width: 24px; height: 24px; overflow: visible;">
    <svg width="24" height="24" viewBox="0 0 480 480" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
      <defs>
        <radialGradient id="sight_gradient_hunt" cx="240.48" cy="240.88" fx="240.48" fy="240.88" r="233" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#000" stop-opacity="0"/>
          <stop offset=".86" stop-color="#000" stop-opacity=".47"/>
          <stop offset="1" stop-color="#000"/>
        </radialGradient>
      </defs>
      <circle fill="url(#sight_gradient_hunt)" cx="240.48" cy="240.88" r="233"/>
      <path fill="#fff" d="M461,146.6c-12.1-28.6-29.4-54.3-51.4-76.3-21.9-22-47.6-39.3-76.2-51.4C303.8,6.4,272.4,0,240,0s-63.8,6.3-93.4,18.9c-28.6,12.1-54.3,29.4-76.3,51.4-22,22-39.3,47.7-51.4,76.3C6.4,176.2,0,207.6,0,240s6.3,63.8,18.9,93.4c12.1,28.6,29.4,54.3,51.4,76.3,22,22,47.7,39.3,76.3,51.4,29.6,12.5,61,18.9,93.4,18.9s63.8-6.3,93.4-18.9c28.6-12.1,54.3-29.4,76.3-51.4s39.3-47.7,51.4-76.3c12.5-29.6,18.9-61,18.9-93.4-.1-32.4-6.5-63.9-19-93.4h0ZM472.3,240c0,128.2-104.2,232.4-232.4,232.4S7.5,368.1,7.5,240,111.8,7.6,239.9,7.6s232.4,104.2,232.4,232.4Z"/>
      <path fill="#fff" d="M239.9,282.1c-11.33,0-21.04-4.04-29.11-12.11-8.07-8.07-12.11-17.77-12.11-29.11s4.04-21.04,12.11-29.11,17.77-12.11,29.11-12.11,21.04,4.04,29.11,12.11,12.11,17.77,12.11,29.11-4.04,21.04-12.11,29.11c-8.07,8.07-17.77,12.11-29.11,12.11h0ZM219.29,158.46V55.42h41.21v103.03h-41.21ZM219.29,426.34v-103.03h41.21v103.03h-41.21ZM322.33,261.49v-41.21h103.03v41.21h-103.03ZM54.44,261.49v-41.21h103.03v41.21H54.44Z"/>
    </svg>
    <div style="
      position: absolute;
      width: 8px;
      height: 8px;
      top: -12px;
      left: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <div style="
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-bottom: 8px solid #dc2626;
      "></div>
    </div>
  </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const wildlifeObservationIcon = new L.DivIcon({
  className: 'wildlife-observation-marker-icon',
  html: `<div style="
    background-color: #2563eb; 
    width: 12px; 
    height: 12px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6]
});

// Create hunting stand icons based on type
const getHuntingStandIcon = (standType: string) => {
  switch (standType) {
    case 'sub_area':
      // Subtle text label for Såt (sub areas)
      return new L.DivIcon({
        className: 'sub-area-marker',
        html: `<div style="
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid #ccc;
          border-radius: 8px;
          padding: 4px 8px;
          font-size: 12px;
          font-weight: 500;
          color: #666;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          white-space: nowrap;
        ">Såt</div>`,
        iconSize: [40, 20],
        iconAnchor: [20, 10]
      });
    
    case 'gathering_place':
      // House icon for gathering places - white Google Material Icons home on lighter brown background with white outline
      return new L.DivIcon({
        className: 'gathering-place-marker',
        html: `<div style="
          width: 16px;
          height: 16px;
          background: #8b6f47;
          border: 2px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        ">
          <span class="material-icons" style="
            color: white;
            font-size: 10px;
            line-height: 1;
          ">home</span>
        </div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
    
    case 'parking':
      // Blue parking icon with white "P"
      return new L.DivIcon({
        className: 'parking-marker',
        html: `<div style="
          width: 16px;
          height: 16px;
          background: #2563eb;
          border: 2px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          color: white;
          font-size: 11px;
          font-weight: bold;
          font-family: Arial, sans-serif;
        ">P</div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
    
    case 'tower':
    case 'pass':
    default:
      // Default hunting stand icon
      return new L.DivIcon({
        className: 'hunting-stand-icon',
        html: `<div style="
          background-color: #16a34a; 
          width: 16px; 
          height: 16px; 
          border-radius: 50%; 
          border: 2px solid white; 
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            width: 4px; 
            height: 4px; 
            background-color: white; 
            border-radius: 50%;
          "></div>
        </div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
      });
  }
};

function MapResizer() {
  const map = useMap();
  
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [map]);
  
  return null;
}

function FitBounds({ bounds, sidebarVisible }: { bounds?: number[][], sidebarVisible?: boolean }) {
  const map = useMap();
  
  useEffect(() => {
    if (bounds && bounds.length > 0) {
      try {
        // Validate bounds data first
        const validBounds = bounds.filter(coord => 
          Array.isArray(coord) && 
          coord.length === 2 && 
          typeof coord[0] === 'number' && 
          typeof coord[1] === 'number' &&
          !isNaN(coord[0]) && !isNaN(coord[1])
        );
        
        if (validBounds.length === 0) {
          console.warn('No valid bounds coordinates found');
          return;
        }
        
        const leafletBounds = L.latLngBounds(validBounds as [number, number][]);
        
        // Validate the bounds object before using it
        if (!leafletBounds || !leafletBounds.isValid()) {
          console.warn('Invalid bounds object created');
          return;
        }
        
        // Adjust padding based on sidebar visibility
        const paddingOptions = sidebarVisible 
          ? { paddingTopLeft: [20, 20] as [number, number], paddingBottomRight: [320, 20] as [number, number] } // Extra padding for sidebar
          : { padding: [20, 20] as [number, number] };
        
        map.fitBounds(leafletBounds, paddingOptions);
      } catch (error) {
        console.error('Error fitting bounds:', error);
      }
    }
  }, [map, bounds, sidebarVisible]);
  
  return null;
}

function HeatmapLayer({ hunts, wildlifeObservations, selectedSpecies, showHunts, showWildlifeObservations }: { hunts: Hunt[], wildlifeObservations: any[], selectedSpecies: string, showHunts: boolean, showWildlifeObservations: boolean }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);
  
  useEffect(() => {
    // Always remove existing layer first
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    // Combine hunts and wildlife observations for heatmap
    const combinedHeatPoints: [number, number, number][] = [];

    // Add hunt points (shots) - only if hunts are visible
    if (showHunts && hunts && hunts.length > 0) {
      const filteredHunts = hunts.filter((hunt: Hunt) => {
        const isHarvested = hunt.hitLocation === undefined || hunt.hitLocation === null || hunt.hitLocation > 0;
        const speciesMatch = !selectedSpecies || selectedSpecies === 'all' || hunt.species === selectedSpecies;
        return isHarvested && speciesMatch;
      });

      const huntPoints: [number, number, number][] = filteredHunts.map((hunt: Hunt) => [
        hunt.latitude,
        hunt.longitude,
        2.0 // Higher intensity for shots
      ]);
      combinedHeatPoints.push(...huntPoints);
    }

    // Add wildlife observation points - only if observations are visible
    if (showWildlifeObservations && wildlifeObservations && wildlifeObservations.length > 0) {
      const filteredObservations = wildlifeObservations.filter((observation: any) => {
        const hasValidLocation = observation.latitude && observation.longitude;
        if (!hasValidLocation) return false;

        if (!selectedSpecies || selectedSpecies === 'all') return true;

        // Check if any of the parsed animals match the selected species
        if (observation.parsedAnimals && Array.isArray(observation.parsedAnimals)) {
          return observation.parsedAnimals.some((animal: any) => animal.species === selectedSpecies);
        }
        
        // For mobile voice observations without parsed animals, check original text
        if (observation.source === 'mobile' && observation.originalText) {
          const text = observation.originalText.toLowerCase();
          return text.includes(selectedSpecies.toLowerCase()) || 
                 (selectedSpecies === 'vildsvin' && (text.includes('gris') || text.includes('sugga') || text.includes('galt'))) ||
                 (selectedSpecies === 'rådjur' && (text.includes('råbock') || text.includes('råget')));
        }
        return false;
      });

      const observationPoints: [number, number, number][] = filteredObservations.map((observation: any) => [
        observation.latitude,
        observation.longitude,
        1.0 // Lower intensity for observations
      ]);
      combinedHeatPoints.push(...observationPoints);
    }

    if (combinedHeatPoints.length === 0) return;

    heatLayerRef.current = (L as any).heatLayer(combinedHeatPoints, {
      radius: 25,
      blur: 35,
      maxZoom: 18,
      max: 3,
      minOpacity: 0.2,
      gradient: {
        0.0: 'transparent',
        0.2: 'rgba(0, 100, 255, 0.4)',
        0.4: 'rgba(0, 200, 255, 0.5)',
        0.6: 'rgba(100, 255, 100, 0.6)',
        0.8: 'rgba(255, 200, 0, 0.7)',
        1.0: 'rgba(255, 100, 0, 0.8)'
      }
    }).addTo(map);
  }, [hunts, wildlifeObservations, selectedSpecies, showHunts, showWildlifeObservations, map]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map]);

  return null;
}

function DrawingHandler({ 
  drawingMode, 
  drawingCoordinates, 
  setDrawingCoordinates, 
  onDrawingComplete,
  editingBoundary,
  editingAreaId
}: { 
  drawingMode: 'boundary' | 'area' | 'stand' | null;
  drawingCoordinates: number[][];
  setDrawingCoordinates: (coords: number[][]) => void;
  onDrawingComplete: (type: 'boundary' | 'area' | 'stand', data: any) => void;
  editingBoundary: boolean;
  editingAreaId: number | null;
}) {
  const map = useMapEvents({
    click: (e) => {
      // Don't handle map clicks if we're editing existing boundaries or areas
      if (editingBoundary || editingAreaId) {
        e.originalEvent?.stopPropagation();
        return;
      }
      
      if (!drawingMode) return;
      
      const { lat, lng } = e.latlng;
      
      if (drawingMode === 'stand') {
        onDrawingComplete('stand', { lat, lng });
      } else if (drawingMode === 'area' || drawingMode === 'boundary') {
        const newCoords = [...drawingCoordinates, [lat, lng]];
        setDrawingCoordinates(newCoords);
      }
    },
    dblclick: (e) => {
      // Don't handle map double-clicks if we're editing existing boundaries or areas
      if (editingBoundary || editingAreaId) {
        e.originalEvent?.stopPropagation();
        return;
      }
      
      if (drawingMode === 'area' && drawingCoordinates.length >= 3) {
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
  const [, params] = useRoute("/jaktmark/:id");
  const [, setLocation] = useLocation();
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showWeHuntBoundaries, setShowWeHuntBoundaries] = useState(true);
  const [showWeHuntAreas, setShowWeHuntAreas] = useState(true);
  const [showHuntingStands, setShowHuntingStands] = useState(true);
  const [showHunts, setShowHunts] = useState(true);
  const [showWildlifeObservations, setShowWildlifeObservations] = useState(true);
  const [selectedSpecies, setSelectedSpecies] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [drawingMode, setDrawingMode] = useState<'boundary' | 'area' | 'stand' | null>(null);
  const [drawingCoordinates, setDrawingCoordinates] = useState<number[][]>([]);
  const [editingBoundary, setEditingBoundary] = useState(false);
  const [editingAreaId, setEditingAreaId] = useState<number | null>(null);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showGPXImportDialog, setShowGPXImportDialog] = useState(false);
  const [gpxFile, setGpxFile] = useState<File | null>(null);

  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("member");
  const [batchMembers, setBatchMembers] = useState([
    { id: 1, name: "", email: "", phone: "", role: "hunter" }
  ]);
  const [showSidebar, setShowSidebar] = useState(true);
  const [showPassNames, setShowPassNames] = useState(false);
  const [editingStand, setEditingStand] = useState<any>(null);
  const [editStandName, setEditStandName] = useState("");
  const [showMapEditor, setShowMapEditor] = useState(false);
  const [editingPropertyName, setEditingPropertyName] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: property, isLoading } = useQuery<PropertyDetailData>({
    queryKey: [`/api/properties/${params?.id}`],
    enabled: !!params?.id,
  });

  // Update newPropertyName when property data changes
  useEffect(() => {
    if (property && property.name) {
      setNewPropertyName(property.name);
    }
  }, [property]);

  // Debug property data
  useEffect(() => {
    if (property) {
      console.log('🗺️ DEBUG FRONTEND: Property data received:', {
        propertyId: property.id,
        propertyName: property.name,
        hasBoundaryCoordinates: !!property.boundaryCoordinates,
        boundaryCoordinatesLength: property.boundaryCoordinates?.length,
        keys: Object.keys(property),
        rawData: property
      });
    }
  }, [property]);

  const { data: areas = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/areas`],
    enabled: !!params?.id,
  });

  const { data: huntingStands = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/stands`],
    enabled: !!params?.id,
  });

  const { data: hunts = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/hunts`],
    enabled: !!params?.id,
  });

  const { data: wildlifeObservations = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/wildlife-observations`],
    enabled: !!params?.id,
  });

  const { data: members = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/members`],
    enabled: !!params?.id,
  });

  // Fetch pending invitations
  const { data: pendingInvitations = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${params?.id}/invitations`],
    enabled: !!params?.id,
  });

  const { data: backgroundImage } = useQuery({
    queryKey: ['/api/admin/general-background'],
  });

  // GPX import mutation
  const importGPXMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('gpxFile', file);
      
      return apiRequest(`/api/properties/${params?.id}/import-gpx`, 'POST', formData);
    },
    onSuccess: (data) => {
      toast({
        title: "GPX importerad",
        description: `${data.areas?.length || 0} områden och ${data.stands?.length || 0} pass importerade från WeHunt.`,
      });
      setGpxFile(null);
      setShowGPXImportDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
    },
    onError: (error: any) => {
      toast({
        title: "GPX-import misslyckades",
        description: error?.message || "Kunde inte importera GPX-fil från WeHunt.",
        variant: "destructive",
      });
    },
  });

  // Handle drawing completion
  const handleDrawingComplete = (type: 'boundary' | 'area' | 'stand', data: any) => {
    if (type === 'boundary') {
      // Boundary mode is handled by the button click in the UI
      return;
    } else if (type === 'area') {
      const { coordinates, center } = data;
      apiRequest(`/api/properties/${property?.id}/areas`, 'POST', {
        name: `Nytt området ${areas.length + 1}`,
        boundaryCoordinates: coordinates,
        centerLatitude: center.lat,
        centerLongitude: center.lng
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', property?.id, 'areas'] });
        toast({
          title: "Såt skapat",
          description: "Nytt såt-område har skapats.",
        });
        setDrawingMode(null);
      });
    } else if (type === 'stand') {
      const { lat, lng } = data;
      apiRequest(`/api/properties/${property?.id}/hunting-stands`, 'POST', {
        name: `Pass ${huntingStands.length + 1}`,
        latitude: lat,
        longitude: lng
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

  const getMapCenter = (): [number, number] => {
    // If property has boundary coordinates, calculate center from them
    if (property?.boundaryCoordinates && property.boundaryCoordinates.length > 0) {
      const lats = property.boundaryCoordinates.map(coord => coord[0]);
      const lngs = property.boundaryCoordinates.map(coord => coord[1]);
      const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
      const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
      return [centerLat, centerLng];
    }
    // Fallback to property center coordinates
    if (property?.centerLatitude && property?.centerLongitude) {
      return [property.centerLatitude, property.centerLongitude];
    }
    // Check if property has center_latitude/center_longitude (alternate format)
    if (property?.centerLatitude && property?.centerLongitude) {
      return [property.centerLatitude, property.centerLongitude];
    }
    // Default to Bergvik coordinates for this property  
    return [59.290707, 18.388554];
  };

  const getUniqueSpecies = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    const species = hunts.map((hunt: Hunt) => hunt.species).filter(Boolean);
    return Array.from(new Set(species));
  };

  const getStatisticsData = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    
    const standCounts: { [key: string]: number } = {};
    hunts.forEach((hunt: Hunt) => {
      if (hunt.hitLocation && hunt.hitLocation > 0) {
        const standName = `Pass ${hunt.hitLocation}`;
        standCounts[standName] = (standCounts[standName] || 0) + 1;
      }
    });

    return Object.entries(standCounts).map(([name, count]) => ({
      name,
      count
    }));
  };

  const getHuntsByYear = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    
    const huntsByYear = hunts.reduce((acc: any, hunt: Hunt) => {
      const year = new Date(hunt.huntDate).getFullYear();
      acc[year] = (acc[year] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(huntsByYear)
      .map(([year, count]) => ({
        year: year,
        count: count
      }))
      .sort((a, b) => a.year.localeCompare(b.year));
  };

  const calculateAreaInHectares = () => {
    if (!property?.boundaryCoordinates || property.boundaryCoordinates.length < 3) {
      return 0;
    }
    
    const coords = property.boundaryCoordinates;
    
    // Using the Shoelace formula for polygon area calculation
    let area = 0;
    const n = coords.length;
    
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      area += coords[i][0] * coords[j][1];
      area -= coords[j][0] * coords[i][1];
    }
    
    area = Math.abs(area) / 2;
    
    // Convert from lat/lng degrees to approximate square meters
    // This is an approximation for Swedish coordinates (around 60°N)
    const latFactor = 111320; // meters per degree latitude
    const lngFactor = 55800; // meters per degree longitude at 60°N
    
    const areaInSquareMeters = area * latFactor * lngFactor;
    
    // Convert square meters to hectares (1 hectare = 10,000 square meters)
    const areaInHectares = areaInSquareMeters / 10000;
    
    return Math.round(areaInHectares); // Round to whole numbers
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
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
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-600 mb-2">Jaktmark hittades inte</h2>
            <p className="text-gray-500 mb-6">Den begärda jaktmarken kunde inte hittas.</p>
            <Button onClick={() => setLocation("/properties")}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Tillbaka till jaktmarker
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="h-screen flex bg-gray-50">
        {/* Left Column - Fullscreen Map */}
        <div className="flex-1 relative">

          

          
          {/* Map Controls - Top Right */}
          <div className={`absolute top-4 z-10 ${showSidebar ? 'right-[360px]' : 'right-16'}`}>
            <div className="bg-white rounded-lg shadow-md p-1 flex gap-1">
              <Button
                variant={mapType === 'street' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMapType('street')}
                className="text-xs px-2 py-1 flex items-center gap-1"
              >
                <Map className="h-3 w-3" />
                Karta
              </Button>
              <Button
                variant={mapType === 'satellite' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMapType('satellite')}
                className="text-xs px-2 py-1 flex items-center gap-1"
              >
                <Satellite className="h-3 w-3" />
                Satellit
              </Button>
              <Button
                variant={showHeatmap ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowHeatmap(!showHeatmap)}
                className="text-xs px-2 py-1 flex items-center gap-1"
              >
                <Flame className="h-3 w-3" />
                Heatmap
              </Button>
            </div>
          </div>
          
          <div className="w-full h-full">
            <MapContainer
              center={getMapCenter()}
              zoom={13}
              className={`w-full h-full ${showSidebar ? 'sidebar-visible' : 'sidebar-hidden'}`}
              style={{ height: '100%' }}
              zoomControl={false}
            >
              {mapType === 'street' ? (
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
              <MapResizer />
              
              {/* Custom Zoom Control - Positioned in upper left corner */}
              <ZoomControl position="topleft" />
              
              {/* Auto-fit bounds when property loads */}
              <FitBounds 
                bounds={property.boundaryCoordinates && property.boundaryCoordinates.length > 0 ? property.boundaryCoordinates : undefined}
                sidebarVisible={showSidebar}
              />
              
              <DrawingHandler 
                drawingMode={drawingMode}
                drawingCoordinates={drawingCoordinates}
                setDrawingCoordinates={setDrawingCoordinates}
                onDrawingComplete={handleDrawingComplete}
                editingBoundary={editingBoundary}
                editingAreaId={editingAreaId}
              />
              
              {drawingMode === 'area' && drawingCoordinates.length > 0 && (
                <Polygon
                  positions={drawingCoordinates as [number, number][]}
                  color="red"
                  fillColor="red"
                  fillOpacity={0.2}
                  weight={2}
                  dashArray="5, 5"
                />
              )}
              
              {drawingMode === 'boundary' && drawingCoordinates.length > 0 && (
                <Polygon
                  positions={drawingCoordinates as [number, number][]}
                  color="#f97316"
                  fillColor="#f97316"
                  fillOpacity={0.2}
                  weight={3}
                  dashArray="5, 5"
                />
              )}
              
              {/* Draggable boundary markers when editing OR when boundary mode is active */}
              {(editingBoundary || drawingMode === 'boundary') && property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (editingBoundary ? drawingCoordinates : property.boundaryCoordinates).map((coord, index) => (
                <Marker
                  key={`boundary-${index}`}
                  position={[coord[0], coord[1]]}
                  draggable={editingBoundary}
                  icon={L.divIcon({
                    className: 'custom-boundary-marker',
                    html: `<div style="
                      width: 12px;
                      height: 12px;
                      background: ${editingBoundary ? '#f97316' : '#ff6600'};
                      border: 2px solid white;
                      border-radius: 50%;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                      animation: ${editingBoundary ? 'none' : 'pulse 2s infinite'};
                    "></div>`,
                    iconSize: [12, 12],
                    iconAnchor: [6, 6]
                  })}
                  eventHandlers={{
                    dragend: (e) => {
                      if (editingBoundary) {
                        const newPos = e.target.getLatLng();
                        const newCoords = [...drawingCoordinates];
                        newCoords[index] = [newPos.lat, newPos.lng];
                        setDrawingCoordinates(newCoords);
                      }
                    },
                    click: (e) => {
                      if (drawingMode === 'boundary' && !editingBoundary) {
                        e.originalEvent.stopPropagation();
                        setDrawingCoordinates([...property.boundaryCoordinates]);
                        setEditingBoundary(true);
                        toast({
                          title: "Redigerar gränser",
                          description: "Du kan nu redigera markgränser genom att dra punkter",
                        });
                      }
                    }
                  }}
                />
              ))}
              
              {/* Area markers when editing OR when area mode is active */}
              {showWeHuntAreas && areas && areas.map((area: any) => {
                const coordinates = area.boundaryCoordinates || area.coordinates;
                if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
                  return null;
                }
                
                const isEditingThisArea = editingAreaId === area.id;
                const showMarkers = isEditingThisArea || drawingMode === 'area';
                const coordsToShow = isEditingThisArea ? drawingCoordinates : coordinates;
                
                return showMarkers && coordsToShow.map((coord, index) => (
                  <Marker
                    key={`area-${area.id}-${index}`}
                    position={[coord[0], coord[1]]}
                    draggable={isEditingThisArea}
                    icon={L.divIcon({
                      className: 'custom-area-marker',
                      html: `<div style="
                        width: 12px;
                        height: 12px;
                        background: #22c55e;
                        border: 2px solid white;
                        border-radius: 50%;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                        animation: ${isEditingThisArea ? 'none' : 'pulse 2s infinite'};
                      "></div>`,
                      iconSize: [12, 12],
                      iconAnchor: [6, 6]
                    })}
                    eventHandlers={{
                      dragend: (e) => {
                        if (isEditingThisArea) {
                          const newPos = e.target.getLatLng();
                          const newCoords = [...drawingCoordinates];
                          newCoords[index] = [newPos.lat, newPos.lng];
                          setDrawingCoordinates(newCoords);
                        }
                      },
                      click: (e) => {
                        if (drawingMode === 'area' && !isEditingThisArea) {
                          e.originalEvent.stopPropagation();
                          setDrawingCoordinates([...coordinates]);
                          setEditingAreaId(area.id);
                          toast({
                            title: "Redigerar område",
                            description: `Du kan nu redigera ${area.name} genom att dra punkter`,
                          });
                        }
                      }
                    }}
                  />
                ));
              })}
              
              {(() => {
                console.log('🗺️ DEBUG: Property boundary data check:', {
                  showWeHuntBoundaries,
                  hasProperty: !!property,
                  hasBoundaryCoordinates: !!property?.boundaryCoordinates,
                  boundaryCoordinatesLength: property?.boundaryCoordinates?.length,
                  propertyKeys: property ? Object.keys(property) : 'no property'
                });
                return showWeHuntBoundaries && property && (
                  (property.boundaryCoordinates && property.boundaryCoordinates.length > 0)
                );
              })() && (
                <Polygon
                  positions={(editingBoundary ? drawingCoordinates : property.boundaryCoordinates) as [number, number][]}
                  color={editingBoundary ? "#ff6600" : "#ff6600"}
                  fillColor={editingBoundary ? "#ff6600" : "#ff6600"}
                  fillOpacity={editingBoundary ? 0.4 : 0.25}
                  weight={5}
                  opacity={1.0}
                  dashArray={editingBoundary ? "5, 5" : undefined}
                  eventHandlers={{
                    click: (e) => {
                      if (drawingMode === 'boundary' && !editingBoundary) {
                        e.originalEvent.stopPropagation();
                        // Enable boundary editing mode
                        setDrawingCoordinates([...property.boundaryCoordinates]);
                        setEditingBoundary(true);
                        // Auto-show boundaries if hidden
                        if (!showWeHuntBoundaries) {
                          setShowWeHuntBoundaries(true);
                        }
                        toast({
                          title: "Redigerar gränser",
                          description: "Du kan nu redigera markgränser genom att dra punkter eller klicka för att lägga till nya",
                        });
                      } else if (editingBoundary) {
                        // Insert point on polygon line
                        e.originalEvent.stopPropagation();
                        const clickedPoint = e.latlng;
                        
                        // Find the closest edge to insert the point
                        let closestEdgeIndex = 0;
                        let minDistance = Infinity;
                        
                        for (let i = 0; i < drawingCoordinates.length; i++) {
                          const j = (i + 1) % drawingCoordinates.length;
                          const edge = {
                            start: { lat: drawingCoordinates[i][0], lng: drawingCoordinates[i][1] },
                            end: { lat: drawingCoordinates[j][0], lng: drawingCoordinates[j][1] }
                          };
                          
                          // Calculate distance from click point to edge
                          const distance = Math.sqrt(
                            Math.pow(clickedPoint.lat - (edge.start.lat + edge.end.lat) / 2, 2) +
                            Math.pow(clickedPoint.lng - (edge.start.lng + edge.end.lng) / 2, 2)
                          );
                          
                          if (distance < minDistance) {
                            minDistance = distance;
                            closestEdgeIndex = i;
                          }
                        }
                        
                        // Insert new point after the closest edge
                        const newCoords = [...drawingCoordinates];
                        newCoords.splice(closestEdgeIndex + 1, 0, [clickedPoint.lat, clickedPoint.lng]);
                        setDrawingCoordinates(newCoords);
                        
                        toast({
                          title: "Punkt tillagd",
                          description: "Ny punkt har lagts till på gränsen",
                        });
                      }
                    }
                  }}
                />
              )}
              
              {showWeHuntAreas && areas && areas.map((area: any) => {
                const coordinates = area.boundaryCoordinates || area.coordinates;
                if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
                  return null;
                }
                
                const isEditingThisArea = editingAreaId === area.id;
                
                return (
                  <Polygon
                    key={area.id}
                    positions={isEditingThisArea ? drawingCoordinates : coordinates}
                    color={isEditingThisArea ? "#22c55e" : "#16a34a"}
                    fillColor={isEditingThisArea ? "#22c55e" : "#16a34a"}
                    fillOpacity={isEditingThisArea ? 0.25 : 0.1}
                    weight={2}
                    dashArray={isEditingThisArea ? "5, 5" : undefined}
                    eventHandlers={{
                      click: (e) => {
                        if (drawingMode === 'area' && !isEditingThisArea) {
                          e.originalEvent.stopPropagation();
                          // Enable area editing mode
                          setDrawingCoordinates(coordinates);
                          setEditingAreaId(area.id);
                          // Auto-show areas if hidden
                          if (!showWeHuntAreas) {
                            setShowWeHuntAreas(true);
                          }
                          toast({
                            title: "Redigerar område",
                            description: `Du kan nu redigera ${area.name} genom att dra punkter eller klicka för att lägga till nya`,
                          });
                        } else if (isEditingThisArea) {
                          // Insert point on area polygon line
                          e.originalEvent.stopPropagation();
                          const clickedPoint = e.latlng;
                          
                          // Find the closest edge to insert the point
                          let closestEdgeIndex = 0;
                          let minDistance = Infinity;
                          
                          for (let i = 0; i < drawingCoordinates.length; i++) {
                            const j = (i + 1) % drawingCoordinates.length;
                            const edge = {
                              start: { lat: drawingCoordinates[i][0], lng: drawingCoordinates[i][1] },
                              end: { lat: drawingCoordinates[j][0], lng: drawingCoordinates[j][1] }
                            };
                            
                            // Calculate distance from click point to edge
                            const distance = Math.sqrt(
                              Math.pow(clickedPoint.lat - (edge.start.lat + edge.end.lat) / 2, 2) +
                              Math.pow(clickedPoint.lng - (edge.start.lng + edge.end.lng) / 2, 2)
                            );
                            
                            if (distance < minDistance) {
                              minDistance = distance;
                              closestEdgeIndex = i;
                            }
                          }
                          
                          // Insert new point after the closest edge
                          const newCoords = [...drawingCoordinates];
                          newCoords.splice(closestEdgeIndex + 1, 0, [clickedPoint.lat, clickedPoint.lng]);
                          setDrawingCoordinates(newCoords);
                          
                          toast({
                            title: "Punkt tillagd",
                            description: "Ny punkt har lagts till på området",
                          });
                        }
                      }
                    }}
                  />
                );
              })}

              {/* Såt area name markers */}
              {showWeHuntAreas && areas && areas.map((area: any) => {
                const coordinates = area.boundaryCoordinates || area.coordinates;
                if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
                  return null;
                }
                
                // Use center coordinates if available, otherwise calculate from polygon
                let centerLat, centerLng;
                if (area.centerLatitude && area.centerLongitude) {
                  centerLat = area.centerLatitude;
                  centerLng = area.centerLongitude;
                } else {
                  // Calculate center from polygon coordinates
                  const latSum = coordinates.reduce((sum: number, coord: number[]) => sum + coord[0], 0);
                  const lngSum = coordinates.reduce((sum: number, coord: number[]) => sum + coord[1], 0);
                  centerLat = latSum / coordinates.length;
                  centerLng = lngSum / coordinates.length;
                }
                
                return (
                  <Marker
                    key={`area-name-${area.id}`}
                    position={[centerLat, centerLng]}
                    icon={new L.DivIcon({
                      className: 'area-name-marker',
                      html: `<div style="
                        font-size: 12px;
                        font-weight: 600;
                        color: #16a34a;
                        text-shadow: 1px 1px 2px rgba(255,255,255,0.8), -1px -1px 2px rgba(255,255,255,0.8);
                        white-space: nowrap;
                        text-align: center;
                      ">${area.name}</div>`,
                      iconSize: [40, 20],
                      iconAnchor: [20, 10]
                    })}
                  />
                );
              })}
              
              {showHuntingStands && huntingStands && huntingStands
                .filter((stand: any) => 
                  searchTerm === "" || 
                  stand.name.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((stand: any) => {
                  if (!stand.latitude || !stand.longitude) {
                    return null;
                  }
                  return (
                    <Marker
                      key={stand.id}
                      position={[stand.latitude, stand.longitude]}
                      icon={getHuntingStandIcon(stand.standType || 'pass')}
                      draggable={drawingMode === 'stand'}
                      eventHandlers={{
                        dragend: async (e) => {
                          const newPos = e.target.getLatLng();
                          try {
                            const response = await apiRequest(`/api/properties/${params?.id}/stands/${stand.id}`, 'PATCH', {
                              name: stand.name,
                              description: stand.description,
                              latitude: newPos.lat,
                              longitude: newPos.lng
                            });
                            
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                            toast({
                              title: "Pass flyttat",
                              description: `${stand.name} har flyttats till ny position`,
                            });
                          } catch (error) {
                            toast({
                              title: "Fel",
                              description: "Kunde inte flytta pass",
                              variant: "destructive",
                            });
                            // Revert position on error
                            e.target.setLatLng([stand.latitude, stand.longitude]);
                          }
                        },
                        click: (e) => {
                          if (drawingMode === 'stand') {
                            e.originalEvent.stopPropagation();
                            // Open clean dialog for editing
                            setEditingStand(stand);
                            setEditStandName(stand.name);
                          }
                        },
                        dblclick: (e) => {
                          e.originalEvent.stopPropagation();
                          // Open clean dialog for editing
                          setEditingStand(stand);
                          setEditStandName(stand.name);
                        }
                      }}
                    >
                      <Popup>
                        <span className="font-medium">{stand.name}</span>
                        {stand.description && <div className="text-sm text-gray-600">{stand.description}</div>}
                        {drawingMode === 'stand' && (
                          <div className="mt-2 text-xs text-gray-500">
                            Dra för att flytta • Klicka för att redigera
                          </div>
                        )}
                      </Popup>
                      {showPassNames && (
                        <LeafletTooltip permanent direction="bottom" offset={[0, 10]}>
                          <span className="text-xs font-medium">{stand.name}</span>
                        </LeafletTooltip>
                      )}
                    </Marker>
                  );
                })}
              
              {showHeatmap && (hunts.length > 0 || wildlifeObservations.length > 0) && (
                <HeatmapLayer 
                  hunts={hunts} 
                  wildlifeObservations={wildlifeObservations} 
                  selectedSpecies={selectedSpecies} 
                  showHunts={showHunts}
                  showWildlifeObservations={showWildlifeObservations}
                />
              )}
              
              {!showHeatmap && showHunts && hunts && Array.isArray(hunts) && hunts
                .filter((hunt: Hunt) => {
                  if (selectedSpecies === 'all') return true;
                  return hunt.species === selectedSpecies;
                })
                .filter((hunt: Hunt) => hunt.latitude && hunt.longitude)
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

              {/* Wildlife Observations - Blue Dots (only when heatmap is disabled) */}
              {!showHeatmap && showWildlifeObservations && wildlifeObservations && Array.isArray(wildlifeObservations) && wildlifeObservations
                .filter((observation: any) => observation.latitude && observation.longitude)
                .filter((observation: any) => {
                  if (selectedSpecies === 'all') return true;
                  // Filter by parsed animals species
                  if (observation.parsedAnimals && Array.isArray(observation.parsedAnimals)) {
                    return observation.parsedAnimals.some((animal: any) => 
                      animal.species === selectedSpecies
                    );
                  }
                  // For mobile voice observations without parsed animals, check original text
                  if (observation.source === 'mobile' && observation.originalText) {
                    const text = observation.originalText.toLowerCase();
                    return text.includes(selectedSpecies.toLowerCase()) || 
                           (selectedSpecies === 'vildsvin' && (text.includes('gris') || text.includes('sugga') || text.includes('galt'))) ||
                           (selectedSpecies === 'rådjur' && (text.includes('råbock') || text.includes('råget')));
                  }
                  return false;
                })
                .map((observation: any, index: number) => {
                  // Add slight offset for overlapping observations at same location
                  const sameLocationObs = wildlifeObservations.filter((obs: any) => 
                    obs.latitude === observation.latitude && 
                    obs.longitude === observation.longitude
                  );
                  
                  // Find this observation's index among observations at the same location
                  const offsetIndex = sameLocationObs.findIndex(obs => obs.id === observation.id);
                  
                  // Apply circular offset pattern for better separation
                  const angle = (offsetIndex * 2 * Math.PI) / sameLocationObs.length;
                  const offsetDistance = offsetIndex > 0 ? 0.0002 : 0; // Only offset if multiple observations
                  
                  const offsetLat = observation.latitude + (Math.sin(angle) * offsetDistance);
                  const offsetLng = observation.longitude + (Math.cos(angle) * offsetDistance);
                  
                  return (
                    <Marker
                      key={`observation-${observation.id}`}
                      position={[offsetLat, offsetLng]}
                      icon={wildlifeObservationIcon}
                    >
                      <Popup>
                        <div className="text-sm">
                          <div className="font-medium text-blue-600">Viltobservation</div>
                          {observation.parsedAnimals && Array.isArray(observation.parsedAnimals) ? (
                            <div className="mt-1">
                              {observation.parsedAnimals.map((animal: any, index: number) => (
                                <div key={index} className="text-xs">
                                  {animal.count} {animal.species}
                                  {animal.type && ` (${animal.type})`}
                                  {animal.action && (
                                    <span className={animal.action === 'shot' ? 'text-red-600' : 'text-blue-600'}>
                                      {' '}- {animal.action === 'shot' ? 'skott' : 'observerat'}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : observation.originalText ? (
                            <div className="mt-1 text-xs italic">
                              "{observation.originalText}"
                            </div>
                          ) : null}
                          <div className="text-xs text-gray-500 mt-1">
                            {observation.huntDate} {observation.standName && `• ${observation.standName}`}
                          </div>
                          {observation.userName && (
                            <div className="text-xs text-gray-500">
                              av {observation.userName}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
            </MapContainer>
          </div>
        </div>

        {/* Sidebar Toggle Button - When Hidden */}
        {!showSidebar && (
          <div className="absolute top-4 right-4 z-30">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSidebar(true)}
              className="bg-white shadow-md hover:bg-gray-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Right Sidebar - Overlay */}
        {showSidebar && (
          <div className="absolute top-0 right-0 w-80 h-full bg-white shadow-lg overflow-y-auto z-20">
          <div className="p-4 space-y-6">
            
            {/* Header with hunting ground name and controls */}
            {editingPropertyName ? (
              <div className="mb-4">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-bold text-gray-900">
                    Jaktmark
                  </h3>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSidebar(false)}
                      className="w-8 h-8 p-0"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLocation('/properties')}
                      className="bg-black text-white border-black hover:bg-gray-800 hover:text-white rounded-none w-8 h-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="p-3 border border-gray-200 rounded-lg bg-gray-50 space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="property-name" className="text-sm font-medium text-gray-700">
                      Namn på jaktmark
                    </Label>
                    <Input
                      id="property-name"
                      value={newPropertyName}
                      onChange={(e) => setNewPropertyName(e.target.value)}
                      className="text-base font-semibold w-full bg-white border-gray-300 focus:border-green-500 focus:ring-green-500"
                      placeholder="Ange nytt namn"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          // Save property name
                          if (newPropertyName.trim()) {
                            apiRequest(`/api/properties/${property.id}`, 'PUT', {
                              name: newPropertyName.trim()
                            }).then(() => {
                              toast({
                                title: "Namn uppdaterat",
                                description: `Jaktmarkens namn ändrat till "${newPropertyName.trim()}"`,
                              });
                              // Invalidate all related caches to ensure name update appears everywhere
                              queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
                              queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
                              queryClient.invalidateQueries({ queryKey: ['/api/property-background'] });
                              // Force refetch by clearing cache completely for properties
                              queryClient.removeQueries({ queryKey: ['/api/properties'] });
                              queryClient.refetchQueries({ queryKey: ['/api/properties'] });
                              setEditingPropertyName(false);
                            }).catch(() => {
                              toast({
                                title: "Fel",
                                description: "Kunde inte uppdatera namnet",
                                variant: "destructive",
                              });
                            });
                          }
                        } else if (e.key === 'Escape') {
                          setEditingPropertyName(false);
                        }
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingPropertyName(false)}
                      className="text-gray-600 hover:text-gray-800"
                    >
                      Avbryt
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        if (newPropertyName.trim()) {
                          apiRequest(`/api/properties/${property.id}`, 'PUT', {
                            name: newPropertyName.trim()
                          }).then(() => {
                            toast({
                              title: "Namn uppdaterat",
                              description: `Jaktmarkens namn ändrat till "${newPropertyName.trim()}"`,
                            });
                            // Invalidate all related caches to ensure name update appears everywhere
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
                            queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
                            queryClient.invalidateQueries({ queryKey: ['/api/property-background'] });
                            // Force refetch by clearing cache completely for properties
                            queryClient.removeQueries({ queryKey: ['/api/properties'] });
                            queryClient.refetchQueries({ queryKey: ['/api/properties'] });
                            setEditingPropertyName(false);
                          }).catch(() => {
                            toast({
                              title: "Fel",
                              description: "Kunde inte uppdatera namnet",
                              variant: "destructive",
                            });
                          });
                        }
                      }}
                      className="bg-gray-900 text-white hover:bg-gray-800 shadow-sm"
                      disabled={!newPropertyName.trim()}
                    >
                      Spara ändringar
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900">
                    Jaktmark
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-base font-semibold text-gray-600">
                      {property.name}
                    </p>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingPropertyName(true);
                        setNewPropertyName(property.name);
                      }}
                      className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowSidebar(false)}
                    className="w-8 h-8 p-0"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation('/properties')}
                    className="bg-black text-white border-black hover:bg-gray-800 hover:text-white rounded-none w-8 h-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Property Badge Section */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm">Märke</h3>
              <div className="space-y-3">
                {property.badgeUrl ? (
                  <div className="relative">
                    <img
                      src={property.badgeUrl}
                      alt="Jaktmarksmärke"
                      className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await apiRequest(`/api/properties/${property.id}/badge`, 'DELETE', {});
                          toast({
                            title: "Märke borttaget",
                            description: "Jaktmarksmärket har tagits bort",
                          });
                          queryClient.invalidateQueries({ queryKey: [`/api/properties/${params?.id}`] });
                        } catch (error) {
                          toast({
                            title: "Fel",
                            description: "Kunde inte ta bort märket",
                            variant: "destructive",
                          });
                        }
                      }}
                      className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-red-500 text-white hover:bg-red-600 rounded-full"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <div className="text-gray-400 text-sm mb-2">Inget märke uppladdat</div>
                    <div className="text-gray-500 text-xs mb-3">Rekommenderad storlek: 256×256 pixlar (kvadratisk)</div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="badge-upload"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const formData = new FormData();
                            formData.append('badge', file);
                            
                            await apiRequest(`/api/properties/${property.id}/badge`, 'POST', formData);
                            toast({
                              title: "Märke uppladdat",
                              description: "Jaktmarksmärket har laddats upp",
                            });
                            queryClient.invalidateQueries({ queryKey: [`/api/properties/${params?.id}`] });
                          } catch (error) {
                            toast({
                              title: "Fel",
                              description: "Kunde inte ladda upp märket",
                              variant: "destructive",
                            });
                          }
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => document.getElementById('badge-upload')?.click()}
                      className="text-gray-600"
                    >
                      Ladda upp märke
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Map Controls */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm">Lager</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Markgränser</span>
                  <Button
                    variant={showWeHuntBoundaries ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      console.log('🔘 TOGGLE: Markgränser clicked, changing from', showWeHuntBoundaries, 'to', !showWeHuntBoundaries);
                      setShowWeHuntBoundaries(!showWeHuntBoundaries);
                    }}
                  >
                    {showWeHuntBoundaries ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Såt</span>
                  <Button
                    variant={showWeHuntAreas ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowWeHuntAreas(!showWeHuntAreas)}
                  >
                    {showWeHuntAreas ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Jaktpass</span>
                  <Button
                    variant={showHuntingStands ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowHuntingStands(!showHuntingStands)}
                  >
                    {showHuntingStands ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                
                {/* Pass Search - Only show when Pass toggle is active */}
                {showHuntingStands && (
                  <div className="space-y-2">
                    <Input
                      placeholder="Sök Pass..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="text-sm w-full"
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-600">Visa Pass namn</span>
                      <Button
                        variant={showPassNames ? "default" : "outline"}
                        size="sm"
                        onClick={() => setShowPassNames(!showPassNames)}
                      >
                        {showPassNames ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm">Fällt vilt</span>
                  <Button
                    variant={showHunts ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowHunts(!showHunts)}
                  >
                    {showHunts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">Viltobservationer</span>
                  <Button
                    variant={showWildlifeObservations ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowWildlifeObservations(!showWildlifeObservations)}
                  >
                    {showWildlifeObservations ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </div>

            {/* Species Filter - Right under Vilt */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm">Artfilter</h3>
              <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Välj art" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alla arter</SelectItem>
                  {Object.entries(SPECIES_CATEGORIES).map(([category, species]) => (
                    <div key={category}>
                      <div className="px-2 py-1.5 text-sm font-bold text-gray-900 bg-gray-50">
                        {category.charAt(0).toUpperCase() + category.slice(1).toLowerCase()}
                      </div>
                      {species.map((speciesName) => (
                        <SelectItem key={speciesName} value={speciesName}>
                          {speciesName.charAt(0).toUpperCase() + speciesName.slice(1)}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Drawing Controls */}
            <div className="space-y-3">
              <button
                onClick={() => setShowMapEditor(!showMapEditor)}
                className="flex items-center justify-between w-full text-left font-bold text-sm hover:text-gray-600 transition-colors"
              >
                <span>Redigera kartan</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showMapEditor ? 'rotate-180' : ''}`} />
              </button>
              
              {/* Drawing Mode Selection - Collapsible Content */}
              {showMapEditor && (
              <div className="space-y-2">
                {/* Markgränser row */}
                <div className="flex gap-2">
                  <Button
                    variant={drawingMode === 'boundary' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      if (drawingMode === 'boundary') {
                        setDrawingMode(null);
                        setEditingBoundary(false);
                        setDrawingCoordinates([]);
                      } else {
                        setDrawingMode('boundary');
                        setEditingAreaId(null);
                        setDrawingCoordinates([]);
                      }
                    }}
                    className={`${(drawingMode === 'boundary' && editingBoundary) ? 'w-1/2' : 'w-full'} text-xs justify-start`}
                  >
                    <Target className="h-3 w-3 mr-1" />
                    Markgränser
                  </Button>
                  {/* Save button for boundaries */}
                  {drawingMode === 'boundary' && editingBoundary && (
                    <Button
                      onClick={async () => {
                        if (drawingCoordinates.length >= 3) {
                          const latSum = drawingCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                          const lngSum = drawingCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                          const center = {
                            lat: latSum / drawingCoordinates.length,
                            lng: lngSum / drawingCoordinates.length
                          };
                          
                          try {
                            const updatedProperty = await apiRequest(`/api/properties/${property.id}`, 'PUT', {
                              boundaryCoordinates: drawingCoordinates,
                              centerLatitude: center.lat,
                              centerLongitude: center.lng
                            });
                            
                            toast({
                              title: "Gränser sparade",
                              description: "Markgränser har sparats framgångsrikt",
                            });
                            
                            // Clear local state immediately
                            setDrawingMode(null);
                            setDrawingCoordinates([]);
                            setEditingBoundary(false);
                            
                            // Update the query cache with the new data (using correct query key format)
                            queryClient.setQueryData(['/api/properties', params?.id], updatedProperty);
                            
                            // Force invalidation and refetch
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
                            queryClient.refetchQueries({ queryKey: ['/api/properties', params?.id] });
                          } catch (error) {
                            toast({
                              title: "Fel",
                              description: "Kunde inte spara gränser",
                              variant: "destructive",
                            });
                          }
                        }
                      }}
                      disabled={drawingCoordinates.length < 3}
                      size="sm"
                      className="w-1/2 text-xs bg-green-600 text-white hover:bg-green-700"
                    >
                      Spara
                    </Button>
                  )}
                </div>

                {/* Såt row */}
                <div className="flex gap-2">
                  <Button
                    variant={drawingMode === 'area' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      if (drawingMode === 'area') {
                        setDrawingMode(null);
                        setEditingAreaId(null);
                        setDrawingCoordinates([]);
                      } else {
                        setDrawingMode('area');
                        setEditingBoundary(false);
                        setDrawingCoordinates([]);
                        
                        // Auto-show areas layer if hidden
                        if (!showWeHuntAreas) {
                          setShowWeHuntAreas(true);
                          toast({
                            title: "Såt-områden visas",
                            description: "Såt-områden är nu synliga på kartan",
                          });
                        }
                      }
                    }}
                    className={`${(drawingMode === 'area' && editingAreaId) ? 'w-1/2' : 'w-full'} text-xs justify-start`}
                  >
                    <MapPin className="h-3 w-3 mr-1" />
                    Såt
                  </Button>
                  {/* Save button for areas */}
                  {drawingMode === 'area' && editingAreaId && (
                    <Button
                      onClick={async () => {
                        if (drawingCoordinates.length >= 3) {
                          const latSum = drawingCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                          const lngSum = drawingCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                          const center = {
                            lat: latSum / drawingCoordinates.length,
                            lng: lngSum / drawingCoordinates.length
                          };
                          
                          try {
                            const updatedArea = await apiRequest(`/api/areas/${editingAreaId}`, 'PATCH', {
                              boundaryCoordinates: drawingCoordinates,
                              centerLatitude: center.lat,
                              centerLongitude: center.lng
                            });
                            
                            toast({
                              title: "Område sparat",
                              description: "Såt-området har sparats framgångsrikt",
                            });
                            
                            // Clear local state immediately
                            setDrawingMode(null);
                            setDrawingCoordinates([]);
                            setEditingAreaId(null);
                            
                            // Update the query cache with the new area data
                            queryClient.setQueryData(['/api/properties', params?.id, 'areas'], (oldAreas: any[]) => {
                              if (!oldAreas) return oldAreas;
                              return oldAreas.map(area => 
                                area.id === editingAreaId ? { ...area, ...updatedArea } : area
                              );
                            });
                            
                            // Force invalidation and refetch using correct query key format
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
                            queryClient.refetchQueries({ queryKey: ['/api/properties', params?.id, 'areas'] });
                            
                          } catch (error) {
                            console.error('Network error:', error);
                            toast({
                              title: "Fel",
                              description: "Kunde inte spara område - nätverksfel",
                              variant: "destructive",
                            });
                          }
                        }
                      }}
                      disabled={drawingCoordinates.length < 3}
                      size="sm"
                      className="w-1/2 text-xs bg-green-600 text-white hover:bg-green-700"
                    >
                      Spara
                    </Button>
                  )}
                </div>

                {/* Jaktpass row - always full width as it auto-saves */}
                <Button
                  variant={drawingMode === 'stand' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => {
                    if (drawingMode === 'stand') {
                      setDrawingMode(null);
                    } else {
                      setDrawingMode('stand');
                      setEditingBoundary(false);
                      setEditingAreaId(null);
                      setDrawingCoordinates([]);
                      
                      // Auto-show hunting stands layer if hidden
                      if (!showHuntingStands) {
                        setShowHuntingStands(true);
                        toast({
                          title: "Pass visas",
                          description: "Jaktpass är nu synliga på kartan",
                        });
                      }
                    }
                  }}
                  className="w-full text-xs justify-start"
                >
                  <NavigationIcon className="h-3 w-3 mr-1" />
                  Jaktpass
                </Button>

                {/* Import GPX Button */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowGPXImportDialog(true)}
                  className="w-full text-xs justify-start bg-white text-black border border-gray-300 hover:bg-gray-50"
                >
                  <Upload className="h-3 w-3 mr-1" />
                  Importera GPX
                </Button>
              
              {/* Drawing Instructions */}
              {drawingMode && (
                <div className="text-xs text-gray-600 p-2 bg-gray-50 rounded">
                  {drawingMode === 'boundary' && 'Klicka på befintliga gränser för att redigera, eller klicka på kartan för att rita nya gränser'}
                  {drawingMode === 'area' && 'Klicka på befintliga Såt-områden för att redigera, eller klicka på kartan för att rita nya områden'}
                  {drawingMode === 'stand' && 'Befintliga Pass går att dra för att flytta och klicka för att redigera. Klicka på kartan för att placera nya Pass'}
                </div>
              )}

              {/* Drawing Stats */}
              {drawingMode && (
                <div className="flex items-center justify-between text-xs">
                  <span>Punkter ritade:</span>
                  <span className="font-medium">{drawingCoordinates.length}</span>
                </div>
              )}

              {/* Drawing Actions */}
              {drawingMode && (
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDrawingCoordinates([]);
                      setEditingBoundary(false);
                      setEditingAreaId(null);
                    }}
                    className="w-full text-xs"
                  >
                    Ångra
                  </Button>
                </div>
              )}
              </div>
              )}
            </div>



            {/* Member Management */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm">Jaktlag</h3>
              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span>Markägare:</span>
                  <span className="font-medium">1</span>
                </div>
                <div className="flex justify-between">
                  <span>Medlemmar:</span>
                  <span className="font-medium">{Math.max(0, members.length - 1)}</span>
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

            {/* Statistics Section */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm">Statistik</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{calculateAreaInHectares().toLocaleString()} hektar</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{huntingStands.length} pass</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{hunts.length} jakter</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-600 rounded-full border border-white shadow"></div>
                  <span className="text-sm">{hunts.filter((hunt: Hunt) => !SPECIES_CATEGORIES.FÅGEL?.includes(hunt.species as any)).length} fällt vilt</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-600 rounded-full border border-white shadow"></div>
                  <span className="text-sm">{wildlifeObservations ? wildlifeObservations.length : 0} viltobservationer</span>
                </div>
              </div>

              {/* Pass Statistics Chart */}
              <div className="space-y-2">
                <h4 className="font-medium text-xs">Mest framgångsrika Pass</h4>
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getStatisticsData()} layout="horizontal">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" fontSize={8} />
                      <YAxis type="category" dataKey="name" fontSize={8} width={40} />
                      <RechartsTooltip />
                      <Bar dataKey="count" fill="#16a34a" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Delete Property Section */}
            <div className="space-y-3 border-t pt-3 mt-6">
              <Button
                variant="destructive"
                size="sm"
                className="w-full text-xs"
                onClick={async () => {
                  const confirmed = window.confirm(`Är du säker på att du vill radera jaktmarken "${property.name}"? Detta går inte att ångra.`);
                  if (confirmed) {
                    const doubleConfirmed = window.confirm("Detta kommer att radera all data permanent. Fortsätt?");
                    if (doubleConfirmed) {
                      try {
                        await apiRequest(`/api/properties/${property.id}`, 'DELETE', {});
                        
                        toast({
                          title: "Jaktmark raderad",
                          description: `${property.name} har raderats permanent`,
                        });
                        
                        queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
                        setLocation('/properties');
                      } catch (error) {
                        toast({
                          title: "Fel",
                          description: "Kunde inte radera jaktmarken",
                          variant: "destructive",
                        });
                      }
                    }
                  }
                }}
              >
                <Trash2 className="h-3 w-3 mr-1" />
                Radera jaktmark
              </Button>
            </div>

          </div>
        </div>
        )}

        {/* Members Management Dialog */}
        <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle>Hantera jaktlag för {property.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 overflow-y-auto flex-1 pr-2">
              {/* Batch Member Invitation Section */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-green-600" />
                  Bjud in permanenta medlemmar
                </h4>
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="space-y-4">
                    {batchMembers.map((member, index) => (
                      <div key={member.id} className="space-y-3 p-3 bg-white rounded-lg border border-green-100">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-700">Medlem {index + 1}</span>
                          {batchMembers.length > 1 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setBatchMembers(prev => prev.filter(m => m.id !== member.id));
                              }}
                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor={`memberName-${member.id}`}>Namn</Label>
                            <Input
                              id={`memberName-${member.id}`}
                              placeholder="Förnamn Efternamn"
                              value={member.name}
                              onChange={(e) => {
                                setBatchMembers(prev => prev.map(m => 
                                  m.id === member.id ? { ...m, name: e.target.value } : m
                                ));
                              }}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`memberRole-${member.id}`}>Roll</Label>
                            <Select 
                              value={member.role} 
                              onValueChange={(value) => {
                                setBatchMembers(prev => prev.map(m => 
                                  m.id === member.id ? { ...m, role: value } : m
                                ));
                              }}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="hunter">Jägare</SelectItem>
                                <SelectItem value="owner">Markägare</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-2">
                            <Label htmlFor={`memberEmail-${member.id}`}>E-postadress *</Label>
                            <Input
                              id={`memberEmail-${member.id}`}
                              type="email"
                              placeholder="exempel@email.com"
                              value={member.email}
                              required
                              onChange={(e) => {
                                setBatchMembers(prev => prev.map(m => 
                                  m.id === member.id ? { ...m, email: e.target.value } : m
                                ));
                              }}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor={`memberPhone-${member.id}`}>Telefonnummer *</Label>
                            <Input
                              id={`memberPhone-${member.id}`}
                              type="tel"
                              placeholder="070-123 45 67"
                              value={member.phone}
                              onChange={(e) => {
                                setBatchMembers(prev => prev.map(m => 
                                  m.id === member.id ? { ...m, phone: e.target.value } : m
                                ));
                              }}
                              required
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          const newId = Math.max(...batchMembers.map(m => m.id)) + 1;
                          setBatchMembers(prev => [...prev, { 
                            id: newId, 
                            name: "", 
                            email: "", 
                            phone: "", 
                            role: "hunter" 
                          }]);
                        }}
                        className="flex-1"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Lägg till medlem
                      </Button>
                      <Button 
                        className="flex-1"
                        onClick={async () => {
                          const validMembers = batchMembers.filter(m => 
                            m.name.trim() && m.email.trim() && m.phone.trim()
                          );
                          
                          if (validMembers.length === 0) {
                            toast({
                              title: "Ingen giltig medlem",
                              description: "Ange namn, e-postadress och telefonnummer för varje medlem",
                              variant: "destructive"
                            });
                            return;
                          }

                          try {
                            // Send batch invitations
                            const promises = validMembers.map(member =>
                              apiRequest(`/api/properties/${params?.id}/invitations/batch`, 'POST', {
                                invitedName: member.name,
                                invitedEmail: member.email,
                                invitedPhone: member.phone,
                                role: member.role,
                                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
                              })
                            );

                            await Promise.all(promises);
                            
                            toast({
                              title: "Inbjudningar skickade",
                              description: `${validMembers.length} inbjudningar har skickats till jaktlaget`,
                            });

                            // Reset form
                            setBatchMembers([{ id: 1, name: "", email: "", phone: "", role: "hunter" }]);
                            
                            // Refresh members and invitations lists
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'members'] });
                            queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'invitations'] });
                          } catch (error) {
                            console.error('Error sending invitations:', error);
                            toast({
                              title: "Fel",
                              description: "Kunde inte skicka inbjudningar. Försök igen.",
                              variant: "destructive"
                            });
                          }
                        }}
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Skicka alla inbjudningar
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Current Members */}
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
              
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Medlemmar ({Math.max(0, members.length - 1)})
                </h4>
                {members.filter((member: any) => member.role !== 'owner').length === 0 ? (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-center">
                    <div className="text-sm text-gray-500">Inga medlemmar ännu</div>
                  </div>
                ) : (
                  members.filter((member: any) => member.role !== 'owner').map((member: any) => (
                    <div key={member.id} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                            {member.role === 'owner' ? (
                              <Crown className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Users className="h-4 w-4 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{member.username || member.email}</div>
                            <div className="text-xs text-gray-500">
                              {member.role === 'owner' ? 'Markägare' : 'Jägare'}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={async () => {
                            if (window.confirm(`Är du säker på att du vill ta bort ${member.user?.username || member.user?.email} från jaktlaget?`)) {
                              try {
                                await apiRequest(`/api/properties/${params?.id}/members/${member.userId}`, 'DELETE', {});
                                
                                toast({
                                  title: "Medlem borttagen",
                                  description: `${member.user?.username || member.user?.email} har tagits bort från jaktlaget`,
                                });
                                
                                // Refresh members list
                                queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'members'] });
                              } catch (error) {
                                console.error('Error removing member:', error);
                                toast({
                                  title: "Fel",
                                  description: "Kunde inte ta bort medlem. Försök igen.",
                                  variant: "destructive"
                                });
                              }
                            }
                          }}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Pending Invitations */}
              {pendingInvitations && pendingInvitations.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-600" />
                    Väntande inbjudningar ({pendingInvitations.length})
                  </h4>
                  <div className="space-y-2">
                    {pendingInvitations.map((invitation: any) => (
                      <div key={invitation.id} className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-orange-200 rounded-full flex items-center justify-center">
                            <Mail className="h-4 w-4 text-orange-600" />
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-sm">{invitation.invitedName || invitation.invitedEmail}</div>
                            <div className="text-xs text-gray-500">
                              {invitation.invitedEmail && invitation.invitedName && (
                                <span className="block">{invitation.invitedEmail}</span>
                              )}
                              {invitation.invitedPhone && (
                                <span className="block">{invitation.invitedPhone}</span>
                              )}
                              <span className="text-orange-600 font-medium">Väntar på svar...</span>
                              <span className="block text-gray-400 mt-1">
                                Skickad {(() => {
                                  const days = Math.floor((new Date().getTime() - new Date(invitation.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                                  if (days === 0) return 'idag';
                                  if (days === 1) return 'igår';
                                  return `${days} dagar sedan`;
                                })()}
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={async () => {
                              if (window.confirm(`Är du säker på att du vill ta bort inbjudan till ${invitation.invitedName || invitation.invitedEmail}?`)) {
                                try {
                                  await apiRequest(`/api/property-invitations/${invitation.id}`, 'DELETE', {});
                                  
                                  toast({
                                    title: "Inbjudan borttagen",
                                    description: `Inbjudan till ${invitation.invitedName || invitation.invitedEmail} har tagits bort`,
                                  });
                                  
                                  // Refresh invitations list
                                  queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'invitations'] });
                                } catch (error) {
                                  console.error('Error removing invitation:', error);
                                  toast({
                                    title: "Fel",
                                    description: "Kunde inte ta bort inbjudan. Försök igen.",
                                    variant: "destructive"
                                  });
                                }
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
        


        {/* Hunting Stand Edit Dialog */}
        <Dialog open={!!editingStand} onOpenChange={() => {
          setEditingStand(null);
          setEditStandName("");
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Redigera jaktpass</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="stand-name">Namn</Label>
                <Input
                  id="stand-name"
                  value={editStandName}
                  onChange={(e) => setEditStandName(e.target.value)}
                  placeholder="Ange passnamn"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={async () => {
                    if (editingStand && editStandName) {
                      try {
                        await apiRequest(`/api/properties/${params?.id}/stands/${editingStand.id}`, 'PATCH', {
                          name: editStandName,
                          description: editingStand.description,
                          latitude: editingStand.latitude,
                          longitude: editingStand.longitude
                        });
                        
                        queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                        toast({
                          title: "Pass sparat",
                          description: `Pass har omdöpts till ${editStandName}`,
                        });
                      } catch (error) {
                        console.error('Error updating stand:', error);
                      }
                    }
                    setEditingStand(null);
                    setEditStandName("");
                  }}
                  className="flex-1"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Spara
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    if (editingStand && window.confirm(`Är du säker på att du vill radera ${editingStand.name}?`)) {
                      try {
                        await apiRequest(`/api/hunting-stands/${editingStand.id}`, 'DELETE', {});
                        
                        queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id, 'stands'] });
                        toast({
                          title: "Pass borttaget",
                          description: `${editingStand.name} har tagits bort`,
                        });
                      } catch (error) {
                        console.error('Error deleting stand:', error);
                      }
                    }
                    setEditingStand(null);
                    setEditStandName("");
                  }}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Radera
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* GPX Import Dialog */}
        <Dialog open={showGPXImportDialog} onOpenChange={setShowGPXImportDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Importera GPX-fil</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="text-sm text-gray-600">
                Importera WeHunt GPX-fil med jaktområden och jaktpass. Såt-områden visas som text, 
                samlingsplatser som 🏠 och jaktpass som mål-ikoner.
              </div>
              <div>
                <Label htmlFor="gpx-file">GPX-fil från WeHunt</Label>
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
                  className="flex-1"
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