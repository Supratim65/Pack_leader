import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import {
  ITrip,
  IMemberLocationState,
  IPackStatusSummary,
  UserRole,
  TripStatus,
} from '@packleader/shared';
import { fetchMyTrips } from '../services/trip.api';
import { packTrackingService } from '../services/pack-tracking.service';
import { useAuth } from '../contexts/AuthContext';
import {
  Radio,
  Crosshair,
  Play,
  Pause,
  AlertTriangle,
  Route,
  Navigation,
} from 'lucide-react';

interface MapPageProps {
  selectedTripId: string | null;
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
}

const PACIFIC_COAST_ROUTE: [number, number][] = [
  [37.7544, -122.4477], // San Francisco Twin Peaks
  [37.6256, -122.4862], // Pacifica
  [37.4636, -122.4286], // Half Moon Bay
  [37.1818, -122.3855], // Pescadero
  [36.9741, -122.0308], // Santa Cruz
  [36.6002, -121.8947], // Monterey
  [36.5323, -121.9311], // Carmel
  [36.4200, -121.9100], // Bixby Creek
  [36.2704, -121.8081], // Big Sur
];

export function MapPage({ selectedTripId, onOpenSos, onOpenQuickAlert }: MapPageProps) {
  const { user } = useAuth();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const routePolylineRef = useRef<L.Polyline | null>(null);

  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [packSummary, setPackSummary] = useState<IPackStatusSummary | null>(null);
  const [separationAlert, setSeparationAlert] = useState<string | null>(null);

  // Load Trips
  useEffect(() => {
    fetchMyTrips().then((list) => {
      setTrips(list);
      if (selectedTripId) {
        const found = list.find((t) => t.id === selectedTripId);
        if (found) setActiveTrip(found);
      } else {
        const ongoing = list.find((t) => t.status === TripStatus.ACTIVE) || list[0] || null;
        setActiveTrip(ongoing);
      }
    });
  }, [selectedTripId]);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = 36.5500;
    const initialLng = -121.9200;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 10,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Dark Matter tiles from OpenStreetMap CartoDB
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map);

    mapInstanceRef.current = map;

    // Render demo route polyline automatically
    renderRoute(map);

    // Seed default showcase convoy members on the map
    seedShowcaseMembers();

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  const renderRoute = (map: L.Map) => {
    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
    }

    routePolylineRef.current = L.polyline(PACIFIC_COAST_ROUTE, {
      color: '#00E5FF',
      weight: 5,
      opacity: 0.85,
      dashArray: '10, 10',
    }).addTo(map);

    // Add Origin Marker
    L.marker(PACIFIC_COAST_ROUTE[0], {
      icon: L.divIcon({
        className: 'origin-marker',
        html: '<div style="background:#10B981; border:2px solid #FFF; border-radius:50%; width:16px; height:16px; box-shadow:0 0 10px #10B981;"></div>',
        iconSize: [16, 16],
      })
    }).addTo(map).bindPopup('<strong>Origin:</strong> SF Twin Peaks');

    // Add Destination Marker
    L.marker(PACIFIC_COAST_ROUTE[PACIFIC_COAST_ROUTE.length - 1], {
      icon: L.divIcon({
        className: 'dest-marker',
        html: '<div style="background:#EF4444; border:2px solid #FFF; border-radius:50%; width:16px; height:16px; box-shadow:0 0 10px #EF4444;"></div>',
        iconSize: [16, 16],
      })
    }).addTo(map).bindPopup('<strong>Destination:</strong> Big Sur Coastal Camp');

    map.fitBounds(routePolylineRef.current.getBounds(), { padding: [40, 40] });
  };

  const seedShowcaseMembers = () => {
    const demoMembers: IMemberLocationState[] = [
      {
        userId: 'demo-leader',
        name: 'Alex Vance',
        role: UserRole.LEADER,
        latitude: 36.4200,
        longitude: -121.9100,
        heading: 195,
        speed: 58,
        batteryLevel: 92,
        distanceToLeaderMeters: 0,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
      },
      {
        userId: 'demo-nav',
        name: 'Marcus Chen',
        role: UserRole.NAVIGATOR,
        latitude: 36.4240,
        longitude: -121.9120,
        heading: 195,
        speed: 57,
        batteryLevel: 88,
        distanceToLeaderMeters: 38,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
      },
      {
        userId: 'demo-member',
        name: 'Sarah Miller',
        role: UserRole.MEMBER,
        latitude: 36.4280,
        longitude: -121.9140,
        heading: 195,
        speed: 56,
        batteryLevel: 79,
        distanceToLeaderMeters: 80,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
      },
      {
        userId: 'demo-sweeper',
        name: 'Elena Rostova',
        role: UserRole.SWEEPER,
        latitude: 36.4320,
        longitude: -121.9160,
        heading: 195,
        speed: 55,
        batteryLevel: 94,
        distanceToLeaderMeters: 125,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
      },
    ];

    updateMapMarkers(demoMembers);
    setPackSummary({
      tripId: 'active-demo',
      packStatus: 'tight',
      totalMembersCount: 4,
      activeMembersCount: 4,
      maxSpreadMeters: 125,
      leaderToSweeperDistanceMeters: 125,
      members: demoMembers,
    });
  };

  // Sync Tracking with Active Trip
  const toggleTracking = useCallback(() => {
    if (!activeTrip || !user) return;

    if (isTracking) {
      packTrackingService.stopTracking();
      setIsTracking(false);
    } else {
      const userMember = activeTrip.members?.find((m) => m.userId === user.id);
      const role = userMember?.role || UserRole.MEMBER;

      packTrackingService.startTracking(activeTrip.id, { id: user.id, name: user.name }, role, isSimulating);
      setIsTracking(true);
    }
  }, [activeTrip, user, isTracking, isSimulating]);

  // Simulation movement loop for guide demonstration
  useEffect(() => {
    let interval: any;
    if (isSimulating) {
      interval = setInterval(() => {
        setPackSummary((prev) => {
          if (!prev) return prev;
          const updated = prev.members.map((m, idx) => {
            const deltaLat = -0.0006 + (Math.random() - 0.5) * 0.0001;
            const deltaLng = 0.0003 + (Math.random() - 0.5) * 0.0001;
            return {
              ...m,
              latitude: m.latitude + deltaLat,
              longitude: m.longitude + deltaLng,
              speed: 55 + Math.sin(Date.now() / 1500) * 8 + (idx * 1.5),
              lastUpdated: new Date().toISOString(),
            };
          });

          updateMapMarkers(updated);
          return {
            ...prev,
            members: updated,
            maxSpreadMeters: 110 + Math.floor(Math.random() * 20),
            leaderToSweeperDistanceMeters: 110 + Math.floor(Math.random() * 20),
          };
        });
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isSimulating]);

  // Subscribe to pack updates from socket
  useEffect(() => {
    const unsubUpdate = packTrackingService.onPackUpdate((summary) => {
      setPackSummary(summary);
      updateMapMarkers(summary.members);
    });

    const unsubAlert = packTrackingService.onAlert((alert) => {
      setSeparationAlert(alert.message);
      setTimeout(() => setSeparationAlert(null), 8000);
    });

    return () => {
      unsubUpdate();
      unsubAlert();
    };
  }, []);

  // Update Markers on Leaflet Map
  const updateMapMarkers = (members: IMemberLocationState[]) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    members.forEach((m) => {
      if (!m.latitude || !m.longitude) return;

      const { latitude, longitude, heading, speed } = m;
      let marker = markersRef.current.get(m.userId);

      const roleIcon = m.role === UserRole.LEADER ? '👑' : m.role === UserRole.SWEEPER ? '🛡️' : m.role === UserRole.NAVIGATOR ? '🧭' : '🏍️';
      const roleColor = m.role === UserRole.LEADER ? '#00E5FF' : m.role === UserRole.SWEEPER ? '#F59E0B' : m.role === UserRole.NAVIGATOR ? '#10B981' : '#CBD5E1';

      const customHtmlIcon = L.divIcon({
        className: 'custom-pack-marker',
        html: `
          <div style="
            background: #111827;
            border: 2px solid ${roleColor};
            border-radius: 50%;
            width: 38px;
            height: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            box-shadow: 0 0 15px ${roleColor}80;
            transform: rotate(${heading || 0}deg);
            position: relative;
          ">
            <span>${roleIcon}</span>
            <div style="
              position: absolute;
              bottom: -18px;
              left: 50%;
              transform: translateX(-50%);
              background: #0F172A;
              border: 1px solid #334155;
              padding: 1px 6px;
              border-radius: 10px;
              font-size: 10px;
              font-weight: 700;
              color: #F8FAFC;
              white-space: nowrap;
            ">${m.name}</div>
          </div>
        `,
        iconSize: [38, 38],
        iconAnchor: [19, 19],
      });

      if (!marker) {
        marker = L.marker([latitude, longitude], { icon: customHtmlIcon }).addTo(map);
        marker.bindPopup(`
          <div style="font-family: system-ui; padding: 4px;">
            <strong style="color: ${roleColor};">${m.name} (${m.role || 'Member'})</strong><br/>
            Speed: ${(speed || 0).toFixed(1)} km/h<br/>
            Battery: ${m.batteryLevel || 90}%<br/>
            Updated: ${new Date(m.lastUpdated || '').toLocaleTimeString()}
          </div>
        `);
        markersRef.current.set(m.userId, marker);
      } else {
        marker.setLatLng([latitude, longitude]);
        marker.setIcon(customHtmlIcon);
      }
    });
  };

  const centerOnMember = (lat: number, lng: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 14, { duration: 1.2 });
    }
  };

  return (
    <div style={{ height: 'calc(100vh - 68px)', display: 'flex', position: 'relative', overflow: 'hidden' }}>
      {/* Separation Alert Notification */}
      {separationAlert && (
        <div style={{
          position: 'absolute',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          background: 'rgba(239, 68, 68, 0.95)',
          color: '#FFF',
          padding: '12px 24px',
          borderRadius: 30,
          fontWeight: 700,
          fontSize: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 8px 30px rgba(239, 68, 68, 0.5)',
          backdropFilter: 'blur(8px)',
        }}>
          <AlertTriangle size={18} />
          <span>{separationAlert}</span>
        </div>
      )}

      {/* Map Canvas */}
      <div style={{ flex: 1, height: '100%', position: 'relative' }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

        {/* Map Top Floating Controls */}
        <div style={{
          position: 'absolute',
          top: 16,
          left: 16,
          zIndex: 400,
          display: 'flex',
          gap: 10,
          alignItems: 'center',
        }}>
          {/* Trip Selector */}
          <select
            className="input"
            style={{ width: 260, background: '#111827', fontWeight: 600 }}
            value={activeTrip?.id || ''}
            onChange={(e) => {
              const t = trips.find((item) => item.id === e.target.value);
              if (t) setActiveTrip(t);
            }}
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.status})
              </option>
            ))}
          </select>

          <button
            onClick={toggleTracking}
            className={`btn ${isTracking ? 'btn-danger' : 'btn-primary'}`}
            style={{ padding: '8px 16px', fontSize: 13 }}
          >
            {isTracking ? <Pause size={15} /> : <Play size={15} />}
            <span>{isTracking ? 'Pause GPS' : 'Live GPS Watch'}</span>
          </button>

          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className="btn btn-secondary"
            style={{
              padding: '8px 16px',
              fontSize: 13,
              borderColor: isSimulating ? '#10B981' : '#334155',
              background: isSimulating ? 'rgba(16, 185, 129, 0.15)' : '#111827',
              color: isSimulating ? '#10B981' : '#F8FAFC',
            }}
            title="Drive simulation for guide review"
          >
            <Route size={15} color={isSimulating ? '#10B981' : '#00E5FF'} />
            <span>{isSimulating ? '🟢 Convoy Driving (Active)' : '▶ Simulate Convoy Drive'}</span>
          </button>
        </div>
      </div>

      {/* Side Radar Cockpit Panel */}
      <div style={{
        width: 380,
        height: '100%',
        background: '#111827',
        borderLeft: '1px solid #1E293B',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 400,
        boxShadow: '-8px 0 25px rgba(0,0,0,0.4)',
      }}>
        {/* Cockpit Header */}
        <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #1E293B' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Radio size={18} color="#00E5FF" />
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC', letterSpacing: '0.5px' }}>
                PACK RADAR TELEMETRY
              </h2>
            </div>
            <span className={isSimulating || isTracking ? 'pulsing-dot' : ''} style={{
              background: isSimulating || isTracking ? '#10B981' : '#64748B',
              width: 8,
              height: 8,
              borderRadius: '50%',
              display: 'inline-block'
            }} />
          </div>
          <p style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>
            Expedition: <strong style={{ color: '#F8FAFC' }}>{activeTrip?.name || 'Pacific Coast Highway Convoy'}</strong>
          </p>
        </div>

        {/* Radar Status Dashboard */}
        <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: 8, border: '1px solid #1E293B' }}>
            <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>CONVOY FORMATION</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#00E5FF', marginTop: 2, textTransform: 'uppercase' }}>
              {packSummary?.packStatus || 'TIGHT CONVOY'}
            </div>
          </div>

          <div style={{ background: '#0F172A', padding: '12px 14px', borderRadius: 8, border: '1px solid #1E293B' }}>
            <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>PACK SPREAD</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#10B981', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
              {packSummary?.maxSpreadMeters ? `${packSummary.maxSpreadMeters}m` : '125m'}
            </div>
          </div>
        </div>

        {/* Live Convoy Members List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#64748B', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Active Convoy Riders ({packSummary?.members?.length || 4})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {packSummary?.members?.map((m) => (
              <div
                key={m.userId}
                style={{
                  background: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: 10,
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14 }}>
                      {m.role === UserRole.LEADER ? '👑' : m.role === UserRole.SWEEPER ? '🛡️' : m.role === UserRole.NAVIGATOR ? '🧭' : '🏍️'}
                    </span>
                    <strong style={{ fontSize: 13, color: '#F8FAFC' }}>{m.name}</strong>
                    <span style={{ fontSize: 10, color: '#00E5FF', fontWeight: 700 }}>{m.role}</span>
                  </div>

                  <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                    Speed: {(m.speed || 0).toFixed(0)} km/h • Battery: {m.batteryLevel || 90}%
                  </div>
                </div>

                {m.latitude && m.longitude && (
                  <button
                    onClick={() => centerOnMember(m.latitude, m.longitude)}
                    className="btn btn-secondary"
                    style={{ padding: '6px 10px', fontSize: 11 }}
                    title="Center map on this rider"
                  >
                    <Crosshair size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Emergency / Alert Triggers */}
        <div style={{ padding: 16, borderTop: '1px solid #1E293B', display: 'flex', gap: 10 }}>
          <button
            onClick={onOpenQuickAlert}
            className="btn btn-secondary"
            style={{ flex: 1, padding: '10px' }}
          >
            ⚡ Quick Alert
          </button>
          <button
            onClick={onOpenSos}
            className="btn btn-danger"
            style={{ flex: 1, padding: '10px', fontWeight: 700 }}
          >
            🚨 SOS Distress
          </button>
        </div>
      </div>
    </div>
  );
}
