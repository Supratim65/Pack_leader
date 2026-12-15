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
} from '../data/indianRoutes';
import { getActiveGeoapifyKey, saveGeoapifyKey } from '../services/geoapify.service';
import {
  Compass,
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
  MapPin,
  Clock,
  User,
  Sparkles,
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
    color: '#3D83B9',
    tip: 'Safety check-in monitor armed • Offline bike corridors & SmartPath ready.',
    badge: 'SOLO EXPLORER',
  },
  friends_family: {
    label: 'Friends & Family Mode',
    color: '#25C47A',
    tip: 'Comfort rest & lunch halts prioritized • Shared cost breakdown enabled.',
    badge: 'FRIENDS & FAMILY',
  },
  group: {
    label: 'Group / Convoy Mode',
    color: '#FF8A00',
    tip: 'Captain & Sweeper live radar active • 1-Tap tactical alerts & SOS armed.',
    badge: 'GROUP CONVOY',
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

  // API Key State
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getActiveGeoapifyKey() || googleMapsApiKey);
  const [apiKeySaved, setApiKeySaved] = useState(false);

  // Offline Maps
  const [downloadedMaps, setDownloadedMaps] = useState<Record<string, OfflineBikeMapPack>>(() =>
    getDownloadedOfflineMaps()
  );
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Solo Check-in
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
    saveGeoapifyKey(apiKeyDraft.trim());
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
  const geoKeyActive = Boolean(getActiveGeoapifyKey());

  return (
    <div className="pl-page-wrap">
      {/* Welcome / Command Hero */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{
          background: 'linear-gradient(135deg, #151F2C 0%, #111925 65%, #1B2736 100%)',
          border: '1px solid var(--border-color)',
          borderRadius: 16,
          padding: '24px 26px',
          marginBottom: 22,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 18,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ maxWidth: 640, zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, color: pInfo.color,
              background: `${pInfo.color}1c`, border: `1px solid ${pInfo.color}44`,
              padding: '3px 10px', borderRadius: 999, letterSpacing: '0.04em',
            }}>
              {pInfo.badge}
            </span>

            <div style={{ display: 'flex', gap: 4 }}>
              {(['solo', 'friends_family', 'group'] as TravelPersona[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setTravelPersona(m)}
                  style={{
                    padding: '3px 9px', borderRadius: 999, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    border: '1px solid var(--border-color)',
                    background: travelPersona === m ? 'var(--bg-elevated)' : 'transparent',
                    color: travelPersona === m ? 'var(--orange-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {m === 'solo' ? 'Solo' : m === 'friends_family' ? 'Family' : 'Group'}
                </button>
              ))}
            </div>
          </div>

          <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            Ready for the road, {user?.name?.split(' ')[0] || 'Explorer'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 6 }}>
            {pInfo.tip}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', zIndex: 1 }}>
          <button
            onClick={() => setShowJoinModal(true)}
            className="btn btn-secondary"
            style={{ padding: '11px 16px' }}
          >
            <KeyRound size={16} color="#FF8A00" />
            <span>Join a Ride Group</span>
          </button>

          <button
            onClick={onOpenPlanRide}
            className="btn btn-primary"
            style={{ padding: '11px 20px' }}
          >
            <Plus size={17} />
            <span>Plan a New Ride</span>
          </button>
        </div>
      </motion.section>

      {/* Active Expedition Spotlight Card */}
      {activeTrip && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.04 }}
          className="card"
          style={{
            marginBottom: 22,
            background: 'var(--bg-card)',
            borderColor: 'rgba(37, 196, 122, 0.4)',
            padding: '20px 22px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{
                width: 46, height: 46, borderRadius: 12,
                background: 'var(--success-tint)', border: '1px solid rgba(37, 196, 122, 0.35)',
                color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                {activeTrip.vehicleType === 'car' ? <Car size={22} /> : <Bike size={22} />}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="badge badge-active">
                    <span className="pulsing-dot" style={{ width: 6, height: 6 }} />
                    Live Expedition
                  </span>
                  <span style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                    CODE: <strong style={{ color: 'var(--orange-primary)' }}>{activeTrip.inviteCode}</strong>
                  </span>
                </div>

                <h2 style={{ fontSize: 19, fontWeight: 800, marginTop: 6 }}>{activeTrip.name}</h2>

                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 6, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={13} color="#FF8A00" />
                    {activeTrip.origin?.name} → {activeTrip.destination?.name}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)' }}>
                    <Navigation size={13} color="#3D83B9" />
                    {activeTrip.routeSummary?.distanceKm || 685} km
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={13} color="#25C47A" />
                    {(activeTrip.halts || []).length} planned stops
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Users size={13} color="#A0AAB8" />
                    {Math.max(activeTrip.members?.length || 1, activeTrip.plannedMemberCount || 1)} participants
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button onClick={() => onOpenTripRoom(activeTrip.id)} className="btn btn-primary" style={{ padding: '10px 18px' }}>
                Open Live Trip Room <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Route Progress Indicator */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 6 }}>
              <span>Expedition Progress • Group active on corridor</span>
              <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--success)', fontWeight: 700 }}>In Transit • 38%</span>
            </div>
            <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-main)', overflow: 'hidden' }}>
              <div style={{ width: '38%', height: '100%', background: 'linear-gradient(90deg, #FF8A00 0%, #25C47A 100%)', borderRadius: 999 }} />
            </div>
          </div>
        </motion.section>
      )}

      {/* 4 Compact Feature Cards */}
      <section className="pl-four-col" style={{ marginBottom: 22 }}>
        <div onClick={onOpenPlanRide} className="card card-interactive" style={{ cursor: 'pointer' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--orange-tint)',
            color: 'var(--orange-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <Compass size={20} />
          </div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>Trip Planner & Halts</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.5 }}>
            Build ride rooms, assign Captain & crew roles, and mark Lunch, Scenic & Night Halts.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: 'var(--orange-primary)', display: 'flex', alignItems: 'center', gap: 5 }}>
            Plan a New Ride <ArrowRight size={13} />
          </div>
        </div>

        <div onClick={() => setActiveTab('map')} className="card card-interactive" style={{ cursor: 'pointer' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--nav-blue-tint)',
            color: 'var(--nav-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <Navigation size={20} />
          </div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>SmartPath Navigator</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.5 }}>
            Compare fastest, cheapest & scenic routes with live Geoapify maps and pack radar.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: '#6DB3E8', display: 'flex', alignItems: 'center', gap: 5 }}>
            Open Live Map <ArrowRight size={13} />
          </div>
        </div>

        <div onClick={() => setActiveTab('expenses')} className="card card-interactive" style={{ cursor: 'pointer' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--success-tint)',
            color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <Wallet size={20} />
          </div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>Trip Cost Breakdown</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.5 }}>
            Track member spending across fuel, food, tolls & stays with minimal settlements.
          </p>
          <div style={{ marginTop: 12, fontSize: 12, fontWeight: 700, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 5 }}>
            View Finance <ArrowRight size={13} />
          </div>
        </div>

        <div onClick={() => setActiveTab('safety')} className="card card-interactive" style={{ cursor: 'pointer' }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, background: 'var(--danger-tint)',
            color: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12,
          }}>
            <ShieldAlert size={20} />
          </div>
          <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>Safety, SOS & Alerts</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.5 }}>
            Countdown SOS beacon plus 1-tap Low Fuel, Obstacle, Weather & Police alerts.
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              onClick={(e) => { e.stopPropagation(); onOpenQuickAlert(); }}
              className="btn btn-secondary"
              style={{ padding: '5px 10px', fontSize: 11 }}
            >
              Quick Alert
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onOpenSos(); }}
              className="btn btn-danger"
              style={{ padding: '5px 10px', fontSize: 11 }}
            >
              SOS
            </button>
          </div>
        </div>
      </section>

      {/* Offline Bike Maps & Map Provider Row */}
      <section className="pl-two-col" style={{ marginBottom: 24 }}>
        {/* Offline Bike Corridors */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Download size={16} color="#FF8A00" />
                <span>Offline Bike Route Maps</span>
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Pre-cached bike corridors for low-signal highway & mountain stretches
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
                    padding: '11px 13px',
                    borderRadius: 10,
                    background: 'var(--bg-secondary)',
                    border: `1px solid ${isCached ? 'rgba(37, 196, 122, 0.35)' : 'var(--border-color)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{pack.title}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {pack.highways} • <span style={{ fontFamily: 'var(--font-mono)' }}>{pack.distanceKm} km</span> ({pack.sizeMb} MB)
                    </div>
                    {isDownloading && (
                      <div style={{ marginTop: 6, width: 180, height: 4, background: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
                        <div style={{ width: `${downloadProgress}%`, height: '100%', background: 'var(--orange-primary)' }} />
                      </div>
                    )}
                  </div>

                  {isCached ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, color: 'var(--success)', whiteSpace: 'nowrap' }}>
                      <CheckCircle2 size={14} /> Cached
                    </span>
                  ) : (
                    <button
                      onClick={() => handleDownloadOfflineMap(pack)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 11.5, whiteSpace: 'nowrap' }}
                    >
                      <Download size={13} /> {isDownloading ? `${Math.min(100, downloadProgress)}%` : 'Download'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Map Engine & Mode Preferences */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <h3 style={{ fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Key size={16} color="#3D83B9" />
              <span>Geoapify Maps & Routing API</span>
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
              Status:{' '}
              <strong style={{ color: geoKeyActive ? 'var(--success)' : 'var(--orange-secondary)' }}>
                {geoKeyActive
                  ? 'Connected — Live Tiles, City Autocomplete & Motorcycle Routing'
                  : 'Offline / OpenStreetMap Fallback Active'}
              </strong>
            </p>

            <form onSubmit={handleSaveApiKey} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                type="password"
                className="input"
                placeholder="Geoapify API Key..."
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary" style={{ whiteSpace: 'nowrap' }}>
                {apiKeySaved ? 'Saved ✓' : 'Update Key'}
              </button>
            </form>
          </div>

          <div style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}>
            {travelPersona === 'solo' ? (
              <>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#6DB3E8', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <User size={14} /> Solo Scheduled Check-in
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {soloCheckInActive ? 'Armed: Notifies emergency contact if missed.' : 'Enable automated safety pings for solo travel.'}
                  </div>
                </div>
                <button
                  onClick={() => setSoloCheckInActive(!soloCheckInActive)}
                  className={`btn ${soloCheckInActive ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '6px 12px', fontSize: 11.5 }}
                >
                  {soloCheckInActive ? 'Armed ✓' : 'Arm Check-in'}
                </button>
              </>
            ) : (
              <>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: pInfo.color, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} /> {travelPersona === 'friends_family' ? 'Family Comfort & Ledger Ready' : 'Convoy Coordination Ready'}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {travelPersona === 'friends_family'
                      ? 'Suggests meal & rest halts with fair expense splitting.'
                      : 'Captain, Sweeper & Navigator roles with live pins.'}
                  </div>
                </div>
                <button onClick={onOpenPlanRide} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 11.5 }}>
                  New Ride
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Trips & Expeditions Grid */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800 }}>
            Expeditions & Ride Rooms ({trips.length})
          </h2>
          <button onClick={() => setActiveTab('trips')} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>
            Manage All Trips <ArrowRight size={13} />
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Loading expeditions...</p>
        ) : trips.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 36 }}>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 14 }}>No expeditions planned yet.</p>
            <button onClick={onOpenPlanRide} className="btn btn-primary">
              <Plus size={16} /> Plan a New Ride
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 16 }}>
            {trips.map((trip) => (
              <div
                key={trip.id}
                onClick={() => onOpenTripRoom(trip.id)}
                className="card card-interactive"
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--orange-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {trip.vehicleType === 'car' ? <Car size={13} /> : <Bike size={13} />}
                      <span>{trip.vehicleType === 'car' ? 'CAR' : 'BIKE'}</span>
                      <span>•</span>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{trip.inviteCode}</span>
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{trip.name}</h3>
                  </div>
                  <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                    {trip.status}
                  </span>
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
                  {trip.origin?.name} → {trip.destination?.name}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Users size={13} /> {Math.max(trip.members?.length || 1, trip.plannedMemberCount || 1)} Members
                    {trip.routeSummary?.distanceKm ? ` • ${trip.routeSummary.distanceKm} km` : ''}
                  </span>
                  <span style={{ color: 'var(--orange-primary)', fontWeight: 700 }}>Open Room →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Join a Ride Group Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>Join a Ride Group</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Enter the 6-character invite code shared by your Captain (e.g. <strong>KOL101</strong> or <strong>HIM202</strong>).
            </p>
            {joinError && (
              <div style={{ background: 'var(--danger-tint)', color: '#FCA5A5', padding: '10px 13px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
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
                style={{ fontFamily: 'var(--font-mono)', fontSize: 22, textAlign: 'center', letterSpacing: '6px', color: 'var(--orange-primary)' }}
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
