import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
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
import { useAuth, personaToTravelMode } from '../contexts/AuthContext';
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
} from 'lucide-react';

interface PlanRidePageProps {
  onBack: () => void;
  onTripCreated: (tripId: string) => void;
}

export function PlanRidePage({ onBack, onTripCreated }: PlanRidePageProps) {
  const { user, travelPersona } = useAuth();

  // Step 1: Ride Info
  const [rideName, setRideName] = useState('Kolkata ➔ Benaras Grand Trunk Bike Ride');
  const [memberCount, setMemberCount] = useState<number>(travelPersona === 'solo' ? 1 : 4);
  const [vehicleType, setVehicleType] = useState<'bike' | 'car'>('bike');

  // Step 2: Origin & Destination (Rapido-style autocomplete)
  const [originQuery, setOriginQuery] = useState('Kolkata');
  const [destQuery, setDestQuery] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState<CitySuggestion | null>(CITIES[0]); // Kolkata
  const [selectedDest, setSelectedDest] = useState<CitySuggestion | null>(null);
  const [originOpen, setOriginOpen] = useState(false);
  const [destOpen, setDestOpen] = useState(false);

  // Offline Maps
  const [downloadedMaps, setDownloadedMaps] = useState<Record<string, OfflineBikeMapPack>>(() =>
    getDownloadedOfflineMaps()
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  // Step 3: Route Selection
  const [routeBundles, setRouteBundles] = useState<PresetRouteBundle[]>([]);
  const [selectedBundle, setSelectedBundle] = useState<PresetRouteBundle | null>(null);

  // Step 4: Stopping Points / Halts
  const [halts, setHalts] = useState<ITripHalt[]>([]);
  const [customHaltName, setCustomHaltName] = useState('');
  const [customHaltType, setCustomHaltType] = useState<HaltType>('lunch');
  const [customHaltNote, setCustomHaltNote] = useState('');

  // Submission
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  // Live Preview Map
  const previewMapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Update available routes whenever origin, destination, or vehicle changes
  useEffect(() => {
    if (selectedOrigin && selectedDest) {
      const options = getRouteOptionsForCities(selectedOrigin, selectedDest, vehicleType);
      setRouteBundles(options);
      setSelectedBundle(options[0]);
      setHalts(options[0].suggestedHalts);
    } else {
      setRouteBundles([]);
      setSelectedBundle(null);
      setHalts([]);
    }
  }, [selectedOrigin, selectedDest, vehicleType]);

  // Initialize Leaflet Preview Map
  useEffect(() => {
    if (!previewMapRef.current || leafletMapRef.current) return;

    const map = L.map(previewMapRef.current, {
      center: [24.5, 84.5],
      zoom: 5,
      zoomControl: true,
    });

    // Clean Google-Maps-like Voyager street layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    return () => {
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-draw Preview Map when route or halts change
  useEffect(() => {
    const map = leafletMapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (selectedBundle) {
      const latLngs: [number, number][] = selectedBundle.route.coordinates.map((c) => [
        c.latitude,
        c.longitude,
      ]);

      const line = L.polyline(latLngs, {
        color: '#2563EB',
        weight: 6,
        opacity: 0.9,
      }).addTo(group);

      // Start pin
      if (latLngs.length > 0) {
        L.marker(latLngs[0], {
          icon: L.divIcon({
            html: `<div style="background:#10B981;color:#fff;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.3);white-space:nowrap;">🟢 START: ${selectedOrigin?.name || 'Origin'}</div>`,
            iconAnchor: [40, 14],
          }),
        }).addTo(group);

        // End pin
        L.marker(latLngs[latLngs.length - 1], {
          icon: L.divIcon({
            html: `<div style="background:#EF4444;color:#fff;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.3);white-space:nowrap;">🏁 END: ${selectedDest?.name || 'Dest'}</div>`,
            iconAnchor: [40, 14],
          }),
        }).addTo(group);
      }

      // Halts pins
      halts.forEach((h) => {
        const meta = HALT_TYPE_META[h.type];
        L.marker([h.latitude, h.longitude], {
          icon: L.divIcon({
            html: `<div style="background:#111827;color:#fff;padding:3px 8px;border-radius:14px;font-size:11px;font-weight:700;border:2px solid ${meta.color};box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;">${meta.emoji} ${h.name.split(' ')[0]}</div>`,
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
          html: `<div style="background:#10B981;color:#fff;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #fff;">🟢 ${selectedOrigin.name}</div>`,
          iconAnchor: [35, 12],
        }),
      }).addTo(group);
      map.setView([selectedOrigin.coordinates.latitude, selectedOrigin.coordinates.longitude], 7);
    }
  }, [selectedBundle, halts, selectedOrigin, selectedDest]);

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
          const updated = saveDownloadedOfflineMap(pack);
          setDownloadedMaps(updated);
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

    // Offset slightly so multiple custom halts don't overlap identically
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
      setError('Please select both a starting point, destination, and route.');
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

  const matchingOrigins = filterCitiesByQuery(originQuery);
  const matchingDests = filterCitiesByQuery(destQuery);

  return (
    <div style={{ maxWidth: 1380, margin: '0 auto', padding: '24px 24px 48px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button onClick={onBack} className="btn btn-secondary" style={{ padding: '8px 14px' }}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 900, color: '#F8FAFC' }}>
              Plan a New Ride • Create Trip Room
            </h1>
            <p style={{ fontSize: 13, color: '#94A3B8' }}>
              Configure your crew, select SmartPath routes & offline bike maps, and mark Captain halts.
            </p>
          </div>
        </div>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'rgba(0, 229, 255, 0.1)',
          border: '1px solid rgba(0, 229, 255, 0.35)',
          borderRadius: 24,
          padding: '7px 14px',
          fontSize: 12,
          fontWeight: 700,
          color: '#00E5FF',
        }}>
          <Crown size={15} />
          <span>Captain: {user?.name || 'You'} (Group Leader)</span>
        </div>
      </div>

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.14)',
          border: '1px solid rgba(239, 68, 68, 0.45)',
          color: '#FCA5A5',
          padding: '12px 16px',
          borderRadius: 10,
          marginBottom: 20,
          fontSize: 13,
          fontWeight: 600,
        }}>
          {error}
        </div>
      )}

      {/* Main Split Grid: Form Builder (Left) + Live Route Preview Map (Right) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(420px, 1.15fr) minmax(380px, 0.85fr)',
        gap: 24,
        alignItems: 'start',
      }}>
        {/* LEFT: Step-by-Step Ride Builder */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* SECTION 1: Name, Members & Vehicle */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <span style={{
                width: 26, height: 26, borderRadius: '50%', background: '#00E5FF', color: '#04101d',
                fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>1</span>
              <h2 style={{ fontSize: 17, fontWeight: 800 }}>Ride Identity, Crew Size & Vehicle</h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                {/* Number of Members */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Number of Members (incl. Captain)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setMemberCount(Math.max(1, memberCount - 1))}
                      className="btn btn-secondary"
                      style={{ padding: '9px 14px' }}
                    >-</button>
                    <div style={{
                      flex: 1,
                      textAlign: 'center',
                      background: '#0B1120',
                      border: '1px solid rgba(148,163,184,0.2)',
                      borderRadius: 10,
                      padding: '9px 0',
                      fontWeight: 800,
                      fontSize: 16,
                      color: '#00E5FF',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      <Users size={14} style={{ display: 'inline', marginRight: 6 }} />
                      {memberCount}
                    </div>
                    <button
                      type="button"
                      onClick={() => setMemberCount(Math.min(25, memberCount + 1))}
                      className="btn btn-secondary"
                      style={{ padding: '9px 14px' }}
                    >+</button>
                  </div>
                </div>

                {/* Vehicle Type */}
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Vehicle Type
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setVehicleType('bike')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: `1.5px solid ${vehicleType === 'bike' ? '#00E5FF' : 'rgba(148,163,184,0.2)'}`,
                        background: vehicleType === 'bike' ? 'rgba(0, 229, 255, 0.14)' : '#0B1120',
                        color: vehicleType === 'bike' ? '#00E5FF' : '#94A3B8',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Bike size={16} /> Bike
                    </button>
                    <button
                      type="button"
                      onClick={() => setVehicleType('car')}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: `1.5px solid ${vehicleType === 'car' ? '#00E5FF' : 'rgba(148,163,184,0.2)'}`,
                        background: vehicleType === 'car' ? 'rgba(0, 229, 255, 0.14)' : '#0B1120',
                        color: vehicleType === 'car' ? '#00E5FF' : '#94A3B8',
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Car size={16} /> Car
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* SECTION 2: Rapido-Style Starting & Destination City Picker + Offline Bike Map Packs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="card"
            style={{ position: 'relative', zIndex: 20 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  width: 26, height: 26, borderRadius: '50%', background: '#00E5FF', color: '#04101d',
                  fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>2</span>
                <h2 style={{ fontSize: 17, fontWeight: 800 }}>Starting Point & Destination</h2>
              </div>
              <span style={{ fontSize: 11, color: '#10B981', fontWeight: 700 }}>
                ✨ Type city initials (e.g. K, H, B)
              </span>
            </div>

            {/* 1-Click Preset Demo Routes */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              <button
                type="button"
                onClick={() => applyPresetRoute('himachal')}
                className="btn btn-secondary"
                style={{ fontSize: 12, padding: '7px 12px', borderColor: 'rgba(0,229,255,0.35)', color: '#00E5FF' }}
              >
                <Sparkles size={13} /> Preset 1: Kolkata ➔ Himachal Pradesh
              </button>
              <button
                type="button"
                onClick={() => applyPresetRoute('benaras')}
                className="btn btn-secondary"
                style={{ fontSize: 12, padding: '7px 12px', borderColor: 'rgba(16,185,129,0.35)', color: '#10B981' }}
              >
                <Sparkles size={13} /> Preset 2: Kolkata ➔ Benaras
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {/* Starting Point Input + Dropdown */}
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#10B981', marginBottom: 6 }}>
                  🟢 Starting Point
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
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: 4,
                    background: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    maxHeight: 220,
                    overflowY: 'auto',
                    zIndex: 50,
                    boxShadow: '0 14px 30px rgba(0,0,0,0.65)',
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
                          padding: '10px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(148,163,184,0.1)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#1E293B')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>{city.name}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{city.state}</div>
                        </div>
                        <MapPin size={14} color="#10B981" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ending Point Input + Dropdown */}
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#EF4444', marginBottom: 6 }}>
                  🏁 Ending Point (Destination)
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
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: 4,
                    background: '#0F172A',
                    border: '1px solid #334155',
                    borderRadius: 10,
                    maxHeight: 220,
                    overflowY: 'auto',
                    zIndex: 50,
                    boxShadow: '0 14px 30px rgba(0,0,0,0.65)',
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
                          padding: '10px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(148,163,184,0.1)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#1E293B')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>{city.name}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{city.tagline}</div>
                        </div>
                        <Flag size={14} color="#EF4444" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Offline Bike Route Maps Download Section */}
            <div style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 12,
              background: '#0B1120',
              border: '1px solid rgba(0, 229, 255, 0.22)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Download size={14} /> OFFLINE BIKE ROUTE MAP PACKS (NO-SIGNAL READY)
                </div>
                <span style={{ fontSize: 11, color: '#94A3B8' }}>Bike Corridors Only</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {OFFLINE_BIKE_MAP_PACKS.map((pack) => {
                  const isCached = Boolean(downloadedMaps[pack.id]);
                  const isDownloading = downloadingId === pack.id;

                  return (
                    <div
                      key={pack.id}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: '#111827',
                        border: `1px solid ${isCached ? 'rgba(16,185,129,0.4)' : 'rgba(148,163,184,0.15)'}`,
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC' }}>{pack.title}</div>
                      <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                        {pack.distanceKm} km • {pack.sizeMb} MB • {pack.checkpointsCount} waypoints
                      </div>

                      {isDownloading ? (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ height: 5, background: '#1E293B', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{ width: `${downloadProgress}%`, height: '100%', background: '#00E5FF', transition: 'width 0.15s' }} />
                          </div>
                          <div style={{ fontSize: 10, color: '#00E5FF', marginTop: 4 }}>Downloading offline vector tiles... {Math.min(100, downloadProgress)}%</div>
                        </div>
                      ) : isCached ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#10B981', fontSize: 11, fontWeight: 700, marginTop: 8 }}>
                          <CheckCircle2 size={14} /> Cached Offline Ready
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDownloadOfflinePack(pack)}
                          className="btn btn-secondary"
                          style={{ marginTop: 8, padding: '5px 10px', fontSize: 11, width: '100%' }}
                        >
                          <Download size={12} /> Download Bike Map ({pack.sizeMb} MB)
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* SECTION 3: SmartPath Possible Routes Selection */}
          <AnimatePresence>
            {routeBundles.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="card"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '50%', background: '#00E5FF', color: '#04101d',
                    fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>3</span>
                  <div>
                    <h2 style={{ fontSize: 17, fontWeight: 800 }}>Select Exact Route (SmartPath Options)</h2>
                    <p style={{ fontSize: 12, color: '#94A3B8' }}>Compare highways, distance & via-cities before locking your route.</p>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {routeBundles.map((bundle) => {
                    const isSelected = selectedBundle?.id === bundle.id;
                    return (
                      <div
                        key={bundle.id}
                        onClick={() => {
                          setSelectedBundle(bundle);
                          setHalts(bundle.suggestedHalts);
                        }}
                        style={{
                          cursor: 'pointer',
                          padding: 16,
                          borderRadius: 12,
                          background: isSelected ? 'rgba(0, 229, 255, 0.08)' : '#0B1120',
                          border: `1.5px solid ${isSelected ? '#00E5FF' : 'rgba(148,163,184,0.16)'}`,
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <span style={{ fontSize: 15, fontWeight: 800, color: '#F8FAFC' }}>{bundle.route.name}</span>
                              {bundle.route.tag && (
                                <span className="badge badge-active" style={{ fontSize: 10 }}>{bundle.route.tag}</span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#00E5FF', fontWeight: 700, marginTop: 4 }}>
                              🛣️ Highways: {bundle.route.highways}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ fontSize: 17, fontWeight: 900, color: '#F8FAFC', fontFamily: 'var(--font-mono)' }}>
                              {bundle.route.distanceKm} km
                            </div>
                            <div style={{ fontSize: 12, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                              <Clock size={12} /> {formatDuration(bundle.route.durationMinutes)}
                            </div>
                          </div>
                        </div>

                        {/* Via Cities Chain */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                          {bundle.route.viaCities.map((city, idx) => (
                            <span
                              key={`${city}-${idx}`}
                              style={{
                                fontSize: 11,
                                color: '#CBD5E1',
                                background: 'rgba(255,255,255,0.06)',
                                padding: '3px 8px',
                                borderRadius: 6,
                              }}
                            >
                              {city}{idx < bundle.route.viaCities.length - 1 ? ' →' : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* SECTION 4: Captain's Stopping Points & Halts */}
          <AnimatePresence>
            {selectedBundle && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="card"
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '50%', background: '#00E5FF', color: '#04101d',
                    fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>4</span>
                  <div>
                    <h2 style={{ fontSize: 17, fontWeight: 800 }}>Signify Stopping Points & Halts</h2>
                    <p style={{ fontSize: 12, color: '#94A3B8' }}>
                      As Captain, finalize Lunch, Scenic View, Fuel, and Night Halt stops along this route.
                    </p>
                  </div>
                </div>

                {/* Current Halts List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                  {halts.map((halt) => {
                    const meta = HALT_TYPE_META[halt.type];
                    return (
                      <div
                        key={halt.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 14px',
                          borderRadius: 10,
                          background: '#0B1120',
                          border: `1px solid ${meta.color}40`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{
                            fontSize: 18,
                            width: 34, height: 34, borderRadius: 8, background: meta.bg,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>{meta.emoji}</span>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>{halt.name}</div>
                            <div style={{ fontSize: 11, color: '#94A3B8' }}>
                              <strong style={{ color: meta.color }}>{meta.label}</strong> • {halt.notes || 'Planned halt'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveHalt(halt.id)}
                          style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 6 }}
                          title="Remove halt"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Add Custom Halt Form */}
                <div style={{
                  padding: 14,
                  borderRadius: 10,
                  background: '#0B1120',
                  border: '1px dashed rgba(148,163,184,0.28)',
                }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#CBD5E1', marginBottom: 10 }}>
                    + Add Another Stopping Point
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: 8, marginBottom: 8 }}>
                    <input
                      type="text"
                      className="input"
                      placeholder="Stop name (e.g. Durgapur Highway Dhaba)"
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
                      placeholder="Note (e.g. Group photo & lunch break)"
                      value={customHaltNote}
                      onChange={(e) => setCustomHaltNote(e.target.value)}
                    />
                    <button type="button" onClick={handleAddCustomHalt} className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                      <Plus size={15} /> Add Halt
                    </button>
                  </div>
                </div>

                {/* Final Create Trip Room CTA */}
                <button
                  type="button"
                  disabled={creating}
                  onClick={handleCreateRideRoom}
                  className="btn btn-launch"
                  style={{ width: '100%', padding: '14px 20px', fontSize: 15, marginTop: 18 }}
                >
                  <Navigation size={18} />
                  <span>{creating ? 'Creating Trip Room...' : 'Create Trip Room & Preview Map →'}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT: Sticky Interactive Google-Maps-Style Preview */}
        <div style={{ position: 'sticky', top: 84 }}>
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{
              padding: '14px 18px',
              borderBottom: '1px solid rgba(148,163,184,0.16)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: '#0B1120',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Route size={15} color="#00E5FF" /> Live Route & Halts Preview
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8' }}>
                  {selectedBundle
                    ? `${selectedOrigin?.name} ➔ ${selectedDest?.name}`
                    : 'Choose Preset 1 or Preset 2 to preview route'}
                </div>
              </div>

              {selectedBundle && (
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 14, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>
                    {selectedBundle.route.distanceKm} km
                  </div>
                  <div style={{ fontSize: 11, color: '#10B981', fontWeight: 700 }}>
                    {formatDuration(selectedBundle.route.durationMinutes)} • {halts.length} halts
                  </div>
                </div>
              )}
            </div>

            <div ref={previewMapRef} style={{ height: 540, width: '100%' }} />

            <div style={{
              padding: '10px 16px',
              background: '#0B1120',
              borderTop: '1px solid rgba(148,163,184,0.16)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 11,
              color: '#94A3B8',
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={13} color="#10B981" />
                {selectedBundle && downloadedMaps[selectedBundle.offlinePackId]
                  ? 'Offline Bike Map Cached & Active'
                  : 'Interactive Leaflet Engine (Google Maps API key optional)'}
              </span>
              <span>{vehicleType === 'bike' ? '🏍️ Bike Corridor' : '🚗 Car Highway'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
