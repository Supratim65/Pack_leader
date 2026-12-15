import { HaltType, ICoordinates, ISelectedRouteSummary, ITripHalt } from '@packleader/shared';

export interface CitySuggestion {
  id: string;
  name: string;
  state: string;
  aliases: string[];
  coordinates: ICoordinates;
  tagline: string;
}

export interface PresetRouteBundle {
  id: string;
  originId: string;
  destinationId: string;
  route: ISelectedRouteSummary;
  suggestedHalts: ITripHalt[];
  offlinePackId: string;
  offlineSizeMb: number;
  offlineWaypointsCount: number;
  terrainNote: string;
}

export const CITIES: CitySuggestion[] = [
  {
    id: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    aliases: ['kolkata', 'calcutta', 'kol', 'wb'],
    coordinates: { latitude: 22.5726, longitude: 88.3639 },
    tagline: 'Starting Hub • Vidyasagar Setu / Dankuni Toll',
  },
  {
    id: 'himachal',
    name: 'Himachal Pradesh (Manali)',
    state: 'Himachal Pradesh',
    aliases: ['himachal', 'himachal pradesh', 'manali', 'hp', 'kullu', 'shimla'],
    coordinates: { latitude: 32.2432, longitude: 77.1892 },
    tagline: 'Himalayan Ride Destination • Mall Road / Atal Tunnel Gateway',
  },
  {
    id: 'benaras',
    name: 'Benaras (Varanasi)',
    state: 'Uttar Pradesh',
    aliases: ['benaras', 'varanasi', 'banaras', 'kashi', 'ben', 'var'],
    coordinates: { latitude: 25.3176, longitude: 82.9739 },
    tagline: 'Heritage Destination • Assi Ghat & Dashashwamedh',
  },
  {
    id: 'shimla',
    name: 'Shimla',
    state: 'Himachal Pradesh',
    aliases: ['shimla', 'simla', 'himachal'],
    coordinates: { latitude: 31.1048, longitude: 77.1734 },
    tagline: 'Queen of Hills • NH5 Ridge Corridor',
  },
  {
    id: 'asansol',
    name: 'Asansol',
    state: 'West Bengal',
    aliases: ['asansol', 'durgapur', 'bardhaman'],
    coordinates: { latitude: 23.6889, longitude: 86.9661 },
    tagline: 'NH19 Industrial & Refueling Hub',
  },
  {
    id: 'dhanbad',
    name: 'Dhanbad',
    state: 'Jharkhand',
    aliases: ['dhanbad', 'topchanchi'],
    coordinates: { latitude: 23.7957, longitude: 86.4304 },
    tagline: 'Grand Trunk Corridor • Parasnath Foothills',
  },
  {
    id: 'bodhgaya',
    name: 'Bodh Gaya',
    state: 'Bihar',
    aliases: ['bodh gaya', 'gaya', 'bodhgaya'],
    coordinates: { latitude: 24.6961, longitude: 84.9870 },
    tagline: 'Scenic Heritage Stopover',
  },
  {
    id: 'patna',
    name: 'Patna',
    state: 'Bihar',
    aliases: ['patna', 'bihar'],
    coordinates: { latitude: 25.5941, longitude: 85.1376 },
    tagline: 'Ganga Riverbank Junction',
  },
  {
    id: 'prayagraj',
    name: 'Prayagraj',
    state: 'Uttar Pradesh',
    aliases: ['prayagraj', 'allahabad'],
    coordinates: { latitude: 25.4358, longitude: 81.8463 },
    tagline: 'Sangam Expressway Corridor',
  },
  {
    id: 'agra',
    name: 'Agra',
    state: 'Uttar Pradesh',
    aliases: ['agra', 'taj'],
    coordinates: { latitude: 27.1767, longitude: 78.0081 },
    tagline: 'Yamuna Expressway Gateway',
  },
  {
    id: 'delhi',
    name: 'New Delhi',
    state: 'Delhi NCR',
    aliases: ['delhi', 'new delhi', 'ncr'],
    coordinates: { latitude: 28.6139, longitude: 77.2090 },
    tagline: 'Northern Plains Hub • NH44',
  },
  {
    id: 'chandigarh',
    name: 'Chandigarh',
    state: 'Chandigarh / Punjab',
    aliases: ['chandigarh', 'panchkula'],
    coordinates: { latitude: 30.7333, longitude: 76.7794 },
    tagline: 'Himalayan Foothills Staging Point',
  },
  {
    id: 'darjeeling',
    name: 'Darjeeling',
    state: 'West Bengal',
    aliases: ['darjeeling', 'siliguri', 'kurseong'],
    coordinates: { latitude: 27.0410, longitude: 88.2663 },
    tagline: 'Eastern Himalaya Tea Hills',
  },
  {
    id: 'puri',
    name: 'Puri',
    state: 'Odisha',
    aliases: ['puri', 'konark', 'bhubaneswar'],
    coordinates: { latitude: 19.8135, longitude: 85.8312 },
    tagline: 'Coastal Highway Run',
  },
];

