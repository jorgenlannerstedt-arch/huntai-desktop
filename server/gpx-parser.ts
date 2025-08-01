import { parseString } from 'xml2js';

interface GPXTrackPoint {
  lat: number;
  lon: number;
}

interface GPXTrack {
  name: string;
  points: GPXTrackPoint[];
}

interface GPXWaypoint {
  name: string;
  lat: number;
  lon: number;
  description?: string;
  type?: 'hunting_stand' | 'pass' | 'boundary_marker' | 'sub_area' | 'gathering_place' | 'parking' | 'other';
  gpxType?: string; // Raw type from GPX file
}

interface WeHuntData {
  boundaries: GPXTrack[];
  stands: GPXWaypoint[];
  passes: GPXWaypoint[];
  subAreas: GPXWaypoint[];
  gatheringPlaces: GPXWaypoint[];
  parking: GPXWaypoint[];
  other: GPXWaypoint[];
}

interface GPXData {
  tracks: GPXTrack[];
  waypoints: GPXWaypoint[];
  name?: string;
  description?: string;
  weHuntData?: WeHuntData;
}

export async function parseGPXContent(gpxContent: string): Promise<GPXData> {
  return new Promise((resolve, reject) => {
    parseString(gpxContent, (err, result) => {
      if (err) {
        reject(new Error(`GPX parsing error: ${err.message}`));
        return;
      }

      try {
        const gpx = result.gpx;
        const tracks: GPXTrack[] = [];
        const waypoints: GPXWaypoint[] = [];
        
        // Parse metadata
        const metadata = gpx.metadata?.[0];
        const name = metadata?.name?.[0] || gpx.name?.[0] || 'Importerat område';
        const description = metadata?.desc?.[0] || gpx.desc?.[0];

        // Parse tracks (hunting area boundaries)
        if (gpx.trk && Array.isArray(gpx.trk)) {
          for (const track of gpx.trk) {
            const trackName = track.name?.[0] || 'Jaktområde';
            const points: GPXTrackPoint[] = [];

            if (track.trkseg && Array.isArray(track.trkseg)) {
              for (const segment of track.trkseg) {
                if (segment.trkpt && Array.isArray(segment.trkpt)) {
                  for (const point of segment.trkpt) {
                    const lat = parseFloat(point.$.lat);
                    const lon = parseFloat(point.$.lon);
                    
                    if (!isNaN(lat) && !isNaN(lon)) {
                      points.push({ lat, lon });
                    }
                  }
                }
              }
            }

            if (points.length > 0) {
              tracks.push({ name: trackName, points });
            }
          }
        }

        // Parse waypoints (hunting stands, passes, sub areas, gathering places)
        const nameCounter: {[key: string]: number} = {};
        
        if (gpx.wpt && Array.isArray(gpx.wpt)) {
          for (const waypoint of gpx.wpt) {
            const lat = parseFloat(waypoint.$.lat);
            const lon = parseFloat(waypoint.$.lon);
            
            if (!isNaN(lat) && !isNaN(lon)) {
              const originalName = waypoint.name?.[0] || 'Pass';
              const description = waypoint.desc?.[0] || waypoint.cmt?.[0];
              const gpxType = waypoint.type?.[0]; // Raw type from GPX
              const type = categorizeWaypoint(originalName, description, gpxType);

              // Handle duplicate names by adding a number suffix
              let name = originalName;
              if (nameCounter[originalName]) {
                nameCounter[originalName]++;
                name = `${originalName} ${nameCounter[originalName]}`;
              } else {
                nameCounter[originalName] = 1;
              }

              waypoints.push({
                name,
                lat,
                lon,
                description,
                type,
                gpxType
              });
            }
          }
        }

        // Categorize WeHunt data
        const weHuntData = categorizeWeHuntData(tracks, waypoints);

        resolve({
          tracks,
          waypoints,
          name,
          description,
          weHuntData
        });
      } catch (parseError) {
        reject(new Error(`Failed to parse GPX structure: ${parseError}`));
      }
    });
  });
}

export function validateGPXBoundary(points: GPXTrackPoint[]): boolean {
  // Check minimum points for a valid boundary
  if (points.length < 3) {
    return false;
  }

  // Check for reasonable coordinate ranges (Sweden approximately)
  for (const point of points) {
    if (point.lat < 55 || point.lat > 70 || point.lon < 10 || point.lon > 25) {
      // Allow some tolerance for neighboring countries
      if (point.lat < 50 || point.lat > 75 || point.lon < 5 || point.lon > 30) {
        return false;
      }
    }
  }

  return true;
}

