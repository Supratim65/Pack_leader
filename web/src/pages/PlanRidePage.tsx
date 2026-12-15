import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import {
  HaltType,
  ITripHalt,
  TravelMode,
} from '@packleader/shared';
import {
  CITIES,
  CitySuggestion,
  filterCitiesByQuery,
  getRouteOptionsForCities,
  PresetRouteBundle,
  HALT_TYPE_META,
  formatDuration,
  OFFLINE_BIKE_MAP_PACKS,
  getDownloadedOfflineMaps,
  saveDownloadedOfflineMap,
  OfflineBikeMapPack,
} from '../data/indianRoutes';
import { createTrip } from '../services/trip.api';
import {
  getGeoapifyTileUrl,
  getGeoapifyAttribution,
  fetchGeoapifyRoute,
  autocompletePlacesGeoapify,
  getActiveGeoapifyKey,
} from '../services/geoapify.service';
import { useAuth } from '../contexts/AuthContext';
import {
  ArrowLeft,
  Bike,
  Car,
  Crown,
  Users,
  MapPin,
  Navigation,
  Route,
  Download,
  CheckCircle2,
  Plus,
  Trash2,
  Sparkles,
  Clock,
  ShieldCheck,
  Flag,
  Fuel,
  Sun,
  Moon,
} from 'lucide-react';

interface PlanRidePageProps {
  onBack: () => void;
  onTripCreated: (tripId: string) => void;
}

type SmartPathPref = 'fastest' | 'cheapest' | 'safest' | 'comfortable' | 'balanced';

const PREFERENCE_OPTIONS: { id: SmartPathPref; label: string }[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'fastest', label: 'Fastest' },
  { id: 'cheapest', label: 'Cheapest' },
  { id: 'safest', label: 'Safest Available' },
  { id: 'comfortable', label: 'Most Comfortable' },
];