export const PRESET_ROUTE_BUNDLES: PresetRouteBundle[] = [
  // 1A. Kolkata -> Himachal Pradesh (Express NH19 & NH44 Bike Corridor)
  {
    id: 'kol-hp-express',
    originId: 'kolkata',
    destinationId: 'himachal',
    offlinePackId: 'offline-bike-kol-himachal',
    offlineSizeMb: 42.8,
    offlineWaypointsCount: 284,
    terrainNote: 'Plains Highway (NH19/NH44) ➔ Himalayan Switchbacks (NH21/NH3)',
    route: {
      routeId: 'kol-hp-express',
      name: 'NH19 Grand Trunk & Himalayan Express (Recommended)',
      highways: 'NH19 ➔ NH44 ➔ NH205 ➔ NH3',
      viaCities: [
        'Kolkata',
        'Bardhaman',
        'Asansol',
        'Dhanbad',
        'Sasaram',
        'Varanasi (Benaras)',
        'Prayagraj',
        'Kanpur',
        'Agra',
        'New Delhi',
        'Chandigarh',
        'Bilaspur',
        'Mandi',
        'Kullu',
        'Manali (Himachal)',
      ],
      distanceKm: 1915,
      durationMinutes: 1950, // 32h 30m ride time
      tag: 'Fastest & Best Highway',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 }, // Kolkata
        { latitude: 23.2324, longitude: 87.8615 }, // Bardhaman
        { latitude: 23.6889, longitude: 86.9661 }, // Asansol
        { latitude: 23.7957, longitude: 86.4304 }, // Dhanbad
        { latitude: 24.9502, longitude: 84.0167 }, // Sasaram
        { latitude: 25.3176, longitude: 82.9739 }, // Varanasi
        { latitude: 25.4358, longitude: 81.8463 }, // Prayagraj
        { latitude: 26.4499, longitude: 80.3319 }, // Kanpur
        { latitude: 27.1767, longitude: 78.0081 }, // Agra
        { latitude: 28.6139, longitude: 77.2090 }, // Delhi
        { latitude: 30.7333, longitude: 76.7794 }, // Chandigarh
        { latitude: 31.3292, longitude: 76.7628 }, // Bilaspur
        { latitude: 31.7087, longitude: 76.9320 }, // Mandi
        { latitude: 31.9579, longitude: 77.1095 }, // Kullu
        { latitude: 32.2432, longitude: 77.1892 }, // Manali
      ],
    },
    suggestedHalts: [
      {
        id: 'h-hp-1',
        name: 'Asansol Rider Fuel & Check',
        type: 'fuel',
        latitude: 23.6889,
        longitude: 86.9661,
        estimatedStopMins: 20,
        notes: 'Full tank top-up + chain lube check before Jharkhand stretch',
      },
      {
        id: 'h-hp-2',
        name: 'Sasaram Grand Trunk Dhaba',
        type: 'lunch',
        latitude: 24.9502,
        longitude: 84.0167,
        estimatedStopMins: 45,
        notes: 'Highway lunch break with secure bike parking',
      },
      {
        id: 'h-hp-3',
        name: 'Varanasi Ganga Riverside Stay',
        type: 'night_halt',
        latitude: 25.3176,
        longitude: 82.9739,
        estimatedStopMins: 480,
        notes: 'Night Halt #1 • Rest after Day 1 plains run',
      },
      {
        id: 'h-hp-4',
        name: 'Yamuna Expressway Rider Café, Agra',
        type: 'tea',
        latitude: 27.1767,
        longitude: 78.0081,
        estimatedStopMins: 30,
        notes: 'Hydration & tyre pressure inspection',
      },
      {
        id: 'h-hp-5',
        name: 'Chandigarh Foothills Basecamp',
        type: 'night_halt',
        latitude: 30.7333,
        longitude: 76.7794,
        estimatedStopMins: 480,
        notes: 'Night Halt #2 • Pre-mountain gear briefing',
      },
      {
        id: 'h-hp-6',
        name: 'Pandoh Dam & Beas Valley Overlook',
        type: 'scenic',
        latitude: 31.6710,
        longitude: 77.0580,
        estimatedStopMins: 25,
        notes: 'Scenic group photo point along Beas River gorge',
      },
    ],
  },
  // 1B. Kolkata -> Himachal Pradesh (Scenic Himalayan Foothills Route)
  {
    id: 'kol-hp-scenic',
    originId: 'kolkata',
    destinationId: 'himachal',
    offlinePackId: 'offline-bike-kol-himachal',
    offlineSizeMb: 42.8,
    offlineWaypointsCount: 284,
    terrainNote: 'Scenic Ganga Plains ➔ Rishikesh & Shimla Mountain Curves',
    route: {
      routeId: 'kol-hp-scenic',
      name: 'Scenic Foothills Route via Rishikesh & Shimla',
      highways: 'NH19 ➔ NH27 ➔ NH307 ➔ NH5',
      viaCities: [
        'Kolkata',
        'Durgapur',
        'Patna',
        'Lucknow',
        'Bareilly',
        'Haridwar',
        'Rishikesh',
        'Shimla',
        'Mandi',
        'Manali (Himachal)',
      ],
      distanceKm: 1985,
      durationMinutes: 2110, // 35h 10m
      tag: 'Scenic Mountain Curves',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 }, // Kolkata
        { latitude: 23.5204, longitude: 87.3119 }, // Durgapur
        { latitude: 25.5941, longitude: 85.1376 }, // Patna
        { latitude: 26.8467, longitude: 80.9462 }, // Lucknow
        { latitude: 28.3670, longitude: 79.4304 }, // Bareilly
        { latitude: 29.9457, longitude: 78.1642 }, // Haridwar
        { latitude: 30.0869, longitude: 78.2676 }, // Rishikesh
        { latitude: 31.1048, longitude: 77.1734 }, // Shimla
        { latitude: 31.7087, longitude: 76.9320 }, // Mandi
        { latitude: 32.2432, longitude: 77.1892 }, // Manali
      ],
    },
    suggestedHalts: [
      {
        id: 'h-hps-1',
        name: 'Patna Ganga Bridge Fuel Stop',
        type: 'fuel',
        latitude: 25.5941,
        longitude: 85.1376,
        estimatedStopMins: 20,
        notes: 'Refuel and convoy regroup',
      },
      {
        id: 'h-hps-2',
        name: 'Lucknow Awadhi Highway Kitchen',
        type: 'lunch',
        latitude: 26.8467,
        longitude: 80.9462,
        estimatedStopMins: 50,
        notes: 'Team lunch stop',
      },
      {
        id: 'h-hps-3',
        name: 'Rishikesh Riverside Rider Camp',
        type: 'night_halt',
        latitude: 30.0869,
        longitude: 78.2676,
        estimatedStopMins: 480,
        notes: 'Night Halt beside Ganga rapids before Shimla climb',
      },
      {
        id: 'h-hps-4',
        name: 'Shimla Ridge Pine Viewpoint',
        type: 'scenic',
        latitude: 31.1048,
        longitude: 77.1734,
        estimatedStopMins: 30,
        notes: 'Panoramic Himalayan ridge halt',
      },
    ],
  },

  // 2A. Kolkata -> Benaras (Fastest NH19 Grand Trunk Bike Route)
  {
    id: 'kol-ben-express',
    originId: 'kolkata',
    destinationId: 'benaras',
    offlinePackId: 'offline-bike-kol-benaras',
    offlineSizeMb: 18.4,
    offlineWaypointsCount: 112,
    terrainNote: '6-Lane NH19 Grand Trunk Bike Corridor • Smooth Tarmac',
    route: {
      routeId: 'kol-ben-express',
      name: 'NH19 Grand Trunk Express (Fastest Bike Route)',
      highways: 'NH19 (Asian Highway 1)',
      viaCities: [
        'Kolkata (Dankuni)',
        'Bardhaman',
        'Durgapur',
        'Asansol',
        'Dhanbad',
        'Barhi',
        'Sasaram',
        'Mohania',
        'Mughalsarai',
        'Benaras (Varanasi)',
      ],
      distanceKm: 685,
      durationMinutes: 700, // 11h 40m
      tag: 'Fastest & Safest',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 }, // Kolkata
        { latitude: 22.6716, longitude: 88.3037 }, // Dankuni
        { latitude: 23.2324, longitude: 87.8615 }, // Bardhaman
        { latitude: 23.5204, longitude: 87.3119 }, // Durgapur
        { latitude: 23.6889, longitude: 86.9661 }, // Asansol
        { latitude: 23.7957, longitude: 86.4304 }, // Dhanbad
        { latitude: 24.2961, longitude: 85.4150 }, // Barhi
        { latitude: 24.9502, longitude: 84.0167 }, // Sasaram
        { latitude: 25.1741, longitude: 83.6238 }, // Mohania
        { latitude: 25.2820, longitude: 83.1160 }, // Mughalsarai
        { latitude: 25.3176, longitude: 82.9739 }, // Benaras
      ],
    },
    suggestedHalts: [
      {
        id: 'h-ben-1',
        name: 'Shaktigarh Highway Tea & Langcha Stop',
        type: 'tea',
        latitude: 23.2045,
        longitude: 87.9332,
        estimatedStopMins: 20,
        notes: 'Classic Bengal rider breakfast & tea point',
      },
      {
        id: 'h-ben-2',
        name: 'Asansol / Topchanchi Fuel & Scenic Lake',
        type: 'fuel',
        latitude: 23.9041,
        longitude: 86.1955,
        estimatedStopMins: 25,
        notes: 'Refuel bikes + quick Parasnath hills overlook',
      },
      {
        id: 'h-ben-3',
        name: 'Sasaram Grand Trunk Dhaba Lunch',
        type: 'lunch',
        latitude: 24.9502,
        longitude: 84.0167,
        estimatedStopMins: 45,
        notes: 'Midway lunch stop with shaded bike bay',
      },
      {
        id: 'h-ben-4',
        name: 'Sone River Bridge Scenic Viewpoint',
        type: 'scenic',
        latitude: 24.9182,
        longitude: 84.1815,
        estimatedStopMins: 15,
        notes: 'Group photo on the Sone bridge corridor',
      },
      {
        id: 'h-ben-5',
        name: 'Assi Ghat Rider Hostel, Benaras',
        type: 'night_halt',
        latitude: 25.2896,
        longitude: 83.0067,
        estimatedStopMins: 480,
        notes: 'Night Halt & evening Ganga Aarti parking zone',
      },
    ],
  },
  // 2B. Kolkata -> Benaras (Scenic Chota Nagpur & Bodh Gaya Route)
  {
    id: 'kol-ben-scenic',
    originId: 'kolkata',
    destinationId: 'benaras',
    offlinePackId: 'offline-bike-kol-benaras',
    offlineSizeMb: 18.4,
    offlineWaypointsCount: 112,
    terrainNote: 'Forest Curves & Buddhist Heritage Circuit via Bodh Gaya',
    route: {
      routeId: 'kol-ben-scenic',
      name: 'Scenic Forest & Heritage Route via Bodh Gaya',
      highways: 'NH16 ➔ NH14 ➔ NH22 ➔ NH19',
      viaCities: [
        'Kolkata',
        'Kharagpur',
        'Bankura',
        'Purulia',
        'Ranchi',
        'Hazaribagh',
        'Bodh Gaya',
        'Sasaram',
        'Benaras (Varanasi)',
      ],
      distanceKm: 742,
      durationMinutes: 795, // 13h 15m
      tag: 'Scenic Rider Choice',
      coordinates: [
        { latitude: 22.5726, longitude: 88.3639 }, // Kolkata
        { latitude: 22.3460, longitude: 87.2320 }, // Kharagpur
        { latitude: 23.2313, longitude: 87.0784 }, // Bankura
        { latitude: 23.3322, longitude: 86.3616 }, // Purulia
        { latitude: 23.3441, longitude: 85.3096 }, // Ranchi
        { latitude: 23.9925, longitude: 85.3637 }, // Hazaribagh
        { latitude: 24.6961, longitude: 84.9870 }, // Bodh Gaya
        { latitude: 24.9502, longitude: 84.0167 }, // Sasaram
        { latitude: 25.3176, longitude: 82.9739 }, // Benaras
      ],
    },
    suggestedHalts: [
      {
        id: 'h-bens-1',
        name: 'Ayodhya Hills Forest Viewpoint (Purulia)',
        type: 'scenic',
        latitude: 23.2100,
        longitude: 86.1100,
        estimatedStopMins: 25,
        notes: 'Winding forest ghats & scenic photo point',
      },
      {
        id: 'h-bens-2',
        name: 'Ranchi Ring Road Fuel & Breakfast',
        type: 'fuel',
        latitude: 23.3441,
        longitude: 85.3096,
        estimatedStopMins: 30,
        notes: 'Fuel refill + tyre check',
      },
      {
        id: 'h-bens-3',
        name: 'Bodh Gaya Heritage Lunch Stop',
        type: 'lunch',
        latitude: 24.6961,
        longitude: 84.9870,
        estimatedStopMins: 50,
        notes: 'Lunch near Mahabodhi complex',
      },
      {
        id: 'h-bens-4',
        name: 'Dashashwamedh Heritage Stay, Benaras',
        type: 'night_halt',
        latitude: 25.3067,
        longitude: 83.0103,
        estimatedStopMins: 480,
        notes: 'Final Night Halt in Varanasi',
      },
    ],
  },
];

