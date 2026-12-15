import axios from 'axios';
import { ICoordinates } from '@packleader/shared';

const DEFAULT_GEOAPIFY_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY || '';
const GEOAPIFY_STORAGE_KEY = 'packleader_geoapify_api_key';

export function getActiveGeoapifyKey(): string {
  try {
    const userOverride = localStorage.getItem(GEOAPIFY_STORAGE_KEY);
    if (userOverride && userOverride.trim()) return userOverride.trim();
  } catch {
    // ignore
  }
  return DEFAULT_GEOAPIFY_KEY;
}

export function saveGeoapifyKey(key: string): void {
  try {
    localStorage.setItem(GEOAPIFY_STORAGE_KEY, key.trim());
  } catch {
    // ignore
  }
}

export function getGeoapifyTileUrl(style: 'google' | 'dark'): string {
  const apiKey = getActiveGeoapifyKey();
  if (!apiKey) {
    return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  }
  const mapStyle = style === 'google' ? 'osm-bright' : 'dark-matter-purple-roads';
  return `https://maps.geoapify.com/v1/tile/${mapStyle}/{z}/{x}/{y}.png?apiKey=${apiKey}`;
}

export function getGeoapifyAttribution(): string {
  const apiKey = getActiveGeoapifyKey();
  if (!apiKey) {
    return '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors';
  }
  return 'Powered by <a href="https://www.geoapify.com/" target="_blank">Geoapify</a> | &copy; OpenStreetMap';
}

export function getGeoapifyTileLayerOptions(style: 'google' | 'dark'): {
  attribution: string;
  maxZoom: number;
  className?: string;
} {
  const hasKey = Boolean(getActiveGeoapifyKey());
  return {
    attribution: getGeoapifyAttribution(),
    maxZoom: 19,
    ...(!hasKey && style === 'dark' ? { className: 'pl-osm-dark-tiles' } : {}),
  };
}

export interface GeoapifyCityPlace {
  id: string;
  name: string;
  state: string;
  formatted: string;
  coordinates: ICoordinates;
}

export async function autocompletePlacesGeoapify(query: string): Promise<GeoapifyCityPlace[]> {
  const apiKey = getActiveGeoapifyKey();
  if (!apiKey || query.trim().length < 2) return [];

  try {
    const res = await axios.get('https://api.geoapify.com/v1/geocode/autocomplete', {
      params: {
        text: query.trim(),
        type: 'city',
        filter: 'countrycode:in',
        limit: 5,
        apiKey,
      },
      timeout: 5000,
    });

    const features = res.data?.features || [];
    return features.map((f: any, idx: number) => {
      const p = f.properties || {};
      const city = p.city || p.state_district || p.name || p.formatted?.split(',')[0] || query;
      return {
        id: `geo-${p.place_id || idx}`,
        name: city,
        state: p.state || p.country || 'India',
        formatted: p.formatted || city,
        coordinates: {
          latitude: Number(p.lat),
          longitude: Number(p.lon),
        },
      };
    });
  } catch {
    return [];
  }
}

export interface GeoapifyIpLocation {
  latitude: number;
  longitude: number;
  city: string;
}

export async function fetchCurrentLocationGeoapify(): Promise<GeoapifyIpLocation | null> {
  const apiKey = getActiveGeoapifyKey();
  if (!apiKey) return null;

  try {
    const res = await axios.get('https://api.geoapify.com/v1/ipinfo', {
      params: { apiKey },
      timeout: 5000,
    });
    const loc = res.data?.location;
    if (loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
      return {
        latitude: loc.latitude,
        longitude: loc.longitude,
        city: res.data?.city?.name || 'Kolkata',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export interface GeoapifyRouteResult {
  distanceKm: number;
  durationMinutes: number;
  coordinates: ICoordinates[];
}

function downsampleCoordinates(rawPairs: number[][], maxPoints = 220): ICoordinates[] {
  if (rawPairs.length <= maxPoints) {
    return rawPairs.map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  }
  const step = Math.ceil(rawPairs.length / maxPoints);
  const result: ICoordinates[] = [];
  for (let i = 0; i < rawPairs.length; i += step) {
    const [lon, lat] = rawPairs[i];
    result.push({ latitude: lat, longitude: lon });
  }
  const last = rawPairs[rawPairs.length - 1];
  result.push({ latitude: last[1], longitude: last[0] });
  return result;
}

export async function fetchGeoapifyRoute(
  origin: ICoordinates,
  destination: ICoordinates,
  vehicleType: 'bike' | 'car',
  routeType: 'balanced' | 'short' = 'balanced'
): Promise<GeoapifyRouteResult | null> {
  const apiKey = getActiveGeoapifyKey();
  if (!apiKey) return null;

  try {
    const mode = vehicleType === 'bike' ? 'motorcycle' : 'drive';
    const res = await axios.get('https://api.geoapify.com/v1/routing', {
      params: {
        waypoints: `${origin.latitude},${origin.longitude}|${destination.latitude},${destination.longitude}`,
        mode,
        type: routeType,
        apiKey,
      },
      timeout: 8000,
    });

    const feature = res.data?.features?.[0];
    if (!feature) return null;

    const props = feature.properties || {};
    const distanceKm = Math.round((props.distance || 0) / 1000);
    const durationMinutes = Math.round((props.time || 0) / 60);

    let rawPairs: number[][] = [];
    if (feature.geometry?.type === 'MultiLineString') {
      rawPairs = feature.geometry.coordinates.flat();
    } else if (feature.geometry?.type === 'LineString') {
      rawPairs = feature.geometry.coordinates;
    }

    if (rawPairs.length < 2) return null;

    return {
      distanceKm,
      durationMinutes,
      coordinates: downsampleCoordinates(rawPairs, 220),
    };
  } catch {
    return null;
  }
}
