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
import { PRESET_ROUTE_BUNDLES, HALT_TYPE_META, formatDuration } from '../data/indianRoutes';
import {
  getGeoapifyTileUrl,
  getGeoapifyTileLayerOptions,
  fetchCurrentLocationGeoapify,
} from '../services/geoapify.service';
import {
  Radio,
  Crosshair,
  Play,
  Pause,
  AlertTriangle,
  Route,
  Sun,
  Moon,
  Clock,
  Navigation,
} from 'lucide-react';

interface MapPageProps {
  selectedTripId: string | null;
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
}

export function MapPage({ selectedTripId, onOpenSos, onOpenQuickAlert }: MapPageProps) {
  const { user } = useAuth();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const staticGroupRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [isSimulating, setIsSimulating] = useState(true);
  const [isTracking, setIsTracking] = useState(false);
  const [mapStyle, setMapStyle] = useState<'google' | 'dark'>('google');
  const [packSummary, setPackSummary] = useState<IPackStatusSummary | null>(null);
  const [separationAlert, setSeparationAlert] = useState<string | null>(null);

  useEffect(() => {
    fetchMyTrips().then((list) => {
      setTrips(list);
      if (selectedTripId) {
        const found = list.find((t) => t.id === selectedTripId);
        if (found) {
          setActiveTrip(found);
          return;
        }
      }
      const ongoing = list.find((t) => t.status === TripStatus.ACTIVE) || list[0] || null;
      setActiveTrip(ongoing);
    });
  }, [selectedTripId]);

  const getTripRouteCoords = useCallback((trip: ITrip | null) => {
    if (trip?.routeSummary?.coordinates?.length) {
      return trip.routeSummary.coordinates;
    }
    return PRESET_ROUTE_BUNDLES[2].route.coordinates;
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [23.9, 85.8],
      zoom: 7,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    tileLayerRef.current = L.tileLayer(
      getGeoapifyTileUrl('google'),
      getGeoapifyTileLayerOptions('google')
    ).addTo(map);

    staticGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      staticGroupRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);

    tileLayerRef.current = L.tileLayer(
      getGeoapifyTileUrl(mapStyle),
      getGeoapifyTileLayerOptions(mapStyle)
    ).addTo(map);
  }, [mapStyle]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = staticGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    const coords = getTripRouteCoords(activeTrip);
    const latLngs: [number, number][] = coords.map((c) => [c.latitude, c.longitude]);

    L.polyline(latLngs, { color: 'var(--primary)', weight: 8, opacity: 0.35 }).addTo(group);
    const line = L.polyline(latLngs, {
      color: 'var(--primary)',
      weight: 5,
      opacity: 0.95,
    }).addTo(group);

    if (latLngs.length > 0) {
      L.marker(latLngs[0], {
        icon: L.divIcon({
          html: `<div style="background:var(--primary);color:#FFFFFF;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid var(--bg-card);white-space:nowrap;">START: ${activeTrip?.origin?.name || 'Kolkata'}</div>`,
          iconAnchor: [40, 12],
        }),
      }).addTo(group);

      L.marker(latLngs[latLngs.length - 1], {
        icon: L.divIcon({
          html: `<div style="background:#B01A1A;color:#FFFFFF;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid var(--bg-card);white-space:nowrap;">DEST: ${activeTrip?.destination?.name || 'Benaras'}</div>`,
          iconAnchor: [40, 12],
        }),
      }).addTo(group);
    }

    (activeTrip?.halts || PRESET_ROUTE_BUNDLES[2].suggestedHalts).forEach((h) => {
      const meta = HALT_TYPE_META[h.type] || HALT_TYPE_META.lunch;
      L.marker([h.latitude, h.longitude], {
        icon: L.divIcon({
          html: `<div style="background:var(--bg-card);color:#252D29;padding:3px 8px;border-radius:14px;font-size:11px;font-weight:700;border:2px solid var(--primary);white-space:nowrap;">${meta.emoji} ${h.name.split(' ')[0]}</div>`,
          iconAnchor: [30, 12],
        }),
      })
        .bindPopup(`<strong>${meta.emoji} ${h.name}</strong><br/>${meta.label}`)
        .addTo(group);
    });

    map.fitBounds(line.getBounds(), { padding: [45, 45] });

    const p1 = coords[Math.min(2, coords.length - 1)];
    const p2 = coords[Math.min(3, coords.length - 1)] || p1;

    const demoMembers: IMemberLocationState[] = [
      {
        userId: 'demo-leader',
        name: 'Supratim (Captain)',
        role: UserRole.LEADER,
        latitude: p2.latitude,
        longitude: p2.longitude,
        heading: 295,
        speed: 62,
        batteryLevel: 94,
        distanceToLeaderMeters: 0,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
        etaMinutes: 215,
      },
      {
        userId: 'demo-nav',
        name: 'Kabir (Navigator)',
        role: UserRole.NAVIGATOR,
        latitude: p2.latitude - 0.03,
        longitude: p2.longitude + 0.04,
        heading: 295,
        speed: 60,
        batteryLevel: 88,
        distanceToLeaderMeters: 42,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
        etaMinutes: 218,
      },
      {
        userId: 'demo-member',
        name: 'Ananya (Rider)',
        role: UserRole.MEMBER,
        latitude: p1.latitude + 0.04,
        longitude: p1.longitude - 0.05,
        heading: 295,
        speed: 58,
        batteryLevel: 82,
        distanceToLeaderMeters: 85,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
        etaMinutes: 221,
      },
      {
        userId: 'demo-sweeper',
        name: 'Aarav (Sweeper)',
        role: UserRole.SWEEPER,
        latitude: p1.latitude,
        longitude: p1.longitude,
        heading: 295,
        speed: 56,
        batteryLevel: 91,
        distanceToLeaderMeters: 130,
        isStale: false,
        isConnected: true,
        lastUpdated: new Date().toISOString(),
        lastSeenTimestamp: Date.now(),
        etaMinutes: 224,
      },
    ];

    updateMapMarkers(demoMembers);
    setPackSummary({
      tripId: activeTrip?.id || 'demo-trip',
      packStatus: 'tight',
      totalMembersCount: demoMembers.length,
      activeMembersCount: demoMembers.length,
      maxSpreadMeters: 130,
      leaderToSweeperDistanceMeters: 130,
      members: demoMembers,
    });
  }, [activeTrip, getTripRouteCoords]);

  const toggleTracking = useCallback(async () => {
    if (!activeTrip || !user) return;
    if (isTracking) {
      packTrackingService.stopTracking();
      setIsTracking(false);
    } else {
      const userMember = activeTrip.members?.find((m) => m.userId === user.id);
      const role = userMember?.role || UserRole.LEADER;
      await packTrackingService.startTracking(
        activeTrip.id,
        { id: user.id, name: user.name },
        role,
        false,
        activeTrip.origin?.coordinates
      );
      setIsTracking(true);
      const ipLoc = await fetchCurrentLocationGeoapify();
      if (ipLoc) {
        mapInstanceRef.current?.flyTo([ipLoc.latitude, ipLoc.longitude], 11, { duration: 1.2 });
      }
    }
  }, [activeTrip, user, isTracking]);

  const handleLocateMe = async () => {
    const ipLoc = await fetchCurrentLocationGeoapify();
    const target = ipLoc || activeTrip?.origin?.coordinates || { latitude: 22.5726, longitude: 88.3639 };
    mapInstanceRef.current?.flyTo([target.latitude, target.longitude], 12, { duration: 1.2 });
  };

  useEffect(() => {
    let interval: any;
    if (isSimulating) {
      interval = setInterval(() => {
        setPackSummary((prev) => {
          if (!prev) return prev;
          const updated = prev.members.map((m, idx) => ({
            ...m,
            latitude: m.latitude + 0.002 + (Math.random() - 0.5) * 0.0005,
            longitude: m.longitude - 0.003 + (Math.random() - 0.5) * 0.0005,
            speed: Math.round(56 + Math.sin(Date.now() / 1400 + idx) * 7),
            lastUpdated: new Date().toISOString(),
          }));
          updateMapMarkers(updated);
          return {
            ...prev,
            members: updated,
            maxSpreadMeters: 115 + Math.floor(Math.random() * 25),
            leaderToSweeperDistanceMeters: 115 + Math.floor(Math.random() * 25),
          };
        });
      }, 2200);
    }
    return () => clearInterval(interval);
  }, [isSimulating]);

  useEffect(() => {
    const unsubUpdate = packTrackingService.onPackUpdate((incoming) => {
      setPackSummary((prev) => {
        if (!prev || prev.members.length <= 1) {
          updateMapMarkers(incoming.members);
          return incoming;
        }
        const mergedMap = new Map<string, IMemberLocationState>();
        prev.members.forEach((m) => mergedMap.set(m.userId, m));
        incoming.members.forEach((m) => {
          if (m.role === UserRole.LEADER) {
            mergedMap.delete('demo-leader');
            const oldDemo = markersRef.current.get('demo-leader');
            if (oldDemo) {
              oldDemo.remove();
              markersRef.current.delete('demo-leader');
            }
          }
          mergedMap.set(m.userId, m);
        });
        const mergedList = Array.from(mergedMap.values());
        updateMapMarkers(mergedList);
        return {
          ...prev,
          packStatus: mergedList.length > 1 ? 'tight' : incoming.packStatus,
          totalMembersCount: mergedList.length,
          activeMembersCount: mergedList.filter((m) => m.isConnected).length,
          members: mergedList,
        };
      });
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

  const updateMapMarkers = (members: IMemberLocationState[]) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    members.forEach((m) => {
      if (!m.latitude || !m.longitude) return;
      const { latitude, longitude, speed } = m;
      let marker = markersRef.current.get(m.userId);

      const roleIcon = m.role === UserRole.LEADER ? '👑' : m.role === UserRole.SWEEPER ? '🛡️' : m.role === UserRole.NAVIGATOR ? '🧭' : '🏍️';
      const roleColor = m.role === UserRole.LEADER ? 'var(--primary)' : m.role === UserRole.SWEEPER ? 'var(--secondary)' : m.role === UserRole.NAVIGATOR ? 'var(--primary)' : 'var(--border-color)';

      const customHtmlIcon = L.divIcon({
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
            <div style="
              background: var(--bg-card); border: 2.5px solid ${roleColor}; border-radius: 50%;
              width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;
              font-size: 17px; box-shadow: 0 4px 12px rgba(0,0,0,0.45);
            ">${roleIcon}</div>
            <div style="
              margin-top: 3px; background: var(--bg-card); border: 1px solid ${roleColor};
              padding: 1px 6px; border-radius: 10px; font-size: 10px; font-weight: 700;
              color: var(--text-primary); white-space: nowrap;
            ">${m.name.split(' ')[0]} • ${Math.round(speed || 0)} km/h</div>
          </div>
        `,
        iconSize: [0, 0],
      });

      if (!marker) {
        marker = L.marker([latitude, longitude], { icon: customHtmlIcon, zIndexOffset: 500 }).addTo(map);
        marker.bindPopup(`
          <div style="font-family: system-ui; padding: 4px;">
            <strong style="color: ${roleColor};">${m.name} (${m.role || 'Member'})</strong><br/>
            Speed: ${(speed || 0).toFixed(0)} km/h<br/>
            Battery: ${m.batteryLevel || 90}%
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
    mapInstanceRef.current?.flyTo([lat, lng], 11, { duration: 1.1 });
  };

  return (
    <div className="pl-split-map">
      {separationAlert && (
        <div style={{
          position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
          background: 'var(--danger)', color: '#FFF', padding: '10px 20px', borderRadius: 999,
          fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, boxShadow: 'var(--shadow-lg)',
        }}>
          <AlertTriangle size={16} />
          <span>{separationAlert}</span>
        </div>
      )}

      {/* Map Canvas */}
      <div className="pl-split-map-canvas" style={{ flex: 1, height: '100%', position: 'relative' }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

        {/* Floating Map Toolbar */}
        <div style={{
          position: 'absolute', top: 14, left: 14, right: 14, zIndex: 400,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap',
          pointerEvents: 'none',
        }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', pointerEvents: 'auto' }}>
            <select
              className="input"
              style={{ width: 235, background: 'var(--bg-secondary)', fontWeight: 600 }}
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
              style={{ padding: '8px 14px', fontSize: 12 }}
            >
              {isTracking ? <Pause size={14} /> : <Play size={14} />}
              <span>{isTracking ? 'Pause GPS' : 'Live GPS'}</span>
            </button>

            <button
              onClick={handleLocateMe}
              className="btn btn-secondary"
              style={{ padding: '8px 12px', fontSize: 12 }}
            >
              <Crosshair size={14} color="var(--primary)" />
              <span>My Location</span>
            </button>

            <button
              onClick={() => setIsSimulating(!isSimulating)}
              className="btn btn-secondary"
              style={{
                padding: '8px 13px', fontSize: 12,
                borderColor: isSimulating ? 'rgba(37, 196, 122, 0.5)' : 'var(--border-color)',
                background: isSimulating ? 'var(--success-tint)' : 'var(--bg-secondary)',
                color: isSimulating ? 'var(--success)' : 'var(--text-primary)',
              }}
            >
              <Route size={14} />
              <span>{isSimulating ? 'Convoy Moving' : 'Simulate'}</span>
            </button>
          </div>

          <div style={{
            pointerEvents: 'auto', display: 'flex', background: 'var(--bg-card)',
            border: '1px solid var(--border-color)', borderRadius: 10, padding: 3, boxShadow: 'var(--shadow-md)',
          }}>
            <button
              onClick={() => setMapStyle('google')}
              style={{
                padding: '6px 10px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 11.5, fontWeight: 700,
                background: mapStyle === 'google' ? 'var(--primary)' : 'transparent',
                color: mapStyle === 'google' ? '#FFFFFF' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <Sun size={12} /> Day
            </button>
            <button
              onClick={() => setMapStyle('dark')}
              style={{
                padding: '6px 10px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 11.5, fontWeight: 700,
                background: mapStyle === 'dark' ? 'var(--secondary)' : 'transparent',
                color: mapStyle === 'dark' ? '#FFFFFF' : 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <Moon size={12} /> Night
            </button>
          </div>
        </div>
      </div>

      {/* Right Expedition Telemetry Panel */}
      <aside className="pl-map-side-panel">
        <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Radio size={16} color="var(--primary)" />
              <h2 style={{ fontSize: 15, fontWeight: 800 }}>Expedition Control</h2>
            </div>
            <span className="badge badge-active" style={{ fontSize: 10 }}>
              <span className="pulsing-dot" style={{ width: 6, height: 6 }} />
              {packSummary?.packStatus || 'TIGHT'}
            </span>
          </div>

          <div style={{ fontSize: 12.5, color: 'var(--text-primary)', fontWeight: 600, marginTop: 6 }}>
            {activeTrip?.name || 'Kolkata ➔ Benaras Convoy'}
          </div>
          {activeTrip?.routeSummary && (
            <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--secondary)', fontFamily: 'var(--font-mono)' }}>
                <Navigation size={11} /> {activeTrip.routeSummary.distanceKm} km
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={11} /> {formatDuration(activeTrip.routeSummary.durationMinutes)}
              </span>
            </div>
          )}
        </div>

        {/* Telemetry Metrics */}
        <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{ background: 'var(--bg-card)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700 }}>FORMATION</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--success)', marginTop: 2, textTransform: 'uppercase' }}>
              {packSummary?.packStatus || 'TIGHT'}
            </div>
          </div>

          <div style={{ background: 'var(--bg-card)', padding: '10px 12px', borderRadius: 10, border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700 }}>PACK SPREAD</div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--secondary)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
              {packSummary?.maxSpreadMeters || 120}m
            </div>
          </div>
        </div>

        {/* Participant Cards */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 14px 14px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10, letterSpacing: '0.05em' }}>
            PARTICIPANTS ({packSummary?.members?.length || 0})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {packSummary?.members?.map((m) => (
              <div
                key={m.userId}
                style={{
                  background: 'var(--bg-card)', border: '1px solid var(--border-color)',
                  borderRadius: 10, padding: '10px 12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{m.role === UserRole.LEADER ? '👑' : m.role === UserRole.SWEEPER ? '🛡️' : m.role === UserRole.NAVIGATOR ? '🧭' : '🏍️'}</span>
                    <strong style={{ fontSize: 13 }}>{m.name}</strong>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                    {Math.round(m.speed || 0)} km/h • Bat {m.batteryLevel || 90}%
                    {m.distanceToLeaderMeters ? ` • +${m.distanceToLeaderMeters}m` : ' • Lead'}
                  </div>
                </div>
                <button
                  onClick={() => centerOnMember(m.latitude, m.longitude)}
                  className="btn btn-secondary"
                  style={{ padding: '6px 9px', fontSize: 11 }}
                  title="Locate on map"
                >
                  <Crosshair size={13} color="var(--primary)" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: 14, borderTop: '1px solid var(--border-color)', display: 'flex', gap: 10 }}>
          <button onClick={onOpenQuickAlert} className="btn btn-secondary" style={{ flex: 1, padding: '10px' }}>
            Quick Alert
          </button>
          <button onClick={onOpenSos} className="btn btn-danger" style={{ flex: 1, padding: '10px' }}>
            SOS Beacon
          </button>
        </div>
      </aside>
    </div>
  );
}