export interface OfflineBikeMapPack {
  id: string;
  title: string;
  originName: string;
  destinationName: string;
  distanceKm: number;
  sizeMb: number;
  checkpointsCount: number;
  highways: string;
  coordinates: ICoordinates[];
  downloadedAt?: string;
}

export const OFFLINE_BIKE_MAP_PACKS: OfflineBikeMapPack[] = [
  {
    id: 'offline-bike-kol-himachal',
    title: 'Kolkata ➔ Himachal Pradesh (Bike Corridor)',
    originName: 'Kolkata',
    destinationName: 'Himachal Pradesh (Manali)',
    distanceKm: 1915,
    sizeMb: 42.8,
    checkpointsCount: 284,
    highways: 'NH19 • NH44 • NH205 • NH3',
    coordinates: PRESET_ROUTE_BUNDLES[0].route.coordinates,
  },
  {
    id: 'offline-bike-kol-benaras',
    title: 'Kolkata ➔ Benaras (Bike Corridor)',
    originName: 'Kolkata',
    destinationName: 'Benaras (Varanasi)',
    distanceKm: 685,
    sizeMb: 18.4,
    checkpointsCount: 112,
    highways: 'NH19 (Grand Trunk Bike Route)',
    coordinates: PRESET_ROUTE_BUNDLES[2].route.coordinates,
  },
];

