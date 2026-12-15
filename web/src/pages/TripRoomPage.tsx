import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ITrip,
  ITripHalt,
  IExpense,
  IExpenseSummary,
  TripStatus,
  UserRole,
  QuickAlertType,
  ExpenseCategory,
  EXPENSE_CATEGORY_LABELS,
} from '@packleader/shared';
import { fetchTripById, updateTripStatus, updateTrip } from '../services/trip.api';
import { fetchTripExpenses, fetchTripExpenseSummary, createExpense } from '../services/expense.api';
import { quickAlertService } from '../services/quick-alert.service';
import { useAuth } from '../contexts/AuthContext';
import {
  HALT_TYPE_META,
  formatDuration,
  getDownloadedOfflineMaps,
  PRESET_ROUTE_BUNDLES,
} from '../data/indianRoutes';
import { getGeoapifyTileUrl, getGeoapifyAttribution } from '../services/geoapify.service';
import {
  ArrowLeft,
  Copy,
  Check,
  Bike,
  Car,
  Rocket,
  CheckCircle2,
  MapPin,
  Navigation,
  Crosshair,
  ShieldAlert,
  Fuel,
  AlertTriangle,
  OctagonAlert,
  RotateCcw,
  CloudRain,
  ShieldCheck,
  Plus,
  Users,
  WifiOff,
  Sun,
  Moon,
  Link2,
} from 'lucide-react';

interface TripRoomPageProps {
  tripId: string;
  onBack: () => void;
  onOpenSos: (tripId: string) => void;
}

interface LivePinState {
  id: string;
  name: string;
  role: UserRole;
  avatarEmoji: string;
  color: string;
  latitude: number;
  longitude: number;
  speedKmh: number;
  progressIndex: number;
}

const DEMO_SQUAD_NAMES = [
  { name: 'Aarav Sen', role: UserRole.SWEEPER, avatar: '🛡️', color: '#3D83B9' },
  { name: 'Kabir Roy', role: UserRole.NAVIGATOR, avatar: '🧭', color: '#25C47A' },
  { name: 'Ananya Das', role: UserRole.MEMBER, avatar: '🏍️', color: '#FF9D24' },
  { name: 'Rohan Verma', role: UserRole.MEMBER, avatar: '🏍️', color: '#6DB3E8' },
  { name: 'Priya Nair', role: UserRole.MEMBER, avatar: '🏍️', color: '#A0AAB8' },
];