export function convertGPXToHuntingArea(gpxData: GPXData, propertyId: number) {
  const areas = [];

  for (const track of gpxData.tracks) {
    if (!validateGPXBoundary(track.points)) {
      continue;
    }

    // Convert GPX points to hunting area boundary format
    const boundary = track.points.map(point => [point.lat, point.lon]);
    
    // Ensure polygon is closed
    const firstPoint = boundary[0];
    const lastPoint = boundary[boundary.length - 1];
    if (firstPoint[0] !== lastPoint[0] || firstPoint[1] !== lastPoint[1]) {
      boundary.push([firstPoint[0], firstPoint[1]]);
    }

    // Calculate center coordinates
    const lats = boundary.map(point => point[0]);
    const lngs = boundary.map(point => point[1]);
    const centerLatitude = (Math.max(...lats) + Math.min(...lats)) / 2;
    const centerLongitude = (Math.max(...lngs) + Math.min(...lngs)) / 2;

    // Determine WeHunt category based on track name and data
    let weHuntCategory = null;
    const lowerName = track.name.toLowerCase();
    const lowerDesc = (gpxData.description || '').toLowerCase();
    
    // More comprehensive WeHunt categorization
    if (lowerName.includes('gräns') || lowerName.includes('boundary') || 
        lowerName.includes('markgräns') || lowerName.includes('border') || 
        lowerName.includes('perimeter') || lowerName.includes('avgräns')) {
      weHuntCategory = 'boundaries';
    } else if (lowerName.includes('pass') || lowerName.includes('väg') || 
               lowerName.includes('stig') || lowerName.includes('led') ||
               lowerName.includes('körväg') || lowerName.includes('path') ||
               lowerName.includes('trail') || lowerName.includes('road') ||
               lowerName.includes('drev') || lowerName.includes('tippen') ||
               lowerName.includes('korridor') || lowerName.match(/^[a-z]\d+$/i) ||
               lowerName.match(/^v\d+$/i) || lowerName.match(/^s\d+$/i)) {
      weHuntCategory = 'passes';
    } else if (lowerName.includes('såt') || lowerName.includes('jaktområde') || 
               lowerName.includes('jakt') || lowerName.includes('hunt') ||
               lowerName.includes('område') || lowerName.includes('area') ||
               lowerName.includes('zon') || lowerName.includes('zone') ||
               lowerName.includes('dalen') || lowerName.includes('kärret') ||
               lowerName.includes('berget') || lowerName.includes('hage') ||
               lowerName.includes('udde') || lowerName.includes('ängen')) {
      weHuntCategory = 'stands';
    } else {
      // Default categorization based on track characteristics
      if (track.points.length > 40) {
        weHuntCategory = 'boundaries'; // Very long tracks are likely boundaries
      } else if (track.points.length > 15) {
        weHuntCategory = 'stands'; // Medium-long tracks are likely hunting areas/såtar
      } else {
        weHuntCategory = 'passes'; // Short tracks are likely paths/passes
      }
    }

    console.log(`Creating hunting area: ${track.name} with WeHunt category: ${weHuntCategory} (points: ${track.points.length})`);
    
    areas.push({
      name: track.name,
      description: `Importerat från WeHunt GPX - ${gpxData.name || ''}`.trim(),
      boundaryCoordinates: boundary,
      centerLatitude,
      centerLongitude,
      weHuntCategory,
      isActive: true
    });
  }

  return areas;
}

function categorizeWaypoint(name: string, description?: string, gpxType?: string): 'hunting_stand' | 'pass' | 'boundary_marker' | 'sub_area' | 'gathering_place' | 'parking' | 'other' {
  const lowerName = name.toLowerCase();
  const lowerDesc = description?.toLowerCase() || '';
  const lowerGpxType = gpxType?.toLowerCase() || '';
  
  // Check GPX type field first for specific categorization
  if (lowerGpxType === 'sub_area') {
    return 'sub_area';
  }
  
  if (lowerGpxType === 'gathering_place') {
    return 'gathering_place';
  }
  
  if (lowerGpxType === 'parking') {
    return 'parking';
  }
  
  // Check for parking patterns in name/description
  if (lowerName.includes('parking') || lowerName.includes('parkering') || lowerName.includes('bilplats') ||
      lowerDesc.includes('parking') || lowerDesc.includes('parkering') || lowerDesc.includes('bilplats') ||
      lowerName.includes('vägen') || lowerName.includes('gatan') || lowerName.includes('road')) {
    return 'parking';
  }
  
  // WeHunt specific patterns for hunting stands
  if (lowerName.includes('såt') || lowerName.includes('torn') || lowerName.includes('skytte') || 
      lowerName.includes('vänta') || lowerName.includes('post') || lowerName.includes('stand') ||
      lowerDesc.includes('såt') || lowerDesc.includes('torn') || lowerDesc.includes('skytte')) {
    return 'hunting_stand';
  }
  
  // WeHunt specific patterns for passes
  if (lowerName.includes('pass') || lowerName.includes('väg') || lowerName.includes('led') ||
      lowerName.includes('stig') || lowerName.includes('spår') || lowerName.includes('körväg') ||
      lowerDesc.includes('pass') || lowerDesc.includes('väg') || lowerDesc.includes('led')) {
    return 'pass';
  }
  
  // Boundary markers
  if (lowerName.includes('gräns') || lowerName.includes('markering') || lowerName.includes('hörn') ||
      lowerDesc.includes('gräns') || lowerDesc.includes('markering') || lowerDesc.includes('hörn')) {
    return 'boundary_marker';
  }
  
  return 'other';
}