const OFFLINE_STORAGE_KEY = 'packleader_offline_bike_maps_v1';

export function getDownloadedOfflineMaps(): Record<string, OfflineBikeMapPack> {
  try {
    const raw = localStorage.getItem(OFFLINE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveDownloadedOfflineMap(pack: OfflineBikeMapPack): Record<string, OfflineBikeMapPack> {
  const existing = getDownloadedOfflineMaps();
  const updated = {
    ...existing,
    [pack.id]: {
      ...pack,
      downloadedAt: new Date().toISOString(),
    },
  };
  try {
    localStorage.setItem(OFFLINE_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota
  }
  return updated;
}

export function filterCitiesByQuery(query: string): CitySuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.slice(0, 6);
  return CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.state.toLowerCase().includes(q) ||
      c.aliases.some((a) => a.startsWith(q) || a.includes(q))
  );
}

function haversineKm(a: ICoordinates, b: ICoordinates): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Returns preset routes if origin/destination match Kolkata->Himachal or Kolkata->Benaras,
 * or dynamically generates SmartPath options between any two cities.
 */
export function getRouteOptionsForCities(
  origin: CitySuggestion,
  destination: CitySuggestion,
  vehicleType: 'bike' | 'car'
): PresetRouteBundle[] {
  const matching = PRESET_ROUTE_BUNDLES.filter(
    (b) => b.originId === origin.id && b.destinationId === destination.id
  );
  if (matching.length > 0) {
    return matching;
  }

  // Dynamic fallback route builder for any pair
  const straightKm = Math.max(40, Math.round(haversineKm(origin.coordinates, destination.coordinates)));
  const fastKm = Math.round(straightKm * 1.24);
  const scenicKm = Math.round(straightKm * 1.36);
  const avgSpeed = vehicleType === 'bike' ? 56 : 64;
  const fastMins = Math.round((fastKm / avgSpeed) * 60);
  const scenicMins = Math.round((scenicKm / (avgSpeed - 6)) * 60);

  const midLat = (origin.coordinates.latitude + destination.coordinates.latitude) / 2;
  const midLng = (origin.coordinates.longitude + destination.coordinates.longitude) / 2;

  const fastCoords: ICoordinates[] = [
    origin.coordinates,
    {
      latitude: origin.coordinates.latitude + (midLat - origin.coordinates.latitude) * 0.5,
      longitude: origin.coordinates.longitude + (midLng - origin.coordinates.longitude) * 0.5 + 0.15,
    },
    { latitude: midLat, longitude: midLng },
    {
      latitude: midLat + (destination.coordinates.latitude - midLat) * 0.5,
      longitude: midLng + (destination.coordinates.longitude - midLng) * 0.5 - 0.12,
    },
    destination.coordinates,
  ];

  const scenicCoords: ICoordinates[] = [
    origin.coordinates,
    { latitude: midLat + 0.35, longitude: midLng - 0.4 },
    destination.coordinates,
  ];

  return [
    {
      id: `${origin.id}-${destination.id}-fast`,
      originId: origin.id,
      destinationId: destination.id,
      offlinePackId: `offline-custom-${origin.id}-${destination.id}`,
      offlineSizeMb: Number((fastKm * 0.025).toFixed(1)),
      offlineWaypointsCount: Math.max(25, Math.round(fastKm / 7)),
      terrainNote: 'Direct National Highway Express Corridor',
      route: {
        routeId: `${origin.id}-${destination.id}-fast`,
        name: `Fastest Highway Route (${origin.name} ➔ ${destination.name})`,
        highways: 'NH19 / Express Corridor',
        viaCities: [origin.name, 'Highway Transit Midpoint', destination.name],
        distanceKm: fastKm,
        durationMinutes: fastMins,
        tag: 'Fastest & Direct',
        coordinates: fastCoords,
      },
      suggestedHalts: [
        {
          id: 'dyn-h-1',
          name: 'Midway Highway Fuel & Tea Pitstop',
          type: 'fuel',
          latitude: midLat,
          longitude: midLng,
          estimatedStopMins: 25,
          notes: 'Recommended midway refuel and convoy stretch',
        },
        {
          id: 'dyn-h-2',
          name: `${destination.name.split(' ')[0]} Arrival Scenic Point`,
          type: 'scenic',
          latitude: destination.coordinates.latitude - 0.08,
          longitude: destination.coordinates.longitude - 0.08,
          estimatedStopMins: 20,
          notes: 'Regroup photo halt before entering city',
        },
      ],
    },
    {
      id: `${origin.id}-${destination.id}-scenic`,
      originId: origin.id,
      destinationId: destination.id,
      offlinePackId: `offline-custom-${origin.id}-${destination.id}`,
      offlineSizeMb: Number((scenicKm * 0.025).toFixed(1)),
      offlineWaypointsCount: Math.max(30, Math.round(scenicKm / 6)),
      terrainNote: 'Scenic Countryside & Heritage Roads',
      route: {
        routeId: `${origin.id}-${destination.id}-scenic`,
        name: `Scenic Explorer Route (${origin.name} ➔ ${destination.name})`,
        highways: 'State Scenic Highways',
        viaCities: [origin.name, 'Scenic Valley Bypass', destination.name],
        distanceKm: scenicKm,
        durationMinutes: scenicMins,
        tag: 'Most Scenic',
        coordinates: scenicCoords,
      },
      suggestedHalts: [
        {
          id: 'dyn-s-1',
          name: 'Scenic Valley Lunch Dhaba',
          type: 'lunch',
          latitude: midLat + 0.35,
          longitude: midLng - 0.4,
          estimatedStopMins: 45,
          notes: 'Scenic rest & lunch stop',
        },
      ],
    },
  ];
}

export const HALT_TYPE_META: Record<
  HaltType,
  { label: string; emoji: string; color: string; bg: string }
> = {
  lunch: { label: 'Lunch / Meal', emoji: '🍽️', color: '#FF8A00', bg: 'rgba(255, 138, 0, 0.16)' },
  scenic: { label: 'Scenic View', emoji: '📸', color: '#3D83B9', bg: 'rgba(61, 131, 185, 0.16)' },
  night_halt: { label: 'Night Halt', emoji: '🌙', color: '#FF9D24', bg: 'rgba(255, 157, 36, 0.16)' },
  fuel: { label: 'Fuel Stop', emoji: '⛽', color: '#25C47A', bg: 'rgba(37, 196, 122, 0.16)' },
  tea: { label: 'Tea / Break', emoji: '☕', color: '#6DB3E8', bg: 'rgba(109, 179, 232, 0.16)' },
};

export function formatDuration(totalMins: number): string {
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}