export function PlanRidePage({ onBack, onTripCreated }: PlanRidePageProps) {
  const { user, travelPersona } = useAuth();

  // Step 1: Ride Info
  const [rideName, setRideName] = useState('Kolkata ➔ Benaras Grand Trunk Bike Ride');
  const [memberCount, setMemberCount] = useState<number>(travelPersona === 'solo' ? 1 : 4);
  const [vehicleType, setVehicleType] = useState<'bike' | 'car'>('bike');

  // Step 2: Origin & Destination
  const [originQuery, setOriginQuery] = useState('Kolkata');
  const [destQuery, setDestQuery] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState<CitySuggestion | null>(CITIES[0]);
  const [selectedDest, setSelectedDest] = useState<CitySuggestion | null>(null);
  const [originOpen, setOriginOpen] = useState(false);
  const [destOpen, setDestOpen] = useState(false);
  const [geoOriginSuggestions, setGeoOriginSuggestions] = useState<CitySuggestion[]>([]);
  const [geoDestSuggestions, setGeoDestSuggestions] = useState<CitySuggestion[]>([]);

  // Offline Maps
  const [downloadedMaps, setDownloadedMaps] = useState<Record<string, OfflineBikeMapPack>>(() =>
    getDownloadedOfflineMaps()
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  // Step 3: SmartPath Routes & Preferences
  const [smartPref, setSmartPref] = useState<SmartPathPref>('balanced');
  const [routeBundles, setRouteBundles] = useState<PresetRouteBundle[]>([]);
  const [selectedBundle, setSelectedBundle] = useState<PresetRouteBundle | null>(null);
  const [fetchingGeoRoute, setFetchingGeoRoute] = useState(false);
  const [mapStyle, setMapStyle] = useState<'google' | 'dark'>('google');

  // Step 4: Stopping Points / Halts
  const [halts, setHalts] = useState<ITripHalt[]>([]);
  const [customHaltName, setCustomHaltName] = useState('');
  const [customHaltType, setCustomHaltType] = useState<HaltType>('lunch');
  const [customHaltNote, setCustomHaltNote] = useState('');

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Live Preview Map
  const previewMapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const estimateFuelCostInr = (distanceKm: number, vType: 'bike' | 'car', isFast: boolean) => {
    const mileageKmPerL = vType === 'bike' ? (isFast ? 36 : 33) : isFast ? 15 : 13.5;
    const fuelPriceInr = 105;
    return Math.round((distanceKm / mileageKmPerL) * fuelPriceInr);
  };

  // Load SmartPath route options (+ Geoapify highway curves)
  useEffect(() => {
    let cancelled = false;
    if (selectedOrigin && selectedDest) {
      const options = getRouteOptionsForCities(selectedOrigin, selectedDest, vehicleType);
      setRouteBundles(options);
      setSelectedBundle(options[0]);
      setHalts(options[0].suggestedHalts);

      if (getActiveGeoapifyKey()) {
        setFetchingGeoRoute(true);
        Promise.all([
          fetchGeoapifyRoute(selectedOrigin.coordinates, selectedDest.coordinates, vehicleType, 'balanced'),
          fetchGeoapifyRoute(selectedOrigin.coordinates, selectedDest.coordinates, vehicleType, 'short'),
        ])
          .then(([fastGeo, altGeo]) => {
            if (cancelled) return;
            const upgraded = options.map((b, idx) => {
              const geo = idx === 0 ? fastGeo : altGeo || fastGeo;
              if (!geo) return b;
              return {
                ...b,
                route: {
                  ...b.route,
                  distanceKm: geo.distanceKm || b.route.distanceKm,
                  durationMinutes: geo.durationMinutes || b.route.durationMinutes,
                  coordinates: geo.coordinates,
                },
              };
            });
            setRouteBundles(upgraded);
            setSelectedBundle((prev) => upgraded.find((u) => u.id === prev?.id) || upgraded[0]);
          })
          .finally(() => {
            if (!cancelled) setFetchingGeoRoute(false);
          });
      }
    } else {
      setRouteBundles([]);
      setSelectedBundle(null);
      setHalts([]);
    }
    return () => {
      cancelled = true;
    };
  }, [selectedOrigin, selectedDest, vehicleType]);

  // Re-prioritize route when SmartPath preference changes
  useEffect(() => {
    if (routeBundles.length < 2) return;
    if (smartPref === 'comfortable' || smartPref === 'cheapest') {
      // Highlight scenic / alternate when user seeks scenic comfort or low-toll roads, else express
      const preferred = smartPref === 'comfortable' ? routeBundles[1] : routeBundles[0];
      setSelectedBundle(preferred);
      setHalts(preferred.suggestedHalts);
    } else {
      setSelectedBundle(routeBundles[0]);
      setHalts(routeBundles[0].suggestedHalts);
    }
  }, [smartPref]);

  // Live Geoapify city autocomplete
  useEffect(() => {
    if (!originOpen || originQuery.trim().length < 2) {
      setGeoOriginSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      autocompletePlacesGeoapify(originQuery).then((places) => {
        setGeoOriginSuggestions(
          places.map((p) => ({
            id: p.id,
            name: p.name,
            state: p.state,
            aliases: [p.name.toLowerCase()],
            coordinates: p.coordinates,
            tagline: p.formatted,
          }))
        );
      });
    }, 250);
    return () => clearTimeout(t);
  }, [originQuery, originOpen]);

  useEffect(() => {
    if (!destOpen || destQuery.trim().length < 2) {
      setGeoDestSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      autocompletePlacesGeoapify(destQuery).then((places) => {
        setGeoDestSuggestions(
          places.map((p) => ({
            id: p.id,
            name: p.name,
            state: p.state,
            aliases: [p.name.toLowerCase()],
            coordinates: p.coordinates,
            tagline: p.formatted,
          }))
        );
      });
    }, 250);
    return () => clearTimeout(t);
  }, [destQuery, destOpen]);

  // Initialize Leaflet Preview Map
  useEffect(() => {
    if (!previewMapRef.current || leafletMapRef.current) return;

    const map = L.map(previewMapRef.current, {
      center: [24.5, 84.5],
      zoom: 5,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer(getGeoapifyTileUrl('google'), {
      attribution: getGeoapifyAttribution(),
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(getGeoapifyTileUrl(mapStyle), {
      attribution: getGeoapifyAttribution(),
      maxZoom: 19,
    }).addTo(map);
  }, [mapStyle]);

  // Draw selected route (#FF8A00) + alternative routes (#3D83B9) + halts
  useEffect(() => {
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Draw alternatives first in Navigation Blue
    routeBundles.forEach((bundle) => {
      if (selectedBundle && bundle.id === selectedBundle.id) return;
      const altCoords: [number, number][] = bundle.route.coordinates.map((c) => [c.latitude, c.longitude]);
      if (altCoords.length >= 2) {
        L.polyline(altCoords, {
          color: '#3D83B9',
          weight: 4,
          opacity: 0.65,
          dashArray: '8, 8',
        })
          .bindPopup(`<strong>Alternative:</strong> ${bundle.route.name} (${bundle.route.distanceKm} km)`)
          .addTo(group);
      }
    });

    if (selectedBundle) {
      const latLngs: [number, number][] = selectedBundle.route.coordinates.map((c) => [
        c.latitude,
        c.longitude,
      ]);

      // Primary route casing + #FF8A00 highlight
      L.polyline(latLngs, { color: '#7C2D12', weight: 8, opacity: 0.35 }).addTo(group);
      const line = L.polyline(latLngs, {
        color: '#FF8A00',
        weight: 5,
        opacity: 0.96,
      }).addTo(group);

      if (latLngs.length > 0) {
        L.marker(latLngs[0], {
          icon: L.divIcon({
            html: `<div style="background:#25C47A;color:#0B1018;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #F5F7FA;box-shadow:0 4px 10px rgba(0,0,0,0.35);white-space:nowrap;">START: ${selectedOrigin?.name || 'Origin'}</div>`,
            iconAnchor: [40, 14],
          }),
        }).addTo(group);

        L.marker(latLngs[latLngs.length - 1], {
          icon: L.divIcon({
            html: `<div style="background:#F04444;color:#FFFFFF;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #F5F7FA;box-shadow:0 4px 10px rgba(0,0,0,0.35);white-space:nowrap;">DEST: ${selectedDest?.name || 'Dest'}</div>`,
            iconAnchor: [40, 14],
          }),
        }).addTo(group);
      }

      halts.forEach((h) => {
        const meta = HALT_TYPE_META[h.type];
        L.marker([h.latitude, h.longitude], {
          icon: L.divIcon({
            html: `<div style="background:#151F2C;color:#F5F7FA;padding:3px 8px;border-radius:14px;font-size:11px;font-weight:700;border:2px solid #FF8A00;box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;">${meta.emoji} ${h.name.split(' ')[0]}</div>`,
            iconAnchor: [30, 12],
          }),
        })
          .bindPopup(`<strong>${meta.emoji} ${h.name}</strong><br/>${meta.label}${h.notes ? `<br/>${h.notes}` : ''}`)
          .addTo(group);
      });

      map.fitBounds(line.getBounds(), { padding: [45, 45] });
    } else if (selectedOrigin) {
      L.marker([selectedOrigin.coordinates.latitude, selectedOrigin.coordinates.longitude], {
        icon: L.divIcon({
          html: `<div style="background:#25C47A;color:#0B1018;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #F5F7FA;">START: ${selectedOrigin.name}</div>`,
          iconAnchor: [35, 12],
        }),
      }).addTo(group);
      map.setView([selectedOrigin.coordinates.latitude, selectedOrigin.coordinates.longitude], 7);
    }
  }, [selectedBundle, routeBundles, halts, selectedOrigin, selectedDest]);

  const applyPresetRoute = (destId: 'himachal' | 'benaras') => {
    const kol = CITIES.find((c) => c.id === 'kolkata')!;
    const dest = CITIES.find((c) => c.id === destId)!;
    setSelectedOrigin(kol);
    setOriginQuery(kol.name);
    setSelectedDest(dest);
    setDestQuery(dest.name);
    setVehicleType('bike');
    setRideName(
      destId === 'himachal'
        ? 'Kolkata ➔ Himachal Pradesh Bike Expedition'
        : 'Kolkata ➔ Benaras Ganga Bike Run'
    );
    setOriginOpen(false);
    setDestOpen(false);
  };

  const handleDownloadOfflinePack = (pack: OfflineBikeMapPack) => {
    if (downloadingId) return;
    setDownloadingId(pack.id);
    setDownloadProgress(10);

    const timer = setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setDownloadedMaps(saveDownloadedOfflineMap(pack));
          setDownloadingId(null);
          return 100;
        }
        return prev + 22;
      });
    }, 180);
  };

  const handleAddCustomHalt = () => {
    if (!customHaltName.trim() || !selectedBundle) return;
    const coords = selectedBundle.route.coordinates;
    const midCoord = coords[Math.floor(coords.length / 2)] || selectedOrigin?.coordinates || { latitude: 24, longitude: 85 };
    const jitter = (halts.length % 5) * 0.08 - 0.16;

    const newHalt: ITripHalt = {
      id: `custom-${Date.now()}`,
      name: customHaltName.trim(),
      type: customHaltType,
      latitude: midCoord.latitude + jitter,
      longitude: midCoord.longitude + jitter,
      estimatedStopMins: customHaltType === 'night_halt' ? 480 : 35,
      notes: customHaltNote.trim() || 'Captain planned stopover',
    };

    setHalts((prev) => [...prev, newHalt]);
    setCustomHaltName('');
    setCustomHaltNote('');
  };

  const handleRemoveHalt = (id: string) => {
    setHalts((prev) => prev.filter((h) => h.id !== id));
  };

  const handleCreateRideRoom = async () => {
    if (!rideName.trim()) {
      setError('Please enter a ride / trip name.');
      return;
    }
    if (!selectedOrigin || !selectedDest || !selectedBundle) {
      setError('Please select a starting point, destination, and route.');
      return;
    }

    setError('');
    setCreating(true);

    try {
      const mode: TravelMode =
        vehicleType === 'bike'
          ? TravelMode.MOTORCYCLE
          : travelPersona === 'friends_family'
            ? TravelMode.FAMILY
            : TravelMode.ROAD_TRIP;

      const isOfflineCached = Boolean(downloadedMaps[selectedBundle.offlinePackId]);

      const trip = await createTrip({
        name: rideName.trim(),
        travelMode: mode,
        vehicleType,
        plannedMemberCount: memberCount,
        offlineMapCached: isOfflineCached,
        origin: {
          name: selectedOrigin.name,
          address: `${selectedOrigin.name}, ${selectedOrigin.state}`,
          coordinates: selectedOrigin.coordinates,
        },
        destination: {
          name: selectedDest.name,
          address: `${selectedDest.name}, ${selectedDest.state}`,
          coordinates: selectedDest.coordinates,
        },
        routeSummary: selectedBundle.route,
        halts,
      });

      onTripCreated(trip.id);
    } catch (err: any) {
      setError(err.message || 'Failed to create ride room.');
    } finally {
      setCreating(false);
    }
  };

  const matchingOrigins = [
    ...filterCitiesByQuery(originQuery),
    ...geoOriginSuggestions.filter(
      (g) => !filterCitiesByQuery(originQuery).some((l) => l.name.toLowerCase() === g.name.toLowerCase())
    ),
  ];
  const matchingDests = [
    ...filterCitiesByQuery(destQuery),
    ...geoDestSuggestions.filter(
      (g) => !filterCitiesByQuery(destQuery).some((l) => l.name.toLowerCase() === g.name.toLowerCase())
    ),
  ];

  return (
    <div className="pl-page-wrap">
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={onBack} className="btn btn-secondary" style={{ padding: '8px 13px' }}>
            <ArrowLeft size={15} /> Back
          </button>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>SmartPath Ride & Route Planner</h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Configure crew, compare SmartPath highway options, cache offline bike maps, and mark halts.
            </p>
          </div>
        </div>

        <div className="badge badge-planned" style={{ padding: '6px 12px' }}>
          <Crown size={13} />
          <span>Captain: {user?.name?.split(' ')[0] || 'You'}</span>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'var(--danger-tint)', border: '1px solid rgba(240,68,68,0.4)',
          color: '#FCA5A5', padding: '11px 15px', borderRadius: 10, marginBottom: 18, fontSize: 13
        }}>
          {error}
        </div>
      )}

      {/* Split Workspace */}
      <div className="pl-split-plan">
        {/* LEFT COLUMN: 4-Step Builder */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* STEP 1 */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span style={{
                width: 24, height: 24, borderRadius: '50%', background: 'var(--orange-primary)', color: '#0B1018',
                fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>1</span>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Ride Identity, Crew Size & Vehicle</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Trip / Ride Name
                </label>
                <input
                  type="text"
                  className="input"
                  value={rideName}
                  onChange={(e) => setRideName(e.target.value)}
                  placeholder="e.g. Kolkata to Himachal Himalayan Convoy"
                />
              </div>

              <div className="pl-two-col" style={{ gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    Number of Members
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setMemberCount(Math.max(1, memberCount - 1))}
                      className="btn btn-secondary"
                      style={{ padding: '8px 13px' }}
                    >-</button>
                    <div style={{
                      flex: 1, textAlign: 'center', background: 'var(--bg-input)',
                      border: '1px solid var(--border-color)', borderRadius: 8, padding: '8px 0',
                      fontWeight: 800, fontSize: 15, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)',
                    }}>
                      <Users size={13} style={{ display: 'inline', marginRight: 6 }} />
                      {memberCount}
                    </div>
                    <button
                      type="button"
                      onClick={() => setMemberCount(Math.min(25, memberCount + 1))}
                      className="btn btn-secondary"
                      style={{ padding: '8px 13px' }}
                    >+</button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    Vehicle Type
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setVehicleType('bike')}
                      style={{
                        padding: '9px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700,
                        border: `1.5px solid ${vehicleType === 'bike' ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                        background: vehicleType === 'bike' ? 'var(--orange-tint)' : 'var(--bg-input)',
                        color: vehicleType === 'bike' ? 'var(--orange-primary)' : 'var(--text-secondary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      }}
                    >
                      <Bike size={15} /> Bike
                    </button>
                    <button
                      type="button"
                      onClick={() => setVehicleType('car')}
                      style={{
                        padding: '9px 10px', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700,
                        border: `1.5px solid ${vehicleType === 'car' ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                        background: vehicleType === 'car' ? 'var(--orange-tint)' : 'var(--bg-input)',
                        color: vehicleType === 'car' ? 'var(--orange-primary)' : 'var(--text-secondary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      }}
                    >
                      <Car size={15} /> Car
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2 */}
          <div className="card" style={{ position: 'relative', zIndex: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%', background: 'var(--orange-primary)', color: '#0B1018',
                  fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>2</span>
                <h2 style={{ fontSize: 16, fontWeight: 700 }}>Origin & Destination</h2>
              </div>
              <span style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600 }}>
                Type city initials (K, H, B...)
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => applyPresetRoute('himachal')}
                className="btn btn-secondary"
                style={{ fontSize: 12, padding: '6px 12px', borderColor: 'var(--orange-border)', color: 'var(--orange-secondary)' }}
              >
                <Sparkles size={13} /> Preset 1: Kolkata ➔ Himachal Pradesh
              </button>
              <button
                type="button"
                onClick={() => applyPresetRoute('benaras')}
                className="btn btn-secondary"
                style={{ fontSize: 12, padding: '6px 12px', borderColor: 'rgba(37,196,122,0.4)', color: 'var(--success)' }}
              >
                <Sparkles size={13} /> Preset 2: Kolkata ➔ Benaras
              </button>
            </div>

            <div className="pl-two-col" style={{ gap: 12 }}>
              {/* Starting Point */}
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--success)', marginBottom: 6 }}>
                  Starting Point
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Type city (e.g. Kolkata)..."
                  value={originQuery}
                  onFocus={() => setOriginOpen(true)}
                  onChange={(e) => {
                    setOriginQuery(e.target.value);
                    setOriginOpen(true);
                    const exact = CITIES.find((c) => c.name.toLowerCase() === e.target.value.trim().toLowerCase());
                    if (exact) setSelectedOrigin(exact);
                  }}
                />
                {originOpen && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
                    background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 10,
                    maxHeight: 210, overflowY: 'auto', zIndex: 50, boxShadow: 'var(--shadow-lg)',
                  }}>
                    {matchingOrigins.map((city) => (
                      <div
                        key={city.id}
                        onClick={() => {
                          setSelectedOrigin(city);
                          setOriginQuery(city.name);
                          setOriginOpen(false);
                        }}
                        style={{
                          padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{city.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{city.state}</div>
                        </div>
                        <MapPin size={14} color="#25C47A" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ending Point */}
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--danger)', marginBottom: 6 }}>
                  Destination
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Type H for Himachal, B for Benaras..."
                  value={destQuery}
                  onFocus={() => setDestOpen(true)}
                  onChange={(e) => {
                    setDestQuery(e.target.value);
                    setDestOpen(true);
                    const exact = CITIES.find((c) => c.name.toLowerCase() === e.target.value.trim().toLowerCase());
                    if (exact) setSelectedDest(exact);
                  }}
                />
                {destOpen && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
                    background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 10,
                    maxHeight: 210, overflowY: 'auto', zIndex: 50, boxShadow: 'var(--shadow-lg)',
                  }}>
                    {matchingDests.map((city) => (
                      <div
                        key={city.id}
                        onClick={() => {
                          setSelectedDest(city);
                          setDestQuery(city.name);
                          setDestOpen(false);
                          if (selectedOrigin) {
                            setRideName(`${selectedOrigin.name} ➔ ${city.name} ${vehicleType === 'bike' ? 'Bike Ride' : 'Road Trip'}`);
                          }
                        }}
                        style={{
                          padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)',
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{city.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{city.tagline}</div>
                        </div>
                        <Flag size={14} color="#F04444" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Offline Bike Route Packs */}
            <div style={{
              marginTop: 14, padding: 12, borderRadius: 10,
              background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--orange-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Download size={13} /> OFFLINE BIKE CORRIDOR PACKS
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>No-signal ready</span>
              </div>
              <div className="pl-two-col" style={{ gap: 10 }}>
                {OFFLINE_BIKE_MAP_PACKS.map((pack) => {
                  const isCached = Boolean(downloadedMaps[pack.id]);
                  const isDownloading = downloadingId === pack.id;
                  return (
                    <div key={pack.id} style={{
                      padding: 10, borderRadius: 8, background: 'var(--bg-card)',
                      border: `1px solid ${isCached ? 'rgba(37,196,122,0.4)' : 'var(--border-color)'}`,
                    }}>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{pack.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {pack.distanceKm} km • {pack.sizeMb} MB
                      </div>
                      {isDownloading ? (
                        <div style={{ marginTop: 7, height: 4, background: 'var(--bg-main)', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ width: `${downloadProgress}%`, height: '100%', background: 'var(--orange-primary)' }} />
                        </div>
                      ) : isCached ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--success)', fontSize: 11, fontWeight: 700, marginTop: 7 }}>
                          <CheckCircle2 size={13} /> Cached Offline Ready
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadOfflinePack(pack)}
                          className="btn btn-secondary"
                          style={{ marginTop: 7, padding: '5px 9px', fontSize: 11, width: '100%' }}
                        >
                          <Download size={12} /> Download ({pack.sizeMb} MB)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* STEP 3: SmartPath Signature Route Comparison */}
          {routeBundles.length > 0 && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{
                    width: 24, height: 24, borderRadius: '50%', background: 'var(--orange-primary)', color: '#0B1018',
                    fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>3</span>
                  <div>
                    <h2 style={{ fontSize: 16, fontWeight: 700 }}>SmartPath Route Comparison</h2>
                    <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      Recommended route shown in orange; alternatives in navigation blue.
                    </p>
                  </div>
                </div>
              </div>

              {/* Preference Selector Pills */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                {PREFERENCE_OPTIONS.map((pref) => {
                  const active = smartPref === pref.id;
                  return (
                    <button
                      key={pref.id}
                      type="button"
                      onClick={() => setSmartPref(pref.id)}
                      style={{
                        padding: '5px 11px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                        background: active ? 'var(--orange-tint)' : 'var(--bg-secondary)',
                        color: active ? 'var(--orange-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {pref.label}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {routeBundles.map((bundle, idx) => {
                  const isSelected = selectedBundle?.id === bundle.id;
                  const fuelInr = estimateFuelCostInr(bundle.route.distanceKm, vehicleType, idx === 0);
                  return (
                    <div
                      key={bundle.id}
                      onClick={() => {
                        setSelectedBundle(bundle);
                        setHalts(bundle.suggestedHalts);
                      }}
                      style={{
                        cursor: 'pointer',
                        padding: 15,
                        borderRadius: 12,
                        background: isSelected ? 'rgba(255, 138, 0, 0.08)' : 'var(--bg-secondary)',
                        border: `1.5px solid ${isSelected ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                        transition: 'all 0.16s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{
                              width: 10, height: 10, borderRadius: '50%',
                              background: isSelected ? 'var(--orange-primary)' : 'var(--nav-blue)',
                            }} />
                            <span style={{ fontSize: 14.5, fontWeight: 700 }}>{bundle.route.name}</span>
                            {bundle.route.tag && (
                              <span className={`badge ${isSelected ? 'badge-planned' : 'badge-blue'}`} style={{ fontSize: 10 }}>
                                {bundle.route.tag}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: isSelected ? 'var(--orange-secondary)' : '#6DB3E8', fontWeight: 600, marginTop: 4 }}>
                            {bundle.route.highways} • {bundle.terrainNote}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                            {bundle.route.distanceKm} km
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                            <Clock size={11} /> {formatDuration(bundle.route.durationMinutes)}
                          </div>
                        </div>
                      </div>

                      {/* Metrics Bar */}
                      <div style={{
                        display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10, paddingTop: 10,
                        borderTop: '1px solid var(--border-color)', fontSize: 11.5, color: 'var(--text-secondary)',
                      }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Fuel size={12} color="#FF8A00" /> Est. Fuel: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>₹{fuelInr.toLocaleString('en-IN')}</strong>
                        </span>
                        <span>Mode: <strong>{vehicleType === 'bike' ? 'Motorcycle' : 'Car'}</strong></span>
                        <span>Scenic Rating: <strong style={{ color: 'var(--success)' }}>{idx === 1 ? '9.4/10' : '8.2/10'}</strong></span>
                      </div>

                      {/* Via Cities */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 10 }}>
                        {bundle.route.viaCities.map((city, cIdx) => (
                          <span key={`${city}-${cIdx}`} style={{
                            fontSize: 11, color: 'var(--text-secondary)', background: 'var(--bg-card)',
                            padding: '2px 7px', borderRadius: 6, border: '1px solid var(--border-color)',
                          }}>
                            {city}{cIdx < bundle.route.viaCities.length - 1 ? ' →' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: Stopping Points & Halts */}
          {selectedBundle && (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%', background: 'var(--orange-primary)', color: '#0B1018',
                  fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>4</span>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 700 }}>Captain&apos;s Halts & Stoppages</h2>
                  <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    Signify Lunch, Scenic View, Fuel & Night Halts along the selected route.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                {halts.map((halt) => {
                  const meta = HALT_TYPE_META[halt.type];
                  return (
                    <div
                      key={halt.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '10px 12px', borderRadius: 10, background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{
                          fontSize: 17, width: 32, height: 32, borderRadius: 8,
                          background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>{meta.emoji}</span>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{halt.name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                            <strong style={{ color: 'var(--orange-secondary)' }}>{meta.label}</strong> • {halt.notes || 'Planned halt'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveHalt(halt.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 6 }}
                        title="Remove halt"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div style={{
                padding: 12, borderRadius: 10, background: 'var(--bg-secondary)',
                border: '1px dashed var(--border-color)',
              }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
                  + Add Custom Halt
                </div>
                <div className="pl-two-col" style={{ gap: 8, marginBottom: 8 }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Stop name (e.g. Durgapur Dhaba)"
                    value={customHaltName}
                    onChange={(e) => setCustomHaltName(e.target.value)}
                  />
                  <select
                    className="input"
                    value={customHaltType}
                    onChange={(e) => setCustomHaltType(e.target.value as HaltType)}
                  >
                    <option value="lunch">🍽️ Lunch / Meal Stop</option>
                    <option value="scenic">📸 Scenic Viewpoint</option>
                    <option value="night_halt">🌙 Night Halt / Stay</option>
                    <option value="fuel">⛽ Fuel Stop</option>
                    <option value="tea">☕ Tea / Refreshment</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    className="input"
                    placeholder="Note (e.g. Group meal & refuel)"
                    value={customHaltNote}
                    onChange={(e) => setCustomHaltNote(e.target.value)}
                  />
                  <button type="button" onClick={handleAddCustomHalt} className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                    <Plus size={14} /> Add
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={creating}
                onClick={handleCreateRideRoom}
                className="btn btn-primary"
                style={{ width: '100%', padding: '13px 18px', fontSize: 14.5, marginTop: 16 }}
              >
                <Navigation size={16} />
                <span>{creating ? 'Creating Trip Room...' : 'Create Trip Room & Launch Map View →'}</span>
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky SmartPath Map Workspace */}
        <div style={{ position: 'sticky', top: 82 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '13px 16px',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-secondary)',
              gap: 10,
              flexWrap: 'wrap',
            }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Route size={15} color="#FF8A00" /> SmartPath Interactive Map
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {selectedBundle
                    ? `${selectedOrigin?.name} ➔ ${selectedDest?.name}`
                    : 'Select Preset 1 or Preset 2 to visualize route'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {selectedBundle && (
                  <div style={{ textAlign: 'right', marginRight: 6 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>
                      {selectedBundle.route.distanceKm} km
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600 }}>
                      {formatDuration(selectedBundle.route.durationMinutes)} • {halts.length} halts
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 8, padding: 2 }}>
                  <button
                    type="button"
                    onClick={() => setMapStyle('google')}
                    style={{
                      padding: '4px 8px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
                      background: mapStyle === 'google' ? 'var(--orange-primary)' : 'transparent',
                      color: mapStyle === 'google' ? '#0B1018' : 'var(--text-secondary)',
                      display: 'flex', alignItems: 'center', gap: 4
                    }}
                  >
                    <Sun size={11} /> Day
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapStyle('dark')}
                    style={{
                      padding: '4px 8px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
                      background: mapStyle === 'dark' ? 'var(--nav-blue)' : 'transparent',
                      color: mapStyle === 'dark' ? '#FFFFFF' : 'var(--text-secondary)',
                      display: 'flex', alignItems: 'center', gap: 4
                    }}
                  >
                    <Moon size={11} /> Night
                  </button>
                </div>
              </div>
            </div>

            <div ref={previewMapRef} style={{ height: 520, width: '100%' }} />

            <div style={{
              padding: '10px 16px',
              background: 'var(--bg-secondary)',
              borderTop: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 11,
              color: 'var(--text-secondary)',
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={13} color="#25C47A" />
                {selectedBundle && downloadedMaps[selectedBundle.offlinePackId]
                  ? 'Offline Bike Map Cached & Ready'
                  : getActiveGeoapifyKey()
                    ? fetchingGeoRoute
                      ? 'Computing Geoapify road route...'
                      : 'Geoapify Live Tiles & Routing Active'
                    : 'Interactive Map Ready'}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 3, background: '#FF8A00', display: 'inline-block' }} /> Selected
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 3, background: '#3D83B9', display: 'inline-block' }} /> Alt
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
