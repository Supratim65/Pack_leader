import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ITrip, TripStatus } from '@packleader/shared';
import { fetchMyTrips, joinTripByCode } from '../services/trip.api';
import { useAuth, TravelPersona } from '../contexts/AuthContext';
import { NavTab } from '../components/Navbar';
import {
  OFFLINE_BIKE_MAP_PACKS,
  getDownloadedOfflineMaps,
  saveDownloadedOfflineMap,
  OfflineBikeMapPack,
  formatDuration,
} from '../data/indianRoutes';
import {
  Compass,
  Map as MapIcon,
  Wallet,
  ShieldAlert,
  ArrowRight,
  Users,
  Navigation,
  Plus,
  KeyRound,
  Download,
  CheckCircle2,
  Bike,
  Car,
  Key,
  Sparkles,
  Clock,
  User,
} from 'lucide-react';

interface DashboardPageProps {
  setActiveTab: (tab: NavTab) => void;
  onOpenPlanRide: () => void;
  onOpenTripRoom: (tripId: string) => void;
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
}

const PERSONA_INFO: Record<
  TravelPersona,
  { label: string; color: string; tip: string; badge: string }
> = {
  solo: {
    label: 'Solo Explorer Mode',
    color: '#00E5FF',
    tip: 'Safety Check-in Timer armed • Offline Bike Maps & SmartPath Navigator ready.',
    badge: '🎒 SOLO',
  },
  friends_family: {
    label: 'Friends & Family Mode',
    color: '#10B981',
    tip: 'Rest & lunch halts prioritized • Shared Trip Cost Breakdown enabled.',
    badge: '👨‍👩‍👧‍👦 FRIENDS / FAMILY',
  },
  group: {
    label: 'Group / Convoy Mode',
    color: '#8B5CF6',
    tip: 'Captain & Sweeper live radar active • 1-Tap Fuel & SOS alerts armed.',
    badge: '🏍️ GROUP CONVOY',
  },
};