function categorizeWeHuntData(tracks: GPXTrack[], waypoints: GPXWaypoint[]): WeHuntData {
  const boundaries: GPXTrack[] = [];
  const stands: GPXWaypoint[] = [];
  const passes: GPXWaypoint[] = [];
  const subAreas: GPXWaypoint[] = [];
  const gatheringPlaces: GPXWaypoint[] = [];
  const parking: GPXWaypoint[] = [];
  const other: GPXWaypoint[] = [];
  
  // Categorize tracks as boundaries (WeHunt typically exports area boundaries as tracks)
  for (const track of tracks) {
    const lowerName = track.name.toLowerCase();
    if (lowerName.includes('område') || lowerName.includes('gräns') || lowerName.includes('boundary') ||
        lowerName.includes('area') || track.points.length > 10) { // Assume tracks with many points are boundaries
      boundaries.push(track);
    }
  }
  
  // Categorize waypoints
  for (const waypoint of waypoints) {
    switch (waypoint.type) {
      case 'hunting_stand':
        stands.push(waypoint);
        break;
      case 'pass':
        passes.push(waypoint);
        break;
      case 'sub_area':
        subAreas.push(waypoint);
        break;
      case 'gathering_place':
        gatheringPlaces.push(waypoint);
        break;
      case 'parking':
        parking.push(waypoint);
        break;
      case 'boundary_marker':
      case 'other':
      default:
        other.push(waypoint);
        break;
    }
  }
  
  return {
    boundaries,
    stands,
    passes,
    subAreas,
    gatheringPlaces,
    parking,
    other
  };
}

export function extractHuntingStands(gpxData: GPXData): Array<{name: string, latitude: number, longitude: number, description?: string, standType?: string}> {
  const stands = [];
  
  for (const waypoint of gpxData.waypoints) {
    if (waypoint.type === 'hunting_stand') {
      stands.push({
        name: waypoint.name,
        latitude: waypoint.lat,
        longitude: waypoint.lon,
        description: waypoint.description,
        standType: determineStandType(waypoint.name, waypoint.description)
      });
    }
  }
  
  return stands;
}

export function extractWeHuntData(gpxData: GPXData) {
  if (!gpxData.weHuntData) {
    return {
      boundaries: [],
      stands: [],
      passes: [],
      subAreas: [],
      gatheringPlaces: [],
      parking: [],
      other: []
    };
  }
  
  return {
    boundaries: gpxData.weHuntData.boundaries.map(track => ({
      name: track.name,
      points: track.points,
      type: 'boundary'
    })),
    stands: gpxData.weHuntData.stands.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'hunting_stand'
    })),
    passes: gpxData.weHuntData.passes.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'pass'
    })),
    subAreas: gpxData.weHuntData.subAreas.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'sub_area'
    })),
    gatheringPlaces: gpxData.weHuntData.gatheringPlaces.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'gathering_place'
    })),
    parking: gpxData.weHuntData.parking.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'parking'
    })),
    other: gpxData.weHuntData.other.map(waypoint => ({
      name: waypoint.name,
      latitude: waypoint.lat,
      longitude: waypoint.lon,
      description: waypoint.description,
      type: 'other'
    }))
  };
}

function determineStandType(name: string, description?: string): string {
  const text = `${name} ${description || ''}`.toLowerCase();
  
  if (text.includes('torn') || text.includes('tower')) return 'tower';
  if (text.includes('mark') || text.includes('ground')) return 'ground';
  if (text.includes('upphöjd') || text.includes('elevated')) return 'elevated';
  if (text.includes('stege') || text.includes('ladder')) return 'ladder';
  
  return 'tower'; // Default to tower
}