export function TripRoomPage({ tripId, onBack, onOpenSos }: TripRoomPageProps) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<ITrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [leftTab, setLeftTab] = useState<'overview' | 'alerts' | 'cost'>('overview');
  const [mapStyle, setMapStyle] = useState<'google' | 'dark'>('google');

  const [livePins, setLivePins] = useState<LivePinState[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{ title: string; sender: string; color: string } | null>(null);
  const [alertLog, setAlertLog] = useState<{ id: string; msg: string; time: string; color: string }[]>([]);

  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [expenseSummary, setExpenseSummary] = useState<IExpenseSummary | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>(ExpenseCategory.FUEL);
  const [savingExp, setSavingExp] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const staticLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const memberMarkersRef = useRef<Map<string, L.Marker>>(new Map());

  const loadRoomData = useCallback(async () => {
    try {
      const [t, expList, expSum] = await Promise.all([
        fetchTripById(tripId),
        fetchTripExpenses(tripId).catch(() => []),
        fetchTripExpenseSummary(tripId).catch(() => null),
      ]);
      setTrip(t);
      setExpenses(expList);
      setExpenseSummary(expSum);
    } catch (err) {
      console.warn('Failed to load trip room:', err);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadRoomData();
  }, [loadRoomData]);

  useEffect(() => {
    const unsub = quickAlertService.onAlert((alert) => {
      setActiveAlertBanner({
        title: alert.message || alert.type,
        sender: alert.senderName || 'Convoy Rider',
        color: '#FF8A00',
      });
      setAlertLog((prev) => [
        {
          id: String(Date.now()),
          msg: `${alert.senderName || 'Rider'}: ${alert.message}`,
          time: new Date().toLocaleTimeString(),
          color: '#FF8A00',
        },
        ...prev.slice(0, 12),
      ]);
      setTimeout(() => setActiveAlertBanner(null), 6000);
    });
    return unsub;
  }, []);

  const getRouteCoordinates = useCallback((t: ITrip) => {
    if (t.routeSummary?.coordinates && t.routeSummary.coordinates.length >= 2) {
      return t.routeSummary.coordinates;
    }
    const dName = (t.destination?.name || '').toLowerCase();
    if (dName.includes('himachal') || dName.includes('manali')) {
      return PRESET_ROUTE_BUNDLES[0].route.coordinates;
    }
    if (dName.includes('benaras') || dName.includes('varanasi')) {
      return PRESET_ROUTE_BUNDLES[2].route.coordinates;
    }
    return [
      t.origin?.coordinates || { latitude: 22.5726, longitude: 88.3639 },
      t.destination?.coordinates || { latitude: 25.3176, longitude: 82.9739 },
    ];
  }, []);

  const getDistanceKm = (t: ITrip) => {
    if (t.routeSummary?.distanceKm) return t.routeSummary.distanceKm;
    const dName = (t.destination?.name || '').toLowerCase();
    if (dName.includes('himachal') || dName.includes('manali')) return 1915;
    if (dName.includes('benaras') || dName.includes('varanasi')) return 685;
    return 420;
  };

  const getDurationMins = (t: ITrip) => {
    if (t.routeSummary?.durationMinutes) return t.routeSummary.durationMinutes;
    const dName = (t.destination?.name || '').toLowerCase();
    if (dName.includes('himachal') || dName.includes('manali')) return 1950;
    if (dName.includes('benaras') || dName.includes('varanasi')) return 700;
    return 480;
  };

  const buildCrewRoster = useCallback((t: ITrip) => {
    const baseMembers = (t.members || []).map((m, idx) => ({
      id: m.userId,
      name: m.name,
      role: m.role,
      isLeader: m.userId === t.leader || m.role === UserRole.LEADER,
      joined: true,
      avatar:
        m.userId === t.leader || m.role === UserRole.LEADER
          ? '👑'
          : m.role === UserRole.SWEEPER
            ? '🛡️'
            : m.role === UserRole.NAVIGATOR
              ? '🧭'
              : t.vehicleType === 'car'
                ? '🚗'
                : '🏍️',
      color:
        m.userId === t.leader || m.role === UserRole.LEADER
          ? '#FF8A00'
          : m.role === UserRole.SWEEPER
            ? '#3D83B9'
            : m.role === UserRole.NAVIGATOR
              ? '#25C47A'
              : DEMO_SQUAD_NAMES[idx % DEMO_SQUAD_NAMES.length].color,
    }));

    const targetCount = Math.max(baseMembers.length, t.plannedMemberCount || baseMembers.length);
    const fullList = [...baseMembers];

    let demoIdx = 0;
    while (fullList.length < targetCount && demoIdx < DEMO_SQUAD_NAMES.length) {
      const sample = DEMO_SQUAD_NAMES[demoIdx];
      if (!fullList.some((x) => x.name === sample.name)) {
        fullList.push({
          id: `crew-slot-${demoIdx}`,
          name: `${sample.name} (Crew)`,
          role: sample.role,
          isLeader: false,
          joined: true,
          avatar: t.vehicleType === 'car' && sample.avatar === '🏍️' ? '🚗' : sample.avatar,
          color: sample.color,
        });
      }
      demoIdx++;
    }

    return fullList;
  }, []);

  useEffect(() => {
    if (!trip || !mapContainerRef.current || mapRef.current) return;

    const coords = getRouteCoordinates(trip);
    const start = coords[0];

    const map = L.map(mapContainerRef.current, {
      center: [start.latitude, start.longitude],
      zoom: 7,
      zoomControl: true,
    });

    tileLayerRef.current = L.tileLayer(getGeoapifyTileUrl(mapStyle), {
      attribution: getGeoapifyAttribution(),
      maxZoom: 19,
    }).addTo(map);

    staticLayerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      staticLayerGroupRef.current = null;
      memberMarkersRef.current.clear();
    };
  }, [trip?.id]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);

    tileLayerRef.current = L.tileLayer(getGeoapifyTileUrl(mapStyle), {
      attribution: getGeoapifyAttribution(),
      maxZoom: 19,
    }).addTo(map);
  }, [mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    const group = staticLayerGroupRef.current;
    if (!trip || !map || !group) return;

    group.clearLayers();
    const coords = getRouteCoordinates(trip);
    const latLngs: [number, number][] = coords.map((c) => [c.latitude, c.longitude]);

    L.polyline(latLngs, { color: '#7C2D12', weight: 9, opacity: 0.35 }).addTo(group);
    const mainLine = L.polyline(latLngs, {
      color: '#FF8A00',
      weight: 5,
      opacity: 0.96,
    }).addTo(group);

    if (latLngs.length > 0) {
      L.marker(latLngs[0], {
        icon: L.divIcon({
          html: `<div style="background:#25C47A;color:#0B1018;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #F5F7FA;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">START: ${trip.origin?.name || 'Origin'}</div>`,
          iconAnchor: [45, 14],
        }),
      })
        .bindPopup(`<strong>Starting Point</strong><br/>${trip.origin?.name}<br/>${trip.origin?.address || ''}`)
        .addTo(group);

      L.marker(latLngs[latLngs.length - 1], {
        icon: L.divIcon({
          html: `<div style="background:#F04444;color:#FFFFFF;padding:4px 10px;border-radius:16px;font-weight:800;font-size:11px;border:2px solid #F5F7FA;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">DEST: ${trip.destination?.name || 'Destination'}</div>`,
          iconAnchor: [45, 14],
        }),
      })
        .bindPopup(`<strong>Destination</strong><br/>${trip.destination?.name}<br/>${trip.destination?.address || ''}`)
        .addTo(group);
    }

    (trip.halts || []).forEach((halt: ITripHalt) => {
      const meta = HALT_TYPE_META[halt.type] || HALT_TYPE_META.lunch;
      L.marker([halt.latitude, halt.longitude], {
        icon: L.divIcon({
          html: `<div style="background:#151F2C;color:#F5F7FA;padding:4px 9px;border-radius:16px;font-size:11px;font-weight:700;border:2px solid #FF8A00;box-shadow:0 4px 12px rgba(0,0,0,0.45);white-space:nowrap;">${meta.emoji} ${halt.name.split(' ')[0]}</div>`,
          iconAnchor: [34, 12],
        }),
      })
        .bindPopup(`
          <div style="font-family:system-ui;">
            <strong style="color:#FF8A00;">${meta.emoji} ${meta.label}</strong><br/>
            <strong>${halt.name}</strong><br/>
            ${halt.notes || ''}
          </div>
        `)
        .addTo(group);
    });

    map.fitBounds(mainLine.getBounds(), { padding: [50, 50] });
  }, [trip, getRouteCoordinates]);

  useEffect(() => {
    if (!trip || trip.status !== TripStatus.ACTIVE) {
      memberMarkersRef.current.forEach((m) => m.remove());
      memberMarkersRef.current.clear();
      setLivePins([]);
      return;
    }

    const coords = getRouteCoordinates(trip);
    const crew = buildCrewRoster(trip);

    const initialPins: LivePinState[] = crew.map((member, idx) => {
      const segIdx = Math.min(coords.length - 2, Math.floor(idx / 2));
      const p1 = coords[segIdx] || coords[0];
      const p2 = coords[segIdx + 1] || p1;
      const frac = 0.25 + (crew.length - idx) * 0.08;
      const clampedFrac = Math.max(0.05, Math.min(0.95, frac));

      return {
        id: member.id,
        name: member.name.split(' ')[0],
        role: member.role,
        avatarEmoji: member.avatar,
        color: member.color,
        latitude: p1.latitude + (p2.latitude - p1.latitude) * clampedFrac,
        longitude: p1.longitude + (p2.longitude - p1.longitude) * clampedFrac,
        speedKmh: 58 - idx * 2,
        progressIndex: segIdx + clampedFrac,
      };
    });

    setLivePins(initialPins);

    const timer = setInterval(() => {
      setLivePins((prevPins) =>
        prevPins.map((pin, idx) => {
          const totalSegments = Math.max(1, coords.length - 1);
          let nextProg = pin.progressIndex + 0.035;
          if (nextProg >= totalSegments) {
            nextProg = 0.08 + (prevPins.length - idx) * 0.04;
          }
          const seg = Math.min(totalSegments - 1, Math.floor(nextProg));
          const frac = nextProg - seg;
          const p1 = coords[seg];
          const p2 = coords[seg + 1] || p1;
          const jitterLat = (Math.random() - 0.5) * 0.002;
          const jitterLng = (Math.random() - 0.5) * 0.002;

          return {
            ...pin,
            latitude: p1.latitude + (p2.latitude - p1.latitude) * frac + jitterLat,
            longitude: p1.longitude + (p2.longitude - p1.longitude) * frac + jitterLng,
            speedKmh: Math.round(54 + Math.sin(Date.now() / 1200 + idx) * 7),
            progressIndex: nextProg,
          };
        })
      );
    }, 2200);

    return () => clearInterval(timer);
  }, [trip?.status, trip?.id, trip?.members?.length, trip?.plannedMemberCount, buildCrewRoster, getRouteCoordinates]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    livePins.forEach((pin) => {
      let marker = memberMarkersRef.current.get(pin.id);

      const html = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="
            width: 36px; height: 36px; border-radius: 50%; background: #151F2C;
            border: 2.5px solid ${pin.color}; display: flex; align-items: center; justify-content: center;
            font-size: 17px; box-shadow: 0 4px 12px rgba(0,0,0,0.45);
          ">${pin.avatarEmoji}</div>
          <div style="
            margin-top: 3px; background: #0B1018; color: #F5F7FA; border: 1px solid ${pin.color};
            padding: 1px 7px; border-radius: 10px; font-size: 10px; font-weight: 700; white-space: nowrap;
          ">${pin.name} • ${pin.speedKmh} km/h</div>
        </div>
      `;

      const icon = L.divIcon({ html, iconSize: [0, 0] });

      if (!marker) {
        marker = L.marker([pin.latitude, pin.longitude], { icon, zIndexOffset: 500 }).addTo(map);
        marker.bindPopup(`
          <div style="font-family:system-ui;">
            <strong style="color:${pin.color};">${pin.avatarEmoji} ${pin.name} (${pin.role})</strong><br/>
            Speed: <strong>${pin.speedKmh} km/h</strong><br/>
            Status: Active on route
          </div>
        `);
        memberMarkersRef.current.set(pin.id, marker);
      } else {
        marker.setLatLng([pin.latitude, pin.longitude]);
        marker.setIcon(icon);
      }
    });
  }, [livePins]);

  const handleCopyCode = () => {
    if (!trip) return;
    navigator.clipboard.writeText(trip.inviteCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    if (!trip) return;
    const link = `${window.location.origin}/?join=${trip.inviteCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleLaunchTrip = async () => {
    if (!trip) return;
    setLaunching(true);
    try {
      const updated = await updateTripStatus(trip.id, TripStatus.ACTIVE);
      setTrip(updated);
      setActiveAlertBanner({
        title: 'Expedition Launched — Live participant tracking active.',
        sender: user?.name || 'Captain',
        color: '#25C47A',
      });
      setTimeout(() => setActiveAlertBanner(null), 5000);
    } catch (err: any) {
      alert(err.message || 'Could not launch trip');
    } finally {
      setLaunching(false);
    }
  };

  const handleCompleteTrip = async () => {
    if (!trip) return;
    setLaunching(true);
    try {
      const updated = await updateTripStatus(trip.id, TripStatus.COMPLETED);
      setTrip(updated);
    } catch (err: any) {
      alert(err.message || 'Could not complete trip');
    } finally {
      setLaunching(false);
    }
  };

  const handleAddMemberSlot = async () => {
    if (!trip) return;
    const nextCount = (trip.plannedMemberCount || trip.members.length) + 1;
    try {
      const updated = await updateTrip(trip.id, { plannedMemberCount: nextCount });
      setTrip(updated);
    } catch {
      // ignore if non-leader
    }
  };

  const handleSendRoomAlert = (type: QuickAlertType, label: string, color: string) => {
    if (!trip || !user) return;
    quickAlertService.sendAlert(trip.id, type, { id: user.id, name: user.name }, trip.origin?.coordinates);
    setActiveAlertBanner({ title: label, sender: user.name, color });
    setAlertLog((prev) => [
      { id: String(Date.now()), msg: `${user.name}: ${label}`, time: new Date().toLocaleTimeString(), color },
      ...prev.slice(0, 12),
    ]);
    setTimeout(() => setActiveAlertBanner(null), 5500);
  };

  const handleAddQuickExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trip || !user) return;
    const amt = parseFloat(expAmt);
    if (isNaN(amt) || amt <= 0) return;

    setSavingExp(true);
    try {
      const participantIds = trip.members.map((m) => m.userId);
      await createExpense({
        tripId: trip.id,
        description: expDesc.trim(),
        amount: amt,
        currency: 'INR',
        category: expCat,
        date: new Date().toISOString(),
        participantIds: participantIds.length > 0 ? participantIds : [user.id],
      });
      setExpDesc('');
      setExpAmt('');
      setShowAddExpense(false);
      await loadRoomData();
    } catch (err: any) {
      alert(err.message || 'Failed to add expense');
    } finally {
      setSavingExp(false);
    }
  };

  const focusOnMemberPin = (pinId: string) => {
    const pin = livePins.find((p) => p.id === pinId);
    if (pin && mapRef.current) {
      mapRef.current.flyTo([pin.latitude, pin.longitude], 11, { duration: 1 });
      memberMarkersRef.current.get(pin.id)?.openPopup();
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading Expedition Room...
      </div>
    );
  }

  if (!trip) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <p style={{ color: 'var(--danger)', marginBottom: 16 }}>Trip Room not found.</p>
        <button onClick={onBack} className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  const isLeader = user && trip.leader === user.id;
  const crewRoster = buildCrewRoster(trip);
  const distanceKm = getDistanceKm(trip);
  const durationMins = getDurationMins(trip);
  const inviteLink = `${window.location.origin}/?join=${trip.inviteCode}`;
  const downloadedMaps = getDownloadedOfflineMaps();
  const hasOfflineReady = trip.offlineMapCached || Object.keys(downloadedMaps).length > 0;

  return (
    <div className="pl-split-room">
      {/* LEFT HALF */}
      <div style={{
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg-secondary)',
        borderRight: '1px solid var(--border-color)',
        padding: '18px 20px 28px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={onBack}
            style={{
              background: 'none', border: 'none', color: 'var(--orange-primary)',
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} /> Back to Dashboard
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {hasOfflineReady && (
              <span className="badge badge-active" style={{ fontSize: 10 }}>
                <WifiOff size={11} /> Offline Ready
              </span>
            )}
            <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
              {trip.status === TripStatus.ACTIVE && <span className="pulsing-dot" style={{ width: 6, height: 6 }} />}
              {trip.status === TripStatus.ACTIVE ? 'Live' : trip.status}
            </span>
          </div>
        </div>

        {/* Trip Name & Corridor */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--orange-secondary)', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
            {trip.vehicleType === 'car' ? <Car size={14} /> : <Bike size={14} />}
            <span>{trip.vehicleType === 'car' ? 'CAR EXPEDITION' : 'BIKE EXPEDITION'}</span>
            <span>•</span>
            <span>{trip.origin?.name} ➔ {trip.destination?.name}</span>
          </div>
          <h1 style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.25 }}>{trip.name}</h1>
        </div>

        {/* Invite Code & Invite Link */}
        <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>INVITE CODE</div>
              <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)', letterSpacing: '3px' }}>
                {trip.inviteCode}
              </div>
            </div>
            <button onClick={handleCopyCode} className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: 12, minWidth: 112 }}>
              {copiedCode ? <Check size={14} color="#25C47A" /> : <Copy size={14} />}
              <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          <div style={{ height: 1, background: 'var(--border-color)' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>INVITE LINK</div>
              <div style={{
                fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 250
              }}>
                {inviteLink}
              </div>
            </div>
            <button onClick={handleCopyLink} className="btn btn-secondary" style={{ padding: '7px 12px', fontSize: 12, minWidth: 112 }}>
              {copiedLink ? <Check size={14} color="#25C47A" /> : <Link2 size={14} />}
              <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Captain Launch / Status Control */}
        {isLeader && trip.status === TripStatus.PLANNED && (
          <button
            disabled={launching}
            onClick={handleLaunchTrip}
            className="btn btn-launch"
            style={{ width: '100%', padding: '13px 18px', fontSize: 14 }}
          >
            <Rocket size={17} />
            <span>{launching ? 'Launching Expedition...' : 'Launch Trip & Start Live Tracking'}</span>
          </button>
        )}

        {isLeader && trip.status === TripStatus.ACTIVE && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            padding: '10px 13px', borderRadius: 10,
            background: 'var(--success-tint)', border: '1px solid rgba(37, 196, 122, 0.35)',
          }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pulsing-dot" /> Live Tracking Active
            </span>
            <button
              disabled={launching}
              onClick={handleCompleteTrip}
              className="btn btn-secondary"
              style={{ padding: '5px 11px', fontSize: 11.5, color: 'var(--success)', borderColor: 'rgba(37,196,122,0.4)' }}
            >
              <CheckCircle2 size={13} /> Finish Trip
            </button>
          </div>
        )}

        {/* Sub-tabs */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4,
          background: 'var(--bg-main)', padding: 4, borderRadius: 10, border: '1px solid var(--border-color)',
        }}>
          <button
            onClick={() => setLeftTab('overview')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'overview' ? 'var(--bg-elevated)' : 'transparent',
              color: leftTab === 'overview' ? 'var(--orange-primary)' : 'var(--text-secondary)',
            }}
          >
            Members & Halts
          </button>
          <button
            onClick={() => setLeftTab('alerts')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'alerts' ? 'var(--bg-elevated)' : 'transparent',
              color: leftTab === 'alerts' ? 'var(--orange-secondary)' : 'var(--text-secondary)',
            }}
          >
            Alerts & SOS
          </button>
          <button
            onClick={() => setLeftTab('cost')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'cost' ? 'var(--bg-elevated)' : 'transparent',
              color: leftTab === 'cost' ? 'var(--success)' : 'var(--text-secondary)',
            }}
          >
            Cost Split
          </button>
        </div>

        {/* TAB 1: Members & Halts */}
        {leftTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: 15 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Users size={15} color="#FF8A00" />
                  <span>Crew Roster ({crewRoster.length})</span>
                </h2>
                {isLeader && (
                  <button onClick={handleAddMemberSlot} className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: 11 }}>
                    <Plus size={12} /> Add Slot
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {crewRoster.map((member) => {
                  const livePin = livePins.find((p) => p.id === member.id);
                  return (
                    <div
                      key={member.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '9px 11px', borderRadius: 10, background: 'var(--bg-secondary)',
                        border: `1px solid ${member.isLeader ? 'var(--orange-border)' : 'var(--border-color)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-card)',
                          border: `2px solid ${member.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15
                        }}>
                          {member.avatar}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{member.name}</span>
                            {member.isLeader && (
                              <span style={{
                                fontSize: 9.5, fontWeight: 700, color: 'var(--orange-primary)',
                                background: 'var(--orange-tint)', padding: '1px 6px', borderRadius: 6
                              }}>CAPTAIN</span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            {member.role.toUpperCase()}
                            {livePin ? ` • ${livePin.speedKmh} km/h` : ''}
                          </div>
                        </div>
                      </div>

                      {livePin && (
                        <button
                          onClick={() => focusOnMemberPin(livePin.id)}
                          className="btn btn-secondary"
                          style={{ padding: '5px 9px', fontSize: 11 }}
                        >
                          <Crosshair size={12} color="#FF8A00" /> Locate
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="card" style={{ padding: 15 }}>
              <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Navigation size={15} color="#3D83B9" />
                <span>Route & Planned Halts ({(trip.halts || []).length})</span>
              </h2>

              {trip.routeSummary?.highways && (
                <div style={{ fontSize: 12, color: 'var(--orange-secondary)', fontWeight: 700, marginBottom: 8 }}>
                  {trip.routeSummary.highways}
                </div>
              )}

              {trip.routeSummary?.viaCities && trip.routeSummary.viaCities.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
                  {trip.routeSummary.viaCities.map((c, idx) => (
                    <span key={`${c}-${idx}`} style={{
                      fontSize: 10.5, color: 'var(--text-secondary)', background: 'var(--bg-secondary)',
                      padding: '2px 7px', borderRadius: 6, border: '1px solid var(--border-color)'
                    }}>
                      {c}{idx < trip.routeSummary!.viaCities.length - 1 ? ' →' : ''}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(trip.halts || []).length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Direct route with no halts configured.</p>
                ) : (
                  (trip.halts || []).map((h) => {
                    const meta = HALT_TYPE_META[h.type] || HALT_TYPE_META.lunch;
                    return (
                      <div
                        key={h.id}
                        onClick={() => mapRef.current?.flyTo([h.latitude, h.longitude], 11, { duration: 1 })}
                        style={{
                          cursor: 'pointer', padding: '9px 11px', borderRadius: 9,
                          background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                          display: 'flex', alignItems: 'center', gap: 10,
                        }}
                      >
                        <span style={{ fontSize: 17 }}>{meta.emoji}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{h.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            <strong style={{ color: 'var(--orange-secondary)' }}>{meta.label}</strong> • {h.notes || ''}
                          </div>
                        </div>
                        <MapPin size={13} color="#FF8A00" />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Alerts & SOS */}
        {leftTab === 'alerts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="card" style={{ padding: 15 }}>
              <h2 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Convoy Safety & Tactical Alerts</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
                Broadcast advisories or trigger an SOS distress signal to all group members.
              </p>

              <button
                onClick={() => onOpenSos(trip.id)}
                className="btn btn-danger"
                style={{ width: '100%', padding: '11px', marginBottom: 12 }}
              >
                <ShieldAlert size={16} /> Trigger Emergency SOS Beacon
              </button>

              <div className="pl-two-col" style={{ gap: 8 }}>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.LOW_FUEL, 'Low Fuel — Refuel Stop Needed', '#FF8A00')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <Fuel size={14} color="#FF8A00" /> Low Fuel
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.OBSTACLE_AHEAD, 'Obstacle / Road Hazard Ahead', '#FF9D24')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <AlertTriangle size={14} color="#FF9D24" /> Obstacle
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.PULL_OVER, 'Pull Over — Safe Shoulder Stop', '#F04444')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <OctagonAlert size={14} color="#F04444" /> Pull Over
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.REGROUP, 'Regroup — Close Convoy Gap', '#3D83B9')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <RotateCcw size={14} color="#3D83B9" /> Regroup
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.HAZARD_WEATHER, 'Weather / Visibility Hazard', '#6DB3E8')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <CloudRain size={14} color="#6DB3E8" /> Weather
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.POLICE_TRAP, 'Checkpoint / Police Ahead', '#A0AAB8')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '9px', justifyContent: 'flex-start' }}
                >
                  <ShieldCheck size={14} color="#A0AAB8" /> Police
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 15 }}>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Broadcast Log ({alertLog.length})
              </div>
              {alertLog.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No alerts sent yet during this session.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {alertLog.map((a) => (
                    <div key={a.id} style={{
                      padding: '8px 10px', borderRadius: 8, background: 'var(--bg-secondary)',
                      borderLeft: `3px solid ${a.color}`, fontSize: 12, display: 'flex', justifyContent: 'space-between'
                    }}>
                      <span>{a.msg}</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{a.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Cost Breakdown */}
        {leftTab === 'cost' && (
          <div className="card" style={{ padding: 15 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', fontWeight: 700 }}>TOTAL TRIP COST</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>
                  ₹{expenseSummary?.totalTripCost?.toLocaleString('en-IN') || '0'}
                </div>
              </div>
              <button onClick={() => setShowAddExpense(!showAddExpense)} className="btn btn-primary" style={{ padding: '7px 12px', fontSize: 12 }}>
                <Plus size={14} /> Add Expense
              </button>
            </div>

            {showAddExpense && (
              <form onSubmit={handleAddQuickExpense} style={{
                background: 'var(--bg-secondary)', padding: 12, borderRadius: 10, marginBottom: 14,
                border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 8
              }}>
                <input
                  type="text" required className="input"
                  placeholder="Description (e.g. Fuel at Asansol)"
                  value={expDesc} onChange={(e) => setExpDesc(e.target.value)}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    type="number" required min="1" className="input"
                    placeholder="Amount (₹)"
                    value={expAmt} onChange={(e) => setExpAmt(e.target.value)}
                  />
                  <select className="input" value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}>
                    <option value={ExpenseCategory.FUEL}>Fuel</option>
                    <option value={ExpenseCategory.FOOD}>Food</option>
                    <option value={ExpenseCategory.ACCOMMODATION}>Night Halt</option>
                    <option value={ExpenseCategory.TOLL}>Toll</option>
                    <option value={ExpenseCategory.OTHER}>Other</option>
                  </select>
                </div>
                <button type="submit" disabled={savingExp} className="btn btn-primary" style={{ padding: '8px', fontSize: 12 }}>
                  {savingExp ? 'Saving...' : 'Save to Ledger'}
                </button>
              </form>
            )}

            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Participant Balances</div>
            {expenseSummary?.memberBalances && expenseSummary.memberBalances.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {expenseSummary.memberBalances.map((mb) => (
                  <div key={mb.userId} style={{
                    padding: '9px 11px', borderRadius: 8, background: 'var(--bg-secondary)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12
                  }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{mb.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        Paid: ₹{mb.totalPaid.toFixed(0)} • Share: ₹{mb.totalOwed.toFixed(0)}
                      </div>
                    </div>
                    <div style={{
                      fontWeight: 800, fontFamily: 'var(--font-mono)',
                      color: mb.netBalance >= 0 ? 'var(--success)' : 'var(--danger)'
                    }}>
                      {mb.netBalance >= 0 ? `+₹${mb.netBalance.toFixed(0)}` : `-₹${Math.abs(mb.netBalance).toFixed(0)}`}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No expenses recorded yet.</p>
            )}

            {expenseSummary?.categoryBreakdown && Object.keys(expenseSummary.categoryBreakdown).length > 0 && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Category Breakdown</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Object.entries(expenseSummary.categoryBreakdown).map(([cat, val]) => (
                    <div key={cat} style={{
                      padding: '5px 9px', borderRadius: 8, background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)', fontSize: 11
                    }}>
                      <span style={{ color: 'var(--text-secondary)' }}>{EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] || cat}: </span>
                      <strong style={{ color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>₹{Number(val).toFixed(0)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {expenseSummary?.settlements && expenseSummary.settlements.length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)', marginBottom: 8 }}>
                  Final Settlement (Who Pays Whom)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {expenseSummary.settlements.map((s, idx) => (
                    <div key={idx} style={{
                      padding: '8px 10px', borderRadius: 8, background: 'var(--bg-secondary)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12
                    }}>
                      <span>
                        <strong style={{ color: 'var(--danger)' }}>{s.fromName.split(' ')[0]}</strong>
                        <span style={{ color: 'var(--text-secondary)' }}> pays </span>
                        <strong style={{ color: 'var(--success)' }}>{s.toName.split(' ')[0]}</strong>
                      </span>
                      <strong style={{ color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>₹{s.amount.toFixed(0)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* RIGHT HALF: Interactive Map */}
      <div className="pl-split-room-map-col" style={{ position: 'relative', height: '100%', width: '100%' }}>
        <div style={{
          position: 'absolute', top: 14, left: 14, right: 14, zIndex: 450,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap',
          pointerEvents: 'none',
        }}>
          <div style={{
            pointerEvents: 'auto', background: 'rgba(17, 25, 37, 0.94)', backdropFilter: 'blur(10px)',
            border: '1px solid var(--border-color)', borderRadius: 12, padding: '9px 16px',
            display: 'flex', alignItems: 'center', gap: 18, boxShadow: 'var(--shadow-md)',
          }}>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700 }}>DISTANCE</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>
                {distanceKm} km
              </div>
            </div>
            <div style={{ width: 1, height: 26, background: 'var(--border-color)' }} />
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700 }}>EST. TIME</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>
                {formatDuration(durationMins)}
              </div>
            </div>
            <div style={{ width: 1, height: 26, background: 'var(--border-color)' }} />
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 700 }}>HALTS</div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#6DB3E8', fontFamily: 'var(--font-mono)' }}>
                {(trip.halts || []).length}
              </div>
            </div>
          </div>

          <div style={{
            pointerEvents: 'auto', display: 'flex', background: 'rgba(17, 25, 37, 0.94)',
            border: '1px solid var(--border-color)', borderRadius: 10, padding: 3, boxShadow: 'var(--shadow-md)',
          }}>
            <button
              onClick={() => setMapStyle('google')}
              style={{
                padding: '6px 11px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 11.5, fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 5,
                background: mapStyle === 'google' ? 'var(--orange-primary)' : 'transparent',
                color: mapStyle === 'google' ? '#0B1018' : 'var(--text-secondary)',
              }}
            >
              <Sun size={12} /> Day Map
            </button>
            <button
              onClick={() => setMapStyle('dark')}
              style={{
                padding: '6px 11px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 11.5, fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 5,
                background: mapStyle === 'dark' ? 'var(--nav-blue)' : 'transparent',
                color: mapStyle === 'dark' ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              <Moon size={12} /> Night Radar
            </button>
          </div>
        </div>

        <AnimatePresence>
          {activeAlertBanner && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              style={{
                position: 'absolute', top: 82, left: '50%', transform: 'translateX(-50%)', zIndex: 500,
                background: 'var(--bg-card)', border: `2px solid ${activeAlertBanner.color}`,
                color: 'var(--text-primary)', padding: '11px 18px', borderRadius: 12,
                boxShadow: 'var(--shadow-lg)', display: 'flex', alignItems: 'center', gap: 10, minWidth: 300,
              }}
            >
              <span className="pulsing-dot-danger" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: activeAlertBanner.color }}>{activeAlertBanner.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>From {activeAlertBanner.sender}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {trip.status === TripStatus.ACTIVE && livePins.length > 0 && (
          <div style={{
            position: 'absolute', bottom: 16, left: 14, zIndex: 450,
            background: 'rgba(17, 25, 37, 0.94)', border: '1px solid var(--border-color)',
            borderRadius: 12, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
            boxShadow: 'var(--shadow-md)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--success)' }}>LIVE PINS:</span>
            {livePins.map((p) => (
              <button
                key={p.id}
                onClick={() => focusOnMemberPin(p.id)}
                style={{
                  background: 'var(--bg-main)', border: `1px solid ${p.color}`, borderRadius: 999,
                  padding: '3px 9px', color: 'var(--text-primary)', fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 4
                }}
              >
                <span>{p.avatarEmoji}</span>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}

        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
      </div>
    </div>
  );
}
