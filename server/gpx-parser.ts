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
}

interface GPXData {
  tracks: GPXTrack[];
  waypoints: GPXWaypoint[];
  name?: string;
  description?: string;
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

        // Parse waypoints (hunting stands, passes)
        if (gpx.wpt && Array.isArray(gpx.wpt)) {
          for (const waypoint of gpx.wpt) {
            const lat = parseFloat(waypoint.$.lat);
            const lon = parseFloat(waypoint.$.lon);
            
            if (!isNaN(lat) && !isNaN(lon)) {
              waypoints.push({
                name: waypoint.name?.[0] || 'Pass',
                lat,
                lon,
                description: waypoint.desc?.[0] || waypoint.cmt?.[0]
              });
            }
          }
        }

        resolve({
          tracks,
          waypoints,
          name,
          description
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

    areas.push({
      name: track.name,
      description: `Importerat från WeHunt GPX - ${gpxData.name || ''}`.trim(),
      boundaryCoordinates: boundary,
      centerLatitude,
      centerLongitude,
      isActive: true
    });
  }

  return areas;
}

export function extractHuntingStands(gpxData: GPXData): Array<{name: string, latitude: number, longitude: number, description?: string, standType?: string}> {
  return gpxData.waypoints.map(waypoint => ({
    name: waypoint.name,
    latitude: waypoint.lat,
    longitude: waypoint.lon,
    description: waypoint.description,
    standType: determineStandType(waypoint.name, waypoint.description)
  }));
}

function determineStandType(name: string, description?: string): string {
  const text = `${name} ${description || ''}`.toLowerCase();
  
  if (text.includes('torn') || text.includes('tower')) return 'tower';
  if (text.includes('mark') || text.includes('ground')) return 'ground';
  if (text.includes('upphöjd') || text.includes('elevated')) return 'elevated';
  if (text.includes('stege') || text.includes('ladder')) return 'ladder';
  
  return 'tower'; // Default to tower
}