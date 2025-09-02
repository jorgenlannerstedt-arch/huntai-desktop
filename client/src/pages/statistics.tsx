import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { Calendar, Target, TrendingUp, Award, MapPin, Clock, Users, BarChart3, Dog, TreePine, User } from "lucide-react";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";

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
  djurtyp?: string;
  age?: string;
  weight?: number;
  propertyName?: string;
  pass?: string;
  location?: string;
  areaId?: number;
}

interface Property {
  id: number;
  name: string;
  hunts: Hunt[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF7C7C'];

export default function StatisticsPage() {
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [selectedProperty, setSelectedProperty] = useState<string>("all");
  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");

  // Fetch all hunts for statistics
  const { data: hunts = [], isLoading: huntsLoading } = useQuery<Hunt[]>({
    queryKey: ["/api/hunts"],
  });

  // Fetch properties for filtering
  const { data: properties = [], isLoading: propertiesLoading } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
  });

  // Fetch dog leaderboard
  const { data: dogLeaderboard = [], isLoading: dogsLoading } = useQuery({
    queryKey: ["/api/dogs/leaderboard"],
    queryFn: async () => {
      const response = await fetch("/api/dogs/leaderboard?limit=20");
      if (!response.ok) throw new Error("Failed to fetch dog leaderboard");
      return response.json();
    }
  });

  // Fetch hunter leaderboard
  const { data: hunterLeaderboard = [], isLoading: huntersLoading } = useQuery({
    queryKey: ["/api/hunters/leaderboard"],
    queryFn: async () => {
      const response = await fetch("/api/hunters/leaderboard?limit=20");
      if (!response.ok) throw new Error("Failed to fetch hunter leaderboard");
      return response.json();
    }
  });

  // Fetch hunting areas for all properties to get area names
  const propertyIds = properties.map((p: any) => p.id);
  const { data: allAreas = [] } = useQuery({
    queryKey: ["/api/hunting-areas", propertyIds],
    queryFn: async () => {
      const allAreas: any[] = [];
      for (const propertyId of propertyIds) {
        try {
          const response = await fetch(`/api/properties/${propertyId}/areas`);
          if (response.ok) {
            const areas = await response.json();
            allAreas.push(...areas);
          }
        } catch (error) {
          console.warn(`Failed to fetch areas for property ${propertyId}:`, error);
        }
      }
      return allAreas;
    },
    enabled: propertyIds.length > 0,
  });

  // Create mapping from areaId to area name
  const areaIdToName = allAreas.reduce((acc: any, area: any) => {
    acc[area.id] = area.name;
    return acc;
  }, {});

  // Get background image
  const { data: backgroundData } = useQuery({
    queryKey: ["/api/admin/general-background"],
  });

  const backgroundImage = backgroundData?.imageUrl;

  // Process data for statistics
  const processedData = hunts.filter(hunt => {
    const huntYear = new Date(hunt.huntDate).getFullYear().toString();
    const yearMatch = selectedYear === "all" || huntYear === selectedYear;
    const propertyMatch = selectedProperty === "all" || hunt.propertyName === selectedProperty;
    const speciesMatch = selectedSpecies === "all" || hunt.species === selectedSpecies;
    return yearMatch && propertyMatch && speciesMatch;
  });

  // Calculate statistics
  const totalHunts = processedData.length;
  const successfulHunts = processedData.filter(hunt => hunt.hitLocation && hunt.hitLocation > 0).length;
  const successRate = totalHunts > 0 ? Math.round((successfulHunts / totalHunts) * 100) : 0;
  const uniqueSpecies = [...new Set(processedData.map(hunt => hunt.species))].length;
  const uniqueProperties = [...new Set(processedData.map(hunt => hunt.propertyName))].filter(Boolean).length;

  // Get available years
  const availableYears = [...new Set(hunts.map(hunt => new Date(hunt.huntDate).getFullYear().toString()))].sort().reverse();

