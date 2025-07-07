import { useState } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Calendar, Clock, Edit3, Plus, BarChart3, UserPlus } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import PropertyFullscreenLayout from "@/components/property-fullscreen-layout";
import { SPECIES_CATEGORIES } from "@shared/schema";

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

export default function PropertyDetail() {
  const [, params] = useRoute("/property/:id");
  const [selectedSpecies, setSelectedSpecies] = useState("all");
  const [statisticsSpeciesFilter, setStatisticsSpeciesFilter] = useState("all");

  const { data: property, isLoading } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    queryFn: () => fetch(`/api/properties/${params?.id}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!params?.id
  });

  const { data: hunts = [] } = useQuery<Hunt[]>({
    queryKey: ['/api/properties', params?.id, 'hunts'],
    queryFn: () => fetch(`/api/properties/${params?.id}/hunts`).then(res => res.json()),
    enabled: !!params?.id
  });

  const { data: huntingStands = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => res.json()),
    enabled: !!params?.id
  });

  const { data: members = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'members'],
    queryFn: () => fetch(`/api/properties/${params?.id}/members`).then(res => res.json()),
    enabled: !!params?.id
  });

  const { data: passStatistics = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'pass-statistics'],
    queryFn: () => fetch(`/api/properties/${params?.id}/pass-statistics`).then(res => res.json()),
    enabled: !!params?.id
  });

  const getSpeciesDisplayName = (species: string) => {
    return species.charAt(0).toUpperCase() + species.slice(1);
  };

  if (isLoading || !property) {
    return <div className="flex items-center justify-center h-screen">Laddar...</div>;
  }

  return (
    <PropertyFullscreenLayout
      property={property}
      title="Jaktmark"
      hunts={hunts}
      huntingStands={huntingStands}
    >
      {/* Property Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <div className="flex items-center gap-2">
              <span>Markinfo</span>
              <Button
                variant="ghost"
                size="sm"
                className="p-1"
              >
                <Edit3 className="h-4 w-4" />
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{property.memberCount || 0} medlemmar</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>Skapad {new Date(property.createdAt).toLocaleDateString('sv-SE')}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Species Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Artfilter</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Välj art" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla arter</SelectItem>
              
              {/* Klövvilt section */}
              <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50">
                Klövvilt
              </div>
              {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                <SelectItem key={species} value={species}>
                  {getSpeciesDisplayName(species)}
                </SelectItem>
              ))}
              
              {/* Småvilt section */}
              <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                Småvilt
              </div>
              {SPECIES_CATEGORIES.SMÅVILT.map((species) => (
                <SelectItem key={species} value={species}>
                  {getSpeciesDisplayName(species)}
                </SelectItem>
              ))}
              
              {/* Rovdjur section */}
              <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                Rovdjur
              </div>
              {SPECIES_CATEGORIES.ROVDJUR.map((species) => (
                <SelectItem key={species} value={species}>
                  {getSpeciesDisplayName(species)}
                </SelectItem>
              ))}
              
              {/* Fågel section */}
              <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 bg-gray-50 mt-1">
                Fågel
              </div>
              {SPECIES_CATEGORIES.FÅGEL.map((species) => (
                <SelectItem key={species} value={species}>
                  {getSpeciesDisplayName(species)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Statistik
            </CardTitle>
            <Select value={statisticsSpeciesFilter} onValueChange={setStatisticsSpeciesFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla arter</SelectItem>
                {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                  <SelectItem key={species} value={species}>
                    {getSpeciesDisplayName(species)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {passStatistics.length > 0 ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={passStatistics}>
                  <XAxis dataKey="passName" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f97316" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Ingen statistik tillgänglig</p>
          )}
        </CardContent>
      </Card>

      {/* Team Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Hantera jaktlag för denna mark</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Medlemmar ({members.length})</span>
            <Button size="sm" variant="outline">
              <UserPlus className="h-4 w-4 mr-2" />
              Bjud in
            </Button>
          </div>
          
          <div className="space-y-2">
            {members.map((member: any) => (
              <div key={member.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <div>
                  <p className="text-sm font-medium">{member.user?.username || 'Okänd'}</p>
                  <p className="text-xs text-gray-500">{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Hunting Stands */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Jaktpass ({huntingStands.length})</CardTitle>
            <Button size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Nytt pass
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {huntingStands.slice(0, 5).map((stand: any) => (
              <div key={stand.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                <span className="text-sm">{stand.name}</span>
                <Button variant="ghost" size="sm">
                  <Edit3 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {huntingStands.length > 5 && (
              <p className="text-xs text-gray-500 text-center">
                +{huntingStands.length - 5} fler pass
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </PropertyFullscreenLayout>
  );
}