export function DashboardPage({
  setActiveTab,
  onOpenPlanRide,
  onOpenTripRoom,
  onOpenSos,
  onOpenQuickAlert,
}: DashboardPageProps) {
  const { user, travelPersona, setTravelPersona, googleMapsApiKey, setGoogleMapsApiKey } = useAuth();
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [loading, setLoading] = useState(true);

  // Join Group Modal
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  // API Key Drawer / Input
  const [apiKeyDraft, setApiKeyDraft] = useState(googleMapsApiKey);
  const [apiKeySaved, setApiKeySaved] = useState(false);

  // Offline Maps
  const [downloadedMaps, setDownloadedMaps] = useState<Record<string, OfflineBikeMapPack>>(() =>
    getDownloadedOfflineMaps()
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Solo Check-in demo toggle
  const [soloCheckInActive, setSoloCheckInActive] = useState(false);

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    try {
      const data = await fetchMyTrips();
      setTrips(data);
    } catch (e) {
      console.warn('Failed to load trips:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    setJoining(true);
    try {
      const joined = await joinTripByCode(inviteCodeInput.trim());
      setShowJoinModal(false);
      setInviteCodeInput('');
      await loadTrips();
      onOpenTripRoom(joined.id);
    } catch (err: any) {
      setJoinError(err.message || 'Invalid invite code');
    } finally {
      setJoining(false);
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleMapsApiKey(apiKeyDraft.trim());
    setApiKeySaved(true);
    setTimeout(() => setApiKeySaved(false), 2500);
  };

  const handleDownloadOfflineMap = (pack: OfflineBikeMapPack) => {
    if (downloadingId) return;
    setDownloadingId(pack.id);
    setDownloadProgress(12);
    const timer = setInterval(() => {
      setDownloadProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setDownloadedMaps(saveDownloadedOfflineMap(pack));
          setDownloadingId(null);
          return 100;
        }
        return p + 22;
      });
    }, 160);
  };

  const activeTrip = trips.find((t) => t.status === TripStatus.ACTIVE) || null;
  const pInfo = PERSONA_INFO[travelPersona];

  return (
    <div style={{ maxWidth: 1320, margin: '0 auto', padding: '28px 24px 48px' }}>
      {/* Hero Banner with Travel Mode Switcher & Trip Planner CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          background: 'linear-gradient(135deg, rgba(17, 24, 39, 0.96) 0%, rgba(30, 41, 59, 0.85) 100%)',
          border: '1px solid rgba(0, 229, 255, 0.25)',
          borderRadius: 20,
          padding: '28px 30px',
          marginBottom: 26,
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.4)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            <span style={{
              fontSize: 11, fontWeight: 800, color: pInfo.color,
              background: `${pInfo.color}1a`, border: `1px solid ${pInfo.color}44`,
              padding: '4px 12px', borderRadius: 20,
            }}>
              {pInfo.badge}
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['solo', 'friends_family', 'group'] as TravelPersona[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setTravelPersona(m)}
                  style={{
                    padding: '3px 9px', borderRadius: 14, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    border: '1px solid rgba(148,163,184,0.2)',
                    background: travelPersona === m ? '#1E293B' : 'transparent',
                    color: travelPersona === m ? '#F8FAFC' : '#64748B',
                  }}
                >
                  {m === 'solo' ? 'Solo' : m === 'friends_family' ? 'Family' : 'Group'}
                </button>
              ))}
            </div>
          </div>

          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.4px' }}>
            Welcome back, {user?.name?.split(' ')[0] || 'Traveler'}
          </h1>
          <p style={{ color: '#CBD5E1', fontSize: 14, marginTop: 6 }}>
            {pInfo.tip}
          </p>
        </div>

        {/* Trip Planner Primary Options */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowJoinModal(true)}
            className="btn btn-secondary"
            style={{ padding: '12px 18px', fontSize: 14 }}
          >
            <KeyRound size={17} color="#00E5FF" />
            <span>Join a Ride Group</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenPlanRide}
            className="btn btn-primary"
            style={{ padding: '12px 22px', fontSize: 14 }}
          >
            <Plus size={18} />
            <span>Plan a New Ride</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Active Expedition Live Banner */}
      {activeTrip && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card"
          style={{
            marginBottom: 26,
            background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.12) 0%, rgba(0, 229, 255, 0.08) 100%)',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#10B981'
            }}>
              {activeTrip.vehicleType === 'car' ? <Car size={24} /> : <Bike size={24} />}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="pulsing-dot" />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#10B981', letterSpacing: '0.5px' }}>
                  ACTIVE EXPEDITION LIVE NOW • CODE: {activeTrip.inviteCode}
                </span>
              </div>
              <h2 style={{ fontSize: 19, fontWeight: 800, color: '#F8FAFC', marginTop: 2 }}>{activeTrip.name}</h2>
              <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 2 }}>
                {activeTrip.origin?.name} ➔ {activeTrip.destination?.name} •{' '}
                {activeTrip.routeSummary?.distanceKm || 685} km • {(activeTrip.halts || []).length} Halts
              </div>
            </div>
          </div>

          <button onClick={() => onOpenTripRoom(activeTrip.id)} className="btn btn-launch" style={{ padding: '11px 20px' }}>
            <MapIcon size={16} /> Open Live Trip Room & Map →
          </button>
        </motion.div>
      )}

      {/* Main Feature Bento Grid: Trip Planner, Navigator & Maps, Alerts, Cost Breakdown */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 18,
        marginBottom: 28,
      }}>
        <motion.div
          whileHover={{ y: -3 }}
          onClick={onOpenPlanRide}
          className="card card-interactive"
          style={{ cursor: 'pointer' }}
        >
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(0,229,255,0.14)', color: '#00E5FF', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Compass size={22} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC' }}>Trip Planner & Halts</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Create a Ride Room, pick Kolkata ➔ Himachal or Benaras routes, and set Lunch, Scenic & Night Halts.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 5 }}>
            Plan a New Ride <ArrowRight size={14} />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => activeTrip ? onOpenTripRoom(activeTrip.id) : setActiveTab('map')}
          className="card card-interactive"
          style={{ cursor: 'pointer' }}
        >
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(139,92,246,0.16)', color: '#A78BFA', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Navigation size={22} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC' }}>SmartPath Navigator</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Compare fastest & scenic highways, track live member pins, and navigate seamlessly on Google/Dark maps.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: '#A78BFA', display: 'flex', alignItems: 'center', gap: 5 }}>
            Open Live Map <ArrowRight size={14} />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => setActiveTab('expenses')}
          className="card card-interactive"
          style={{ cursor: 'pointer' }}
        >
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(245,158,11,0.16)', color: '#F59E0B', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Wallet size={22} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC' }}>Trip Cost Breakdown</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            See how much each member spent across Fuel, Food, Night Halts & Tolls, plus easy final settlement.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 5 }}>
            View Cost Breakdown <ArrowRight size={14} />
          </div>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          onClick={() => setActiveTab('safety')}
          className="card card-interactive"
          style={{ cursor: 'pointer' }}
        >
          <div style={{ width: 42, height: 42, borderRadius: 10, background: 'rgba(239,68,68,0.16)', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <ShieldAlert size={22} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC' }}>Safety, SOS & Alerts</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Instant SOS Distress Beacon plus 1-Tap Low Fuel, Obstacle, Pull Over, Weather & Police alerts.
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              onClick={(e) => { e.stopPropagation(); onOpenQuickAlert(); }}
              className="btn btn-secondary"
              style={{ padding: '5px 10px', fontSize: 11 }}
            >
              ⚡ Quick Alert
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onOpenSos(); }}
              className="btn btn-danger"
              style={{ padding: '5px 10px', fontSize: 11 }}
            >
              🚨 SOS
            </button>
          </div>
        </motion.div>
      </div>

      {/* Offline Bike Maps + Google Maps API Key Config Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: 20,
        marginBottom: 30,
      }}>
        {/* Offline Bike Route Maps */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Download size={17} color="#00E5FF" />
                <span>Offline Downloaded Bike Maps</span>
              </h3>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Pre-cached bike corridors for low-network mountain & highway zones
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {OFFLINE_BIKE_MAP_PACKS.map((pack) => {
              const isCached = Boolean(downloadedMaps[pack.id]);
              const isDownloading = downloadingId === pack.id;

              return (
                <div
                  key={pack.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    background: '#0B1120',
                    border: `1px solid ${isCached ? 'rgba(16,185,129,0.35)' : 'rgba(148,163,184,0.16)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#F8FAFC' }}>{pack.title}</div>
                    <div style={{ fontSize: 11, color: '#94A3B8' }}>
                      {pack.highways} • {pack.distanceKm} km ({pack.sizeMb} MB)
                    </div>
                    {isDownloading && (
                      <div style={{ marginTop: 6, width: 200 }}>
                        <div style={{ height: 4, background: '#1E293B', borderRadius: 4, overflow: 'hidden' }}>
                          <div style={{ width: `${downloadProgress}%`, height: '100%', background: '#00E5FF' }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {isCached ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, color: '#10B981', whiteSpace: 'nowrap' }}>
                      <CheckCircle2 size={14} /> Cached Offline
                    </span>
                  ) : (
                    <button
                      onClick={() => handleDownloadOfflineMap(pack)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 11, whiteSpace: 'nowrap' }}
                    >
                      <Download size={13} /> {isDownloading ? `${Math.min(100, downloadProgress)}%` : 'Download'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Map Engine & Google Maps API Key Placeholder + Solo Check-in */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Key size={17} color="#F59E0B" />
              <span>Map Provider & API Key Setup</span>
            </h3>
            <p style={{ fontSize: 12, color: '#94A3B8', marginTop: 4 }}>
              Currently running <strong style={{ color: '#10B981' }}>Interactive Leaflet + Offline Bike Route Engine</strong> (zero API key needed for demo). You can attach a Google Maps API Key anytime below:
            </p>

            <form onSubmit={handleSaveApiKey} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                type="text"
                className="input"
                placeholder="Optional: Paste Google Maps API Key later (AIza...)"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                {apiKeySaved ? 'Saved ✓' : 'Save Key'}
              </button>
            </form>
          </div>

          {/* Mode-Adaptive Widget */}
          <div style={{
            padding: 12,
            borderRadius: 10,
            background: '#0B1120',
            border: `1px solid ${pInfo.color}33`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            {travelPersona === 'solo' ? (
              <>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <User size={14} /> Solo Scheduled Safety Check-in
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>
                    {soloCheckInActive ? 'Check-in active: Auto-alerts emergency contact if missed.' : 'Enable 2-hour automated check-in pings for solo safety.'}
                  </div>
                </div>
                <button
                  onClick={() => setSoloCheckInActive(!soloCheckInActive)}
                  className={`btn ${soloCheckInActive ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: 11 }}
                >
                  {soloCheckInActive ? 'Active ✓' : 'Arm Check-in'}
                </button>
              </>
            ) : (
              <>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: pInfo.color, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} /> {travelPersona === 'friends_family' ? 'Family Comfort & Checklist Ready' : 'Convoy Role Coordination Ready'}
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>
                    {travelPersona === 'friends_family'
                      ? 'Auto-suggests family rest stops, meal breaks & shared expense ledger.'
                      : 'Captain, Sweeper & Navigator roles with live member pins on launch.'}
                  </div>
                </div>
                <button onClick={onOpenPlanRide} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 11 }}>
                  Start Ride
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Your Ride Rooms / Expeditions */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 19, fontWeight: 800, color: '#F8FAFC' }}>
            Your Trip Rooms & Expeditions ({trips.length})
          </h2>
          <button onClick={onOpenPlanRide} className="btn btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
            <Plus size={14} /> New Ride Room
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#94A3B8' }}>Loading trips...</p>
        ) : trips.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <p style={{ color: '#94A3B8', marginBottom: 14 }}>No trips created yet. Plan a new ride to begin!</p>
            <button onClick={onOpenPlanRide} className="btn btn-primary">
              <Plus size={16} /> Plan a New Ride
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 16 }}>
            {trips.map((trip) => (
              <motion.div
                key={trip.id}
                whileHover={{ y: -2 }}
                onClick={() => onOpenTripRoom(trip.id)}
                className="card card-interactive"
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {trip.vehicleType === 'car' ? <Car size={13} /> : <Bike size={13} />}
                      <span>{trip.vehicleType === 'car' ? 'CAR RIDE' : 'BIKE RIDE'}</span>
                      <span>•</span>
                      <span>CODE: {trip.inviteCode}</span>
                    </div>
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: '#F8FAFC', marginTop: 3 }}>{trip.name}</h3>
                  </div>
                  <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                    {trip.status}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: '#CBD5E1', marginBottom: 10 }}>
                  {trip.origin?.name} ➔ {trip.destination?.name}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#94A3B8', borderTop: '1px solid rgba(148,163,184,0.12)', paddingTop: 10 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Users size={13} /> {Math.max(trip.members?.length || 1, trip.plannedMemberCount || 1)} Members
                    {trip.routeSummary?.distanceKm ? ` • ${trip.routeSummary.distanceKm} km` : ''}
                  </span>
                  <span style={{ color: '#00E5FF', fontWeight: 700 }}>Open Trip Room →</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Join a Ride Group Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 6 }}>Join a Ride Group</h2>
            <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 18 }}>
              Enter the 6-character invite code shared by your Group Captain (e.g. <strong>KOL101</strong> or <strong>HIM202</strong>).
            </p>
            {joinError && (
              <div style={{ background: 'rgba(239,68,68,0.12)', color: '#FCA5A5', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {joinError}
              </div>
            )}
            <form onSubmit={handleJoinGroup} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input
                type="text"
                required
                maxLength={6}
                className="input"
                placeholder="KOL101"
                value={inviteCodeInput}
                onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 22, textAlign: 'center', letterSpacing: '6px', color: '#00E5FF' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={joining} className="btn btn-primary">
                  {joining ? 'Joining...' : 'Join Trip Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
