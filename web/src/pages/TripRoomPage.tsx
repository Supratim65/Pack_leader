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
import {
  ArrowLeft,
  Copy,
  Check,
  Crown,
  Bike,
  Car,
  Rocket,
  CheckCircle2,
  MapPin,
  Clock,
  Navigation,
  Crosshair,
  ShieldAlert,
  Fuel,
  AlertTriangle,
  OctagonAlert,
  RotateCcw,
  CloudRain,
  ShieldCheck,
  Wallet,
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
  { name: 'Aarav Sen', role: UserRole.SWEEPER, avatar: '🛡️', color: '#F59E0B' },
  { name: 'Kabir Roy', role: UserRole.NAVIGATOR, avatar: '🧭', color: '#10B981' },
  { name: 'Ananya Das', role: UserRole.MEMBER, avatar: '🏍️', color: '#EC4899' },
  { name: 'Rohan Verma', role: UserRole.MEMBER, avatar: '🏍️', color: '#38BDF8' },
  { name: 'Priya Nair', role: UserRole.MEMBER, avatar: '🏍️', color: '#A855F7' },
];

export function TripRoomPage({ tripId, onBack, onOpenSos }: TripRoomPageProps) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<ITrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);

  // Copy states
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Left panel sub-tabs
  const [leftTab, setLeftTab] = useState<'overview' | 'alerts' | 'cost'>('overview');

  // Map style: Google Maps Light (Voyager) vs Dark Cockpit
  const [mapStyle, setMapStyle] = useState<'google' | 'dark'>('google');

  // Live pins & alert banner
  const [livePins, setLivePins] = useState<LivePinState[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{ title: string; sender: string; color: string } | null>(null);
  const [alertLog, setAlertLog] = useState<{ id: string; msg: string; time: string; color: string }[]>([]);

  // Expenses / Cost Breakdown inside room
  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [expenseSummary, setExpenseSummary] = useState<IExpenseSummary | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');
  const [expCat, setExpCat] = useState<ExpenseCategory>(ExpenseCategory.FUEL);
  const [savingExp, setSavingExp] = useState(false);

  // Leaflet refs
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

  // Listen to socket quick alerts
  useEffect(() => {
    const unsub = quickAlertService.onAlert((alert) => {
      setActiveAlertBanner({
        title: alert.message || alert.type,
        sender: alert.senderName || 'Convoy Rider',
        color: '#F59E0B',
      });
      setAlertLog((prev) => [
        {
          id: String(Date.now()),
          msg: `${alert.senderName || 'Rider'}: ${alert.message}`,
          time: new Date().toLocaleTimeString(),
          color: '#F59E0B',
        },
        ...prev.slice(0, 12),
      ]);
      setTimeout(() => setActiveAlertBanner(null), 6000);
    });
    return unsub;
  }, []);

  // Derive route coordinates + halts (supports trips created before routeSummary or preset trips)
  const getRouteCoordinates = useCallback((t: ITrip) => {
    if (t.routeSummary?.coordinates && t.routeSummary.coordinates.length >= 2) {
      return t.routeSummary.coordinates;
    }
    // Check if matches Kolkata->Benaras or Kolkata->Himachal preset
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

  // Build effective crew roster (joined members + planned crew slots for presentation)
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
          ? '#00E5FF'
          : m.role === UserRole.SWEEPER
            ? '#F59E0B'
            : m.role === UserRole.NAVIGATOR
              ? '#10B981'
              : DEMO_SQUAD_NAMES[idx % DEMO_SQUAD_NAMES.length].color,
    }));

    const targetCount = Math.max(baseMembers.length, t.plannedMemberCount || baseMembers.length);
    const fullList = [...baseMembers];

    let demoIdx = 0;
    while (fullList.length < targetCount && demoIdx < DEMO_SQUAD_NAMES.length) {
      const sample = DEMO_SQUAD_NAMES[demoIdx];
      // Avoid duplicate names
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

  // Initialize Leaflet Map once trip is loaded
  useEffect(() => {
    if (!trip || !mapContainerRef.current || mapRef.current) return;

    const coords = getRouteCoordinates(trip);
    const start = coords[0];

    const map = L.map(mapContainerRef.current, {
      center: [start.latitude, start.longitude],
      zoom: 7,
      zoomControl: true,
    });

    const url =
      mapStyle === 'google'
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    tileLayerRef.current = L.tileLayer(url, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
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

  // Switch tile layer cleanly when toggling Google Light / Dark mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      mapStyle === 'google'
        ? 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    tileLayerRef.current = L.tileLayer(url, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
  }, [mapStyle]);

  // Render Start, Destination, Route Polyline, and Halt Markers
  useEffect(() => {
    const map = mapRef.current;
    const group = staticLayerGroupRef.current;
    if (!trip || !map || !group) return;

    group.clearLayers();
    const coords = getRouteCoordinates(trip);
    const latLngs: [number, number][] = coords.map((c) => [c.latitude, c.longitude]);

    // Google Maps style blue route casing + inner line
    L.polyline(latLngs, {
      color: '#1E3A8A',
      weight: 9,
      opacity: 0.4,
    }).addTo(group);

    const mainLine = L.polyline(latLngs, {
      color: '#2563EB',
      weight: 5,
      opacity: 0.95,
    }).addTo(group);

    if (latLngs.length > 0) {
      L.marker(latLngs[0], {
        icon: L.divIcon({
          html: `<div style="background:#10B981;color:#fff;padding:5px 11px;border-radius:18px;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">🟢 START: ${trip.origin?.name || 'Origin'}</div>`,
          iconAnchor: [45, 14],
        }),
      })
        .bindPopup(`<strong>Starting Point</strong><br/>${trip.origin?.name}<br/>${trip.origin?.address || ''}`)
        .addTo(group);

      L.marker(latLngs[latLngs.length - 1], {
        icon: L.divIcon({
          html: `<div style="background:#EF4444;color:#fff;padding:5px 11px;border-radius:18px;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);white-space:nowrap;">🏁 END: ${trip.destination?.name || 'Destination'}</div>`,
          iconAnchor: [45, 14],
        }),
      })
        .bindPopup(`<strong>Destination</strong><br/>${trip.destination?.name}<br/>${trip.destination?.address || ''}`)
        .addTo(group);
    }

    // Halt Markers
    (trip.halts || []).forEach((halt: ITripHalt) => {
      const meta = HALT_TYPE_META[halt.type] || HALT_TYPE_META.lunch;
      L.marker([halt.latitude, halt.longitude], {
        icon: L.divIcon({
          html: `<div style="background:#111827;color:#fff;padding:4px 9px;border-radius:16px;font-size:11px;font-weight:700;border:2px solid ${meta.color};box-shadow:0 4px 12px rgba(0,0,0,0.45);white-space:nowrap;">${meta.emoji} ${halt.name.split(' ')[0]}</div>`,
          iconAnchor: [34, 12],
        }),
      })
        .bindPopup(`
          <div style="font-family:system-ui;">
            <strong style="color:${meta.color};">${meta.emoji} ${meta.label}</strong><br/>
            <strong>${halt.name}</strong><br/>
            ${halt.notes || ''}
          </div>
        `)
        .addTo(group);
    });

    map.fitBounds(mainLine.getBounds(), { padding: [50, 50] });
  }, [trip, getRouteCoordinates]);

  // Initialize & Animate Live Member Pins when Trip is ACTIVE (Launched!)
  useEffect(() => {
    if (!trip || trip.status !== TripStatus.ACTIVE) {
      // Clear member pins if not launched yet
      memberMarkersRef.current.forEach((m) => m.remove());
      memberMarkersRef.current.clear();
      setLivePins([]);
      return;
    }

    const coords = getRouteCoordinates(trip);
    const crew = buildCrewRoster(trip);

    // Place pins staggered near the first 35% of route so they are clearly visible moving in convoy!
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

    // Smooth live movement simulation along the route every 2.2 seconds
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

  // Sync livePins to Leaflet Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    livePins.forEach((pin) => {
      let marker = memberMarkersRef.current.get(pin.id);

      const html = `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
          <div style="
            width: 38px;
            height: 38px;
            border-radius: 50%;
            background: #111827;
            border: 3px solid ${pin.color};
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            box-shadow: 0 0 16px ${pin.color}99;
          ">${pin.avatarEmoji}</div>
          <div style="
            margin-top: 3px;
            background: #0F172A;
            color: #F8FAFC;
            border: 1px solid ${pin.color};
            padding: 1px 7px;
            border-radius: 10px;
            font-size: 10px;
            font-weight: 800;
            white-space: nowrap;
            box-shadow: 0 3px 8px rgba(0,0,0,0.45);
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
            Status: 🟢 Navigating Live Route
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
        title: '🚀 TRIP LAUNCHED! Live member pins & navigation are now active on the map.',
        sender: user?.name || 'Captain',
        color: '#10B981',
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
    // Also show immediate local feedback even if single browser tab
    setActiveAlertBanner({
      title: label,
      sender: user.name,
      color,
    });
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
      const marker = memberMarkersRef.current.get(pin.id);
      marker?.openPopup();
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: '#94A3B8' }}>
        Loading Trip Room & Interactive Map...
      </div>
    );
  }

  if (!trip) {
    return (
      <div style={{ padding: 60, textAlign: 'center' }}>
        <p style={{ color: '#EF4444', marginBottom: 16 }}>Trip Room not found.</p>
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
    <div style={{
      height: 'calc(100vh - 68px)',
      display: 'grid',
      gridTemplateColumns: 'minmax(420px, 46%) 1fr',
      overflow: 'hidden',
    }}>
      {/* LEFT HALF: Trip Name, Invite Code & Link with Copy, Members List, Halts, Alerts & Cost */}
      <div style={{
        height: '100%',
        overflowY: 'auto',
        background: '#0B1120',
        borderRight: '1px solid rgba(148, 163, 184, 0.16)',
        padding: '20px 22px 32px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}>
        {/* Back + Status */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            onClick={onBack}
            style={{
              background: 'none', border: 'none', color: '#00E5FF',
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer'
            }}
          >
            <ArrowLeft size={15} /> Back to Dashboard
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {hasOfflineReady && (
              <span style={{
                fontSize: 10, fontWeight: 700, color: '#10B981',
                background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.35)',
                padding: '3px 8px', borderRadius: 12, display: 'inline-flex', alignItems: 'center', gap: 4
              }}>
                <WifiOff size={11} /> Offline Map Ready
              </span>
            )}
            <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
              {trip.status === TripStatus.ACTIVE && <span className="pulsing-dot" style={{ width: 7, height: 7 }} />}
              {trip.status === TripStatus.ACTIVE ? 'LIVE EXPEDITION' : trip.status}
            </span>
          </div>
        </div>

        {/* TOP: Trip Name & Vehicle */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#00E5FF', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
            {trip.vehicleType === 'car' ? <Car size={15} /> : <Bike size={15} />}
            <span>{trip.vehicleType === 'car' ? 'CAR EXPEDITION' : 'BIKE EXPEDITION'}</span>
            <span>•</span>
            <span>{trip.origin?.name} ➔ {trip.destination?.name}</span>
          </div>
          <h1 style={{ fontSize: 23, fontWeight: 900, color: '#F8FAFC', lineHeight: 1.25 }}>
            {trip.name}
          </h1>
        </div>

        {/* BELOW TRIP NAME: Invite Code & Invite Link with Copy Buttons Beside Both */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(0, 229, 255, 0.28)',
          borderRadius: 12,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}>
          {/* Invite Code Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', letterSpacing: '0.5px' }}>INVITE CODE</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)', letterSpacing: '3px' }}>
                {trip.inviteCode}
              </div>
            </div>
            <button
              onClick={handleCopyCode}
              className="btn btn-secondary"
              style={{ padding: '7px 14px', fontSize: 12, minWidth: 118 }}
            >
              {copiedCode ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
              <span>{copiedCode ? 'Code Copied!' : 'Copy Code'}</span>
            </button>
          </div>

          <div style={{ height: 1, background: 'rgba(148,163,184,0.12)' }} />

          {/* Invite Link Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8', letterSpacing: '0.5px' }}>INVITE LINK</div>
              <div style={{
                fontSize: 12, color: '#CBD5E1', fontFamily: 'var(--font-mono)',
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 270
              }}>
                {inviteLink}
              </div>
            </div>
            <button
              onClick={handleCopyLink}
              className="btn btn-secondary"
              style={{ padding: '7px 14px', fontSize: 12, minWidth: 118 }}
            >
              {copiedLink ? <Check size={14} color="#10B981" /> : <Link2 size={14} />}
              <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Captain Launch / Complete Trip Primary Action */}
        {isLeader && trip.status === TripStatus.PLANNED && (
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            disabled={launching}
            onClick={handleLaunchTrip}
            className="btn btn-launch"
            style={{ width: '100%', padding: '14px 18px', fontSize: 15 }}
          >
            <Rocket size={18} />
            <span>{launching ? 'Launching Expedition...' : '🚀 Launch Trip & Start Live Member Tracking'}</span>
          </motion.button>
        )}

        {isLeader && trip.status === TripStatus.ACTIVE && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            padding: '10px 14px', borderRadius: 10,
            background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.35)'
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#10B981', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pulsing-dot" /> Live Map Tracking & Navigation Active
            </div>
            <button
              disabled={launching}
              onClick={handleCompleteTrip}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: 11, color: '#10B981', borderColor: '#10B981' }}
            >
              <CheckCircle2 size={13} /> Finish Trip
            </button>
          </div>
        )}

        {/* Sub-Navigation inside Left Half */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 6,
          background: '#111827',
          padding: 4,
          borderRadius: 10,
          border: '1px solid rgba(148,163,184,0.14)',
        }}>
          <button
            onClick={() => setLeftTab('overview')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'overview' ? '#1E293B' : 'transparent',
              color: leftTab === 'overview' ? '#00E5FF' : '#94A3B8',
            }}
          >
            👥 Members & Halts
          </button>
          <button
            onClick={() => setLeftTab('alerts')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'alerts' ? '#1E293B' : 'transparent',
              color: leftTab === 'alerts' ? '#F59E0B' : '#94A3B8',
            }}
          >
            🚨 Alerts & SOS
          </button>
          <button
            onClick={() => setLeftTab('cost')}
            style={{
              padding: '8px 6px', borderRadius: 7, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
              background: leftTab === 'cost' ? '#1E293B' : 'transparent',
              color: leftTab === 'cost' ? '#10B981' : '#94A3B8',
            }}
          >
            💰 Cost Breakdown
          </button>
        </div>

        {/* LEFT TAB 1: Members List + Route & Halts */}
        {leftTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Members List (Leader + Other Members) */}
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ fontSize: 14, fontWeight: 800, color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={16} color="#00E5FF" />
                  <span>Group Members ({crewRoster.length})</span>
                </h2>
                {isLeader && (
                  <button
                    onClick={handleAddMemberSlot}
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                  >
                    <Plus size={12} /> Add Member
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
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#0B1120',
                        border: `1px solid ${member.isLeader ? 'rgba(0, 229, 255, 0.35)' : 'rgba(148,163,184,0.14)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%',
                          background: '#111827', border: `2px solid ${member.color}`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
                        }}>
                          {member.avatar}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{member.name}</span>
                            {member.isLeader && (
                              <span style={{
                                fontSize: 10, fontWeight: 800, color: '#00E5FF',
                                background: 'rgba(0,229,255,0.12)', padding: '1px 6px', borderRadius: 8
                              }}>CAPTAIN / LEADER</span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>
                            Role: {member.role.toUpperCase()}
                            {livePin ? ` • 🟢 ${livePin.speedKmh} km/h` : ''}
                          </div>
                        </div>
                      </div>

                      {livePin && (
                        <button
                          onClick={() => focusOnMemberPin(livePin.id)}
                          className="btn btn-secondary"
                          style={{ padding: '5px 10px', fontSize: 11 }}
                          title="Locate member on map"
                        >
                          <Crosshair size={13} color="#00E5FF" /> Locate
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Route Highway & Halts */}
            <div className="card" style={{ padding: 16 }}>
              <h2 style={{ fontSize: 14, fontWeight: 800, color: '#F8FAFC', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Navigation size={15} color="#10B981" />
                <span>Route & Planned Halts ({(trip.halts || []).length})</span>
              </h2>

              {trip.routeSummary?.highways && (
                <div style={{ fontSize: 12, color: '#00E5FF', fontWeight: 700, marginBottom: 8 }}>
                  🛣️ {trip.routeSummary.highways}
                </div>
              )}

              {trip.routeSummary?.viaCities && trip.routeSummary.viaCities.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 14 }}>
                  {trip.routeSummary.viaCities.map((c, idx) => (
                    <span key={`${c}-${idx}`} style={{
                      fontSize: 10, color: '#CBD5E1', background: '#0B1120',
                      padding: '2px 7px', borderRadius: 6, border: '1px solid rgba(148,163,184,0.12)'
                    }}>
                      {c}{idx < trip.routeSummary!.viaCities.length - 1 ? ' →' : ''}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(trip.halts || []).length === 0 ? (
                  <p style={{ fontSize: 12, color: '#64748B' }}>Direct route with no halts configured.</p>
                ) : (
                  (trip.halts || []).map((h) => {
                    const meta = HALT_TYPE_META[h.type] || HALT_TYPE_META.lunch;
                    return (
                      <div
                        key={h.id}
                        onClick={() => mapRef.current?.flyTo([h.latitude, h.longitude], 11, { duration: 1 })}
                        style={{
                          cursor: 'pointer',
                          padding: '9px 12px',
                          borderRadius: 9,
                          background: '#0B1120',
                          border: `1px solid ${meta.color}40`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span style={{ fontSize: 18 }}>{meta.emoji}</span>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC' }}>{h.name}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>
                            <strong style={{ color: meta.color }}>{meta.label}</strong> • {h.notes || ''}
                          </div>
                        </div>
                        <MapPin size={13} color={meta.color} />
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* LEFT TAB 2: All Alerts (SOS, Low Fuel, Obstacle, Pull Over, Regroup, Weather, Police) */}
        {leftTab === 'alerts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: 16 }}>
              <h2 style={{ fontSize: 14, fontWeight: 800, color: '#F8FAFC', marginBottom: 4 }}>
                Instant Convoy & Safety Alerts
              </h2>
              <p style={{ fontSize: 12, color: '#94A3B8', marginBottom: 14 }}>
                Broadcast 1-tap tactical warnings or emergency SOS to every rider on the map.
              </p>

              <button
                onClick={() => onOpenSos(trip.id)}
                className="btn btn-danger"
                style={{ width: '100%', padding: '12px', marginBottom: 12, fontWeight: 800 }}
              >
                <ShieldAlert size={18} /> 🚨 TRIGGER EMERGENCY SOS BEACON
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.LOW_FUEL, '⛽ Low Fuel — Need Petrol Stop Soon', '#F59E0B')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <Fuel size={15} color="#F59E0B" /> Low Fuel
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.OBSTACLE_AHEAD, '⚠️ Road Obstacle / Hazard Ahead', '#F97316')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <AlertTriangle size={15} color="#F97316" /> Obstacle Ahead
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.PULL_OVER, '🛑 Pull Over — Immediate Safe Stop', '#EF4444')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <OctagonAlert size={15} color="#EF4444" /> Pull Over
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.REGROUP, '🔄 Regroup — Slow Down & Close Gap', '#00E5FF')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <RotateCcw size={15} color="#00E5FF" /> Regroup
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.HAZARD_WEATHER, '🌧️ Weather / Fog / Slick Road Ahead', '#38BDF8')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <CloudRain size={15} color="#38BDF8" /> Weather Hazard
                </button>
                <button
                  onClick={() => handleSendRoomAlert(QuickAlertType.POLICE_TRAP, '🚔 Police Checkpoint Ahead', '#A855F7')}
                  className="btn btn-secondary"
                  style={{ fontSize: 12, padding: '10px', justifyContent: 'flex-start' }}
                >
                  <ShieldCheck size={15} color="#A855F7" /> Police Ahead
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: '#F8FAFC', marginBottom: 10 }}>
                Live Broadcast Log ({alertLog.length})
              </div>
              {alertLog.length === 0 ? (
                <p style={{ fontSize: 12, color: '#64748B' }}>No alerts fired in this session yet. Click any alert above to broadcast.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {alertLog.map((a) => (
                    <div key={a.id} style={{
                      padding: '8px 10px', borderRadius: 8, background: '#0B1120',
                      borderLeft: `3px solid ${a.color}`, fontSize: 12, display: 'flex', justifyContent: 'space-between'
                    }}>
                      <span style={{ color: '#F8FAFC' }}>{a.msg}</span>
                      <span style={{ color: '#64748B', fontSize: 10 }}>{a.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* LEFT TAB 3: Trip Cost Breakdown (How much spent by everyone + Settlements) */}
        {leftTab === 'cost' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 700 }}>TOTAL TRIP COST</div>
                  <div style={{ fontSize: 26, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>
                    ₹{expenseSummary?.totalTripCost?.toLocaleString('en-IN') || '0'}
                  </div>
                </div>
                <button
                  onClick={() => setShowAddExpense(!showAddExpense)}
                  className="btn btn-primary"
                  style={{ padding: '7px 14px', fontSize: 12 }}
                >
                  <Plus size={14} /> Add Expense
                </button>
              </div>

              {showAddExpense && (
                <form onSubmit={handleAddQuickExpense} style={{
                  background: '#0B1120', padding: 12, borderRadius: 10, marginBottom: 14,
                  border: '1px solid rgba(0,229,255,0.28)', display: 'flex', flexDirection: 'column', gap: 8
                }}>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="Description (e.g. Fuel at Dhanbad)"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                  />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <input
                      type="number"
                      required
                      min="1"
                      className="input"
                      placeholder="Amount (₹)"
                      value={expAmt}
                      onChange={(e) => setExpAmt(e.target.value)}
                    />
                    <select className="input" value={expCat} onChange={(e) => setExpCat(e.target.value as ExpenseCategory)}>
                      <option value={ExpenseCategory.FUEL}>⛽ Fuel</option>
                      <option value={ExpenseCategory.FOOD}>🍽️ Food</option>
                      <option value={ExpenseCategory.ACCOMMODATION}>🌙 Night Halt</option>
                      <option value={ExpenseCategory.TOLL}>🛣️ Toll</option>
                      <option value={ExpenseCategory.OTHER}>🧾 Other</option>
                    </select>
                  </div>
                  <button type="submit" disabled={savingExp} className="btn btn-primary" style={{ padding: '8px', fontSize: 12 }}>
                    {savingExp ? 'Saving...' : 'Save to Trip Ledger'}
                  </button>
                </form>
              )}

              {/* Member-wise Spending Breakdown */}
              <div style={{ fontSize: 12, fontWeight: 800, color: '#F8FAFC', marginBottom: 8 }}>
                Spending by Each Member
              </div>
              {expenseSummary?.memberBalances && expenseSummary.memberBalances.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {expenseSummary.memberBalances.map((mb) => (
                    <div key={mb.userId} style={{
                      padding: '10px 12px', borderRadius: 8, background: '#0B1120',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12
                    }}>
                      <div>
                        <div style={{ fontWeight: 700, color: '#F8FAFC' }}>{mb.name}</div>
                        <div style={{ fontSize: 11, color: '#94A3B8' }}>
                          Paid: ₹{mb.totalPaid.toFixed(0)} • Share: ₹{mb.totalOwed.toFixed(0)}
                        </div>
                      </div>
                      <div style={{
                        fontWeight: 800, fontFamily: 'var(--font-mono)',
                        color: mb.netBalance >= 0 ? '#10B981' : '#EF4444'
                      }}>
                        {mb.netBalance >= 0 ? `+₹${mb.netBalance.toFixed(0)}` : `-₹${Math.abs(mb.netBalance).toFixed(0)}`}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 12, color: '#64748B' }}>No expenses logged yet for this ride.</p>
              )}

              {/* Category Breakdown */}
              {expenseSummary?.categoryBreakdown && Object.keys(expenseSummary.categoryBreakdown).length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#F8FAFC', marginBottom: 8 }}>
                    Category Breakdown
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {Object.entries(expenseSummary.categoryBreakdown).map(([cat, val]) => (
                      <div key={cat} style={{
                        padding: '6px 10px', borderRadius: 8, background: '#0B1120',
                        border: '1px solid rgba(148,163,184,0.16)', fontSize: 11
                      }}>
                        <span style={{ color: '#94A3B8' }}>{EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] || cat}: </span>
                        <strong style={{ color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>₹{Number(val).toFixed(0)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Optimal Settlements */}
              {expenseSummary?.settlements && expenseSummary.settlements.length > 0 && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(148,163,184,0.14)' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#10B981', marginBottom: 8 }}>
                    Final Settlement (Who Pays Whom)
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {expenseSummary.settlements.map((s, idx) => (
                      <div key={idx} style={{
                        padding: '8px 10px', borderRadius: 8, background: '#0B1120',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12
                      }}>
                        <span>
                          <strong style={{ color: '#FCA5A5' }}>{s.fromName.split(' ')[0]}</strong>
                          <span style={{ color: '#64748B' }}> pays </span>
                          <strong style={{ color: '#6EE7B7' }}>{s.toName.split(' ')[0]}</strong>
                        </span>
                        <strong style={{ color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>₹{s.amount.toFixed(0)}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT HALF: Google-Maps-Style Map with Distance (km), Estimated Time, Halts & Live Member Pins */}
      <div style={{ position: 'relative', height: '100%', width: '100%' }}>
        {/* Top Floating Google-Maps-Style Telemetry Bar */}
        <div style={{
          position: 'absolute',
          top: 16,
          left: 16,
          right: 16,
          zIndex: 450,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}>
          <div style={{
            pointerEvents: 'auto',
            background: 'rgba(17, 24, 39, 0.94)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(148,163,184,0.24)',
            borderRadius: 14,
            padding: '10px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
          }}>
            <div>
              <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700 }}>TOTAL DISTANCE</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>
                {distanceKm} km
              </div>
            </div>
            <div style={{ width: 1, height: 28, background: 'rgba(148,163,184,0.2)' }} />
            <div>
              <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700 }}>EST. RIDE TIME</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#10B981', fontFamily: 'var(--font-mono)' }}>
                {formatDuration(durationMins)}
              </div>
            </div>
            <div style={{ width: 1, height: 28, background: 'rgba(148,163,184,0.2)' }} />
            <div>
              <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 700 }}>PLANNED HALTS</div>
              <div style={{ fontSize: 18, fontWeight: 900, color: '#F59E0B', fontFamily: 'var(--font-mono)' }}>
                {(trip.halts || []).length} stops
              </div>
            </div>
          </div>

          {/* Map Theme Toggle (Google Light vs Dark Radar) */}
          <div style={{
            pointerEvents: 'auto',
            display: 'flex',
            background: 'rgba(17, 24, 39, 0.94)',
            border: '1px solid rgba(148,163,184,0.24)',
            borderRadius: 12,
            padding: 4,
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
          }}>
            <button
              onClick={() => setMapStyle('google')}
              style={{
                padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 5,
                background: mapStyle === 'google' ? '#2563EB' : 'transparent',
                color: mapStyle === 'google' ? '#FFF' : '#94A3B8',
              }}
            >
              <Sun size={13} /> Google Map View
            </button>
            <button
              onClick={() => setMapStyle('dark')}
              style={{
                padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 5,
                background: mapStyle === 'dark' ? '#00E5FF' : 'transparent',
                color: mapStyle === 'dark' ? '#04101d' : '#94A3B8',
              }}
            >
              <Moon size={13} /> Night Radar
            </button>
          </div>
        </div>

        {/* Live Alert Broadcast Overlay over Map */}
        <AnimatePresence>
          {activeAlertBanner && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20 }}
              style={{
                position: 'absolute',
                top: 90,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 500,
                background: 'rgba(17, 24, 39, 0.96)',
                border: `2px solid ${activeAlertBanner.color}`,
                color: '#F8FAFC',
                padding: '12px 22px',
                borderRadius: 14,
                boxShadow: `0 12px 32px ${activeAlertBanner.color}55`,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minWidth: 320,
              }}
            >
              <span className="pulsing-dot-danger" />
              <div>
                <div style={{ fontSize: 13, fontWeight: 800, color: activeAlertBanner.color }}>
                  {activeAlertBanner.title}
                </div>
                <div style={{ fontSize: 11, color: '#94A3B8' }}>
                  Broadcast from {activeAlertBanner.sender}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Map Legend when Live */}
        {trip.status === TripStatus.ACTIVE && livePins.length > 0 && (
          <div style={{
            position: 'absolute',
            bottom: 18,
            left: 16,
            zIndex: 450,
            background: 'rgba(17, 24, 39, 0.92)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: 12,
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: '#10B981' }}>LIVE PINS:</span>
            {livePins.map((p) => (
              <button
                key={p.id}
                onClick={() => focusOnMemberPin(p.id)}
                style={{
                  background: '#0B1120', border: `1px solid ${p.color}`, borderRadius: 20,
                  padding: '3px 10px', color: '#F8FAFC', fontSize: 11, fontWeight: 700, cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: 5
                }}
              >
                <span>{p.avatarEmoji}</span>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Map Container */}
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />
      </div>
    </div>
  );
}