  // Species distribution
  const speciesData = processedData.reduce((acc: any, hunt) => {
    acc[hunt.species] = (acc[hunt.species] || 0) + 1;
    return acc;
  }, {});

  const speciesChartData = Object.entries(speciesData).map(([species, count]) => ({
    species: species.charAt(0).toUpperCase() + species.slice(1),
    count,
  })).sort((a, b) => b.count - a.count);

  // Monthly distribution
  const monthlyData = processedData.reduce((acc: any, hunt) => {
    const month = new Date(hunt.huntDate).getMonth();
    const monthName = new Date(2024, month).toLocaleDateString('sv-SE', { month: 'long' });
    acc[monthName] = (acc[monthName] || 0) + 1;
    return acc;
  }, {});

  const monthlyChartData = Object.entries(monthlyData).map(([month, count]) => ({
    month: month.charAt(0).toUpperCase() + month.slice(1),
    count,
  }));

  // Property distribution
  const propertyData = processedData.reduce((acc: any, hunt) => {
    const property = hunt.propertyName || 'Okänd';
    acc[property] = (acc[property] || 0) + 1;
    return acc;
  }, {});

  const propertyChartData = Object.entries(propertyData).map(([property, count]) => ({
    property,
    count,
  }));

  // Time distribution (hourly)
  const timeData = processedData.reduce((acc: any, hunt) => {
    if (hunt.huntTime) {
      const hour = parseInt(hunt.huntTime.split(':')[0]);
      const timeSlot = `${hour.toString().padStart(2, '0')}:00`;
      acc[timeSlot] = (acc[timeSlot] || 0) + 1;
    }
    return acc;
  }, {});

  const timeChartData = Object.entries(timeData).map(([time, count]) => ({
    time,
    count,
  }));

  // Point-in-polygon algorithm to check if hunt coordinates fall within area boundaries
  const isPointInPolygon = (point: [number, number], polygon: number[][]) => {
    const [lat, lng] = point;
    let inside = false;
    
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [lat1, lng1] = polygon[i];
      const [lat2, lng2] = polygon[j];
      
      if (((lat1 > lat) !== (lat2 > lat)) &&
          (lng < (lng2 - lng1) * (lat - lat1) / (lat2 - lat1) + lng1)) {
        inside = !inside;
      }
    }
    
