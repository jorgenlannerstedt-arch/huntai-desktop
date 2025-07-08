import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { Calendar, Target, TrendingUp, Award, MapPin, Clock, Users, BarChart3 } from "lucide-react";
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
  }));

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

  // Time distribution
  const timeData = processedData.reduce((acc: any, hunt) => {
    if (hunt.huntTime) {
      const hour = parseInt(hunt.huntTime.split(':')[0]);
      const timeSlot = hour < 12 ? 'Morgon' : hour < 18 ? 'Eftermiddag' : 'Kväll';
      acc[timeSlot] = (acc[timeSlot] || 0) + 1;
    }
    return acc;
  }, {});

  const timeChartData = Object.entries(timeData).map(([time, count]) => ({
    time,
    count,
  }));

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
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="species">Arter</TabsTrigger>
              <TabsTrigger value="monthly">Månader</TabsTrigger>
              <TabsTrigger value="properties">Jaktmarker</TabsTrigger>
              <TabsTrigger value="time">Tid på dagen</TabsTrigger>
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
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={timeChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#f59e0b" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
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