    return inside;
  };

  // Hunting stand distribution (Såt) - coordinate-based mapping
  const standData = processedData.reduce((acc: any, hunt) => {
    let stand = 'Okänt såt';
    
    // First try to get area name from areaId (exclude property names)
    if (hunt.areaId && areaIdToName[hunt.areaId]) {
      const areaName = areaIdToName[hunt.areaId];
      // Only use if it's not the same as property name (to avoid showing "Bergvik" as a hunting area)
      if (areaName !== hunt.propertyName) {
        stand = areaName;
      }
    }
    
    // If still unknown and we have coordinates, check which hunting area contains this point
    if (stand === 'Okänt såt' && hunt.latitude && hunt.longitude) {
      const huntPoint: [number, number] = [hunt.latitude, hunt.longitude];
      
      // Check each hunting area to see if the hunt coordinates fall within its boundaries
      for (const area of allAreas) {
        // Skip the main property area (Bergvik) - we want specific hunting areas
        if (area.name === hunt.propertyName) continue;
        
        if (area.boundaryCoordinates && area.boundaryCoordinates.length > 0) {
          if (isPointInPolygon(huntPoint, area.boundaryCoordinates)) {
            stand = area.name;
            break; // Found the area, stop checking
          }
        }
      }
    }
    
    // If still unknown, try to extract meaningful location from hunt data
    if (stand === 'Okänt såt' && hunt.location && hunt.location.trim()) {
      const location = hunt.location.trim();
      // Check if location contains any of the known area names (excluding property name)
      const foundArea = allAreas.find((area: any) => 
        area.name !== hunt.propertyName && (
          location.toLowerCase().includes(area.name.toLowerCase()) ||
          area.name.toLowerCase().includes(location.toLowerCase())
        )
      );
      if (foundArea) {
        stand = foundArea.name;
      } else if (location !== hunt.propertyName) {
        // Use location only if it's not the property name
        stand = location;
      }
    }
    
    // Fallback to pass name (if it's meaningful)
    if (stand === 'Okänt såt' && hunt.pass && hunt.pass.trim()) {
      const passName = hunt.pass.trim();
      if (passName !== hunt.propertyName) {
        stand = passName;
      }
    }
    
    acc[stand] = (acc[stand] || 0) + 1;
    return acc;
  }, {});

  const standChartData = Object.entries(standData).map(([stand, count]) => ({
    stand,
    count,
  })).sort((a, b) => b.count - a.count);

  // Average shooting distance
  const averageDistance = processedData.filter(hunt => hunt.shootingDistance).reduce((acc, hunt) => {
    return acc + (hunt.shootingDistance || 0);
  }, 0) / processedData.filter(hunt => hunt.shootingDistance).length || 0;

  // Average weight
  const averageWeight = processedData.filter(hunt => hunt.weight).reduce((acc, hunt) => {
    return acc + (hunt.weight || 0);
  }, 0) / processedData.filter(hunt => hunt.weight).length || 0;

  if (huntsLoading || propertiesLoading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gray-50 p-6">
          <div className="text-center">Laddar statistik...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div 
        className="min-h-screen"
        style={{
          backgroundColor: '#f0eddf',
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        <div className="container mx-auto p-6 max-w-7xl">
          <BackButton text="Tillbaka till Jaktminnen" />
          
          {/* Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-charcoal mb-2">Jaktstatistik</h1>
            <p className="text-muted-foreground">
              Detaljerad analys av dina jakter och prestationer
            </p>
          </div>

          {/* Filters */}
          <Card className="mb-6 bg-white/95 backdrop-blur-sm shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Filter
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">År</label>
                  <Select value={selectedYear} onValueChange={setSelectedYear}>
                    <SelectTrigger>
                      <SelectValue placeholder="Välj år" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alla år</SelectItem>
                      {availableYears.map(year => (
                        <SelectItem key={year} value={year}>{year}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Jaktmark</label>
                  <Select value={selectedProperty} onValueChange={setSelectedProperty}>
                    <SelectTrigger>
                      <SelectValue placeholder="Välj jaktmark" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alla jaktmarker</SelectItem>
                      {properties.map(property => (
                        <SelectItem key={property.id} value={property.name}>
                          {property.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Art</label>
                  <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                    <SelectTrigger>
                      <SelectValue placeholder="Välj art" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Alla arter</SelectItem>
                      {[...new Set(hunts.map(hunt => hunt.species))].map(species => (
                        <SelectItem key={species} value={species}>
                          {species.charAt(0).toUpperCase() + species.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Target className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">Totalt antal jakter</p>
                    <p className="text-2xl font-bold text-charcoal">{totalHunts}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm text-gray-600">Träffprocent</p>
                    <p className="text-2xl font-bold text-charcoal">{successRate}%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Award className="h-8 w-8 text-yellow-600" />
                  <div>
                    <p className="text-sm text-gray-600">Unika arter</p>
                    <p className="text-2xl font-bold text-charcoal">{uniqueSpecies}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <MapPin className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">Jaktmarker</p>
                    <p className="text-2xl font-bold text-charcoal">{uniqueProperties}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <Tabs defaultValue="species" className="space-y-4">
            <TabsList className="grid w-full grid-cols-7 h-14 bg-gradient-to-r from-forest/10 to-orange-800/10 rounded-xl border border-orange-200 shadow-md">
              <TabsTrigger 
                value="species" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <TreePine className="w-4 h-4" />
                Arter
              </TabsTrigger>
              <TabsTrigger 
                value="monthly" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <Calendar className="w-4 h-4" />
                Månader
              </TabsTrigger>
              <TabsTrigger 
                value="properties" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <MapPin className="w-4 h-4" />
                Jaktmarker
              </TabsTrigger>
              <TabsTrigger 
                value="time" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <Clock className="w-4 h-4" />
                Tid på dagen
              </TabsTrigger>
              <TabsTrigger 
                value="stands" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <Target className="w-4 h-4" />
                Såt
              </TabsTrigger>
              <TabsTrigger 
                value="hunters" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <User className="w-4 h-4" />
                Jägare
              </TabsTrigger>
              <TabsTrigger 
                value="dogs" 
                className="data-[state=active]:bg-orange-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 hover:bg-orange-100 flex items-center gap-2 font-semibold text-sm"
              >
                <Dog className="w-4 h-4" />
                Hundar
              </TabsTrigger>
            </TabsList>

            <TabsContent value="species">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <CardTitle>Fördelning per art</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={speciesChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="species" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="monthly">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <CardTitle>Fördelning per månad</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="properties">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <CardTitle>Fördelning per jaktmark</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <PieChart>
                      <Pie
                        data={propertyChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ property, percent }) => `${property}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {propertyChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="time">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <CardTitle>Fördelning per tid på dagen</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center space-y-6">
                    {/* Clock Face */}
                    <svg width="320" height="320">
                      {/* Outer circle */}
                      <circle
                        cx="160"
                        cy="160"
                        r="140"
                        fill="white"
                        stroke="#e5e7eb"
                        strokeWidth="2"
                      />
                      
                      {/* Inner circle */}
                      <circle
                        cx="160"
                        cy="160"
                        r="8"
                        fill="#374151"
                      />
                      
                      {/* Hour markers and labels */}
                      {Array.from({ length: 12 }, (_, i) => {
                        const hour = i === 0 ? 12 : i; // 12, 1, 2, 3... 11
                        const angle = (i * 30) - 90; // 30 degrees per hour, start from 12 o'clock
                        const radian = (angle * Math.PI) / 180;
                        const x1 = 160 + Math.cos(radian) * 120;
                        const y1 = 160 + Math.sin(radian) * 120;
                        const x2 = 160 + Math.cos(radian) * (hour % 3 === 0 ? 100 : 110);
                        const y2 = 160 + Math.sin(radian) * (hour % 3 === 0 ? 100 : 110);
                        const textX = 160 + Math.cos(radian) * 130;
                        const textY = 160 + Math.sin(radian) * 130;
                        
                        return (
                          <g key={hour}>
                            {/* Hour marks */}
                            <line
                              x1={x1}
                              y1={y1}
                              x2={x2}
                              y2={y2}
                              stroke="#6b7280"
                              strokeWidth={hour % 3 === 0 ? "3" : "1"}
                            />
                            {/* Hour labels (3, 6, 9, 12) */}
                            {hour % 3 === 0 && (
                              <text
                                x={textX}
                                y={textY}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="text-sm font-semibold fill-gray-700"
                              >
                                {hour}
                              </text>
                            )}
                          </g>
                        );
                      })}
                      
                      {/* Hunt markers */}
                      {timeChartData.map((item, index) => {
                        const hour24 = parseInt(item.time.split(':')[0]);
                        const hour12 = hour24 % 12; // Convert 24h to 12h
                        const clockPosition = hour12 === 0 ? 12 : hour12; // 0 becomes 12
                        const angle = (clockPosition * 30) - 90; // 30 degrees per hour
                        const radian = (angle * Math.PI) / 180;
                        const markerX = 160 + Math.cos(radian) * 90;
                        const markerY = 160 + Math.sin(radian) * 90;
                        const maxCount = Math.max(...timeChartData.map(d => d.count));
                        const markerSize = Math.max(6, (item.count / maxCount) * 20);
                        
                        return (
                          <g key={`marker-${index}`}>
                            <circle
                              cx={markerX}
                              cy={markerY}
                              r={markerSize}
                              fill="#f59e0b"
                              stroke="#ffffff"
                              strokeWidth="2"
                              opacity="0.8"
                            />
                            <text
                              x={markerX}
                              y={markerY}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="text-xs font-bold fill-white"
                            >
                              {item.count}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    
                    {/* Legend */}
                    <div className="flex items-center justify-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-2">
                        <div className="w-4 h-4 rounded-full bg-amber-500 border-2 border-white"></div>
                        <span>Antal jakter</span>
                      </div>
                      <div className="text-xs">
                        Större cirklar = fler jakter
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="stands">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                <CardHeader>
                  <CardTitle>Fördelning per såt</CardTitle>
                </CardHeader>
                <CardContent>
                  {standChartData.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Target className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p>Inga såt-data tillgängliga</p>
                      <p className="text-sm mt-1">Jaktminnen behöver innehålla såt-information</p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={standChartData.slice(0, 10)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="stand" 
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#f97316" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hunters">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Hunter Leaderboard */}
                <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Jägartopplista
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {huntersLoading ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
                        <p className="text-gray-600 mt-2">Laddar topplista...</p>
                      </div>
                    ) : hunterLeaderboard.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <User className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Inga jägare registrerade än</p>
                        <p className="text-sm mt-1">Börja jaga för att delta i topplistan</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {hunterLeaderboard.filter((hunter: any) => hunter.huntCount > 0).slice(0, 5).map((hunter: any, index: number) => (
                          <div key={hunter.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-4">
                              <div className="flex-shrink-0">
                                <Badge 
                                  variant={index < 3 ? "default" : "secondary"} 
                                  className={`
                                    ${index === 0 ? "bg-yellow-500 text-white" : ""}
                                    ${index === 1 ? "bg-gray-400 text-white" : ""}
                                    ${index === 2 ? "bg-amber-600 text-white" : ""}
                                    font-bold min-w-[2rem] justify-center translate-y-0.5
                                  `}
                                >
                                  #{index + 1}
                                </Badge>
                              </div>
                              <div className="flex items-center space-x-3">
                                {hunter.profileImageUrl ? (
                                  <img 
                                    src={hunter.profileImageUrl} 
                                    alt="Profilbild"
                                    className="w-10 h-10 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                    <User className="w-5 h-5 text-orange-600" />
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-gray-900">
                                    {hunter.firstName && hunter.lastName 
                                      ? `${hunter.firstName} ${hunter.lastName}` 
                                      : hunter.username}
                                  </p>
                                  <div className="text-sm text-gray-600 flex gap-3">
                                    <span>{hunter.huntCount || 0} jakter</span>
                                    <span>{hunter.speciesCount || 0} arter</span>
                                    <span>{hunter.successRate || 0}% träff</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold text-orange-600">{hunter.points || 0}</p>
                              <p className="text-sm text-gray-500">poäng</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Hunter Statistics */}
                <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Jägarstatistik
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="text-center">
                        <p className="text-3xl font-bold text-orange-600">{hunterLeaderboard.length}</p>
                        <p className="text-sm text-gray-600">Registrerade jägare</p>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Mest poäng:</span>
                          <span className="font-semibold">
                            {hunterLeaderboard.length > 0 ? hunterLeaderboard[0]?.points || 0 : 0} p
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Genomsnitt poäng:</span>
                          <span className="font-semibold">
                            {hunterLeaderboard.length > 0 
                              ? Math.round(hunterLeaderboard.reduce((acc: number, hunter: any) => acc + (hunter.points || 0), 0) / hunterLeaderboard.length)
                              : 0} p
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Totala jakter:</span>
                          <span className="font-semibold">
                            {hunterLeaderboard.reduce((acc: number, hunter: any) => acc + Number(hunter.huntCount || 0), 0)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600">Unika arter:</span>
                          <span className="font-semibold">
                            {hunterLeaderboard.reduce((acc: number, hunter: any) => acc + (hunter.speciesCount || 0), 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="dogs">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Dog Leaderboard */}
                <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Dog className="h-5 w-5" />
                      Hundtopplista
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {dogsLoading ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
                        <p className="text-gray-600 mt-2">Laddar topplista...</p>
                      </div>
                    ) : dogLeaderboard.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <Dog className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>Inga hundar registrerade än</p>
                        <p className="text-sm mt-1">Registrera din hund i inställningar för att delta</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {dogLeaderboard.filter((dog: any) => dog.points > 0).slice(0, 5).map((dog: any, index: number) => (
                          <div key={dog.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                            <div className="flex items-center space-x-4">
                              <div className="flex-shrink-0">
                                <Badge 
                                  variant={index < 3 ? "default" : "secondary"} 
                                  className={`
                                    ${index === 0 ? "bg-yellow-500 text-white" : ""}
                                    ${index === 1 ? "bg-gray-400 text-white" : ""}
                                    ${index === 2 ? "bg-orange-600 text-white" : ""}
                                  `}
                                >
                                  #{index + 1}
                                </Badge>
                              </div>
                              <div>
                                <h4 className="font-semibold text-charcoal">{dog.name}</h4>
                                <p className="text-sm text-gray-600">
                                  {dog.breed} • {dog.age} år • Ägare: {dog.ownerName}
                                </p>
                                <p className="text-xs text-gray-500">
                                  Roll: {dog.role}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold text-orange-600">{dog.points}</p>
                              <p className="text-xs text-gray-500">poäng</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Dog Statistics */}
                <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
                  <CardHeader>
                    <CardTitle>Hundstatistik</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                          <p className="text-2xl font-bold text-blue-600">{dogLeaderboard.length}</p>
                          <p className="text-sm text-gray-600">Registrerade hundar</p>
                        </div>
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                          <p className="text-2xl font-bold text-green-600">
                            {dogLeaderboard.length > 0 ? Math.round(dogLeaderboard.reduce((acc: number, dog: any) => acc + dog.points, 0) / dogLeaderboard.length) : 0}
                          </p>
                          <p className="text-sm text-gray-600">Genomsnittliga poäng</p>
                        </div>
                      </div>
                      
                      {/* Top performer */}
                      {dogLeaderboard.length > 0 && (
                        <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                          <h4 className="font-semibold text-yellow-800 mb-2">🏆 Bästa prestanda</h4>
                          <p className="text-sm">
                            <span className="font-medium">{dogLeaderboard[0].name}</span> leder med {dogLeaderboard[0].points} poäng
                          </p>
                          <p className="text-xs text-gray-600 mt-1">
                            {dogLeaderboard[0].breed} • Ägare: {dogLeaderboard[0].ownerName}
                          </p>
                        </div>
                      )}

                      {/* Role distribution */}
                      {dogLeaderboard.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-charcoal mb-3">Fördelning per roll</h4>
                          <div className="space-y-2">
                            {Object.entries(
                              dogLeaderboard.reduce((acc: any, dog: any) => {
                                acc[dog.role] = (acc[dog.role] || 0) + 1;
                                return acc;
                              }, {})
                            ).map(([role, count]) => (
                              <div key={role} className="flex justify-between items-center">
                                <span className="text-sm capitalize">{role}</span>
                                <Badge variant="outline">{count as number} hundar</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          {/* Additional Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardHeader>
                <CardTitle>Genomsnittlig information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Skjutavstånd:</span>
                    <Badge variant="secondary">
                      {averageDistance > 0 ? `${Math.round(averageDistance)}m` : 'Ej tillgängligt'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Vikt:</span>
                    <Badge variant="secondary">
                      {averageWeight > 0 ? `${Math.round(averageWeight)}kg` : 'Ej tillgängligt'}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Lyckade jakter:</span>
                    <Badge variant="secondary">
                      {successfulHunts} av {totalHunts}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white/95 backdrop-blur-sm shadow-lg">
              <CardHeader>
                <CardTitle>Populära arter</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {speciesChartData.slice(0, 5).map((item, index) => (
                    <div key={item.species} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{index + 1}.</span>
                        <span className="text-sm">{item.species}</span>
                      </div>
                      <Badge variant="outline">{item.count} jakter</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}