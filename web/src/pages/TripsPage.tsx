import React, { useState, useEffect } from 'react';
import {
  ITrip,
  TripStatus,
  TravelMode,
  TRAVEL_MODE_LABELS,
  TRAVEL_MODE_ICONS,
} from '@packleader/shared';
import { fetchMyTrips, createTrip, joinTripByCode, updateTripStatus } from '../services/trip.api';
import {
  Plus,
  KeyRound,
  Filter,
  Users,
  Navigation,
  Calendar,
  Compass,
  ArrowRight,
  Play,
} from 'lucide-react';

interface TripsPageProps {
  onSelectTrip: (tripId: string) => void;
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
  showJoinModal: boolean;
  setShowJoinModal: (show: boolean) => void;
}

export function TripsPage({
  onSelectTrip,
  showCreateModal,
  setShowCreateModal,
  showJoinModal,
  setShowJoinModal,
}: TripsPageProps) {
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [filter, setFilter] = useState<'ALL' | TripStatus>('ALL');
  const [loading, setLoading] = useState(true);

  // Create Trip form
  const [tripName, setTripName] = useState('');
  const [travelMode, setTravelMode] = useState<TravelMode>(TravelMode.MOTORCYCLE);
  const [originName, setOriginName] = useState('');
  const [originAddress, setOriginAddress] = useState('');
  const [destName, setDestName] = useState('');
  const [destAddress, setDestAddress] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // Join Trip form
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    setLoading(true);
    try {
      const data = await fetchMyTrips();
      setTrips(data);
    } catch (err) {
      console.warn('Failed to load trips:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);

    try {
      const newTrip = await createTrip({
        name: tripName.trim(),
        travelMode,
        origin: {
          name: originName.trim() || 'Starting Point',
          address: originAddress.trim(),
          coordinates: { latitude: 37.7749, longitude: -122.4194 },
        },
        destination: {
          name: destName.trim() || 'Destination Point',
          address: destAddress.trim(),
          coordinates: { latitude: 37.8044, longitude: -122.2712 },
        },
      });

      setShowCreateModal(false);
      setTripName('');
      setOriginName('');
      setOriginAddress('');
      setDestName('');
      setDestAddress('');
      await loadTrips();
      onSelectTrip(newTrip.id);
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create trip');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    setJoining(true);

    try {
      const joined = await joinTripByCode(inviteCode.trim());
      setShowJoinModal(false);
      setInviteCode('');
      await loadTrips();
      onSelectTrip(joined.id);
    } catch (err: any) {
      setJoinError(err.message || 'Invalid or expired invite code');
    } finally {
      setJoining(false);
    }
  };

  const handleQuickStart = async (e: React.MouseEvent, tripId: string) => {
    e.stopPropagation();
    try {
      await updateTripStatus(tripId, TripStatus.ACTIVE);
      await loadTrips();
      onSelectTrip(tripId);
    } catch (err: any) {
      alert(err.message || 'Could not start trip');
    }
  };

  const filteredTrips = trips.filter((t) => {
    if (filter === 'ALL') return true;
    return t.status === filter;
  });

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#F8FAFC' }}>Expeditions & Trips</h1>
          <p style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>
            Manage group travels, review routes, and invite riders.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => setShowJoinModal(true)} className="btn btn-secondary">
            <KeyRound size={16} /> Enter Invite Code
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            <Plus size={16} /> Plan New Expedition
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: 8,
        marginBottom: 24,
        overflowX: 'auto',
        paddingBottom: 4
      }}>
        {(['ALL', TripStatus.ACTIVE, TripStatus.PLANNED, TripStatus.COMPLETED] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            style={{
              padding: '6px 14px',
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 700,
              border: '1px solid',
              borderColor: filter === status ? '#00E5FF' : '#1E293B',
              background: filter === status ? 'rgba(0, 229, 255, 0.15)' : '#111827',
              color: filter === status ? '#00E5FF' : '#94A3B8',
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            {status}
          </button>
        ))}
      </div>

      {/* Trips Grid */}
      {loading ? (
        <p style={{ color: '#94A3B8' }}>Loading expeditions...</p>
      ) : filteredTrips.length === 0 ? (
        <div style={{
          background: '#111827',
          border: '1px dashed #334155',
          borderRadius: 14,
          padding: 48,
          textAlign: 'center'
        }}>
          <Compass size={40} color="#64748B" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#F8FAFC' }}>No Expeditions Found</h3>
          <p style={{ color: '#94A3B8', fontSize: 13, marginTop: 4, marginBottom: 16 }}>
            {filter !== 'ALL' ? `No trips currently marked as ${filter}.` : 'Create your first adventure now!'}
          </p>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            <Plus size={15} /> Create Trip
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
          {filteredTrips.map((trip) => (
            <div
              key={trip.id}
              onClick={() => onSelectTrip(trip.id)}
              className="card"
              style={{
                cursor: 'pointer',
                borderLeft: trip.status === TripStatus.ACTIVE ? '4px solid #10B981' : undefined
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#00E5FF', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{TRAVEL_MODE_ICONS[trip.travelMode]}</span>
                    <span>{TRAVEL_MODE_LABELS[trip.travelMode]}</span>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginTop: 4 }}>
                    {trip.name}
                  </h3>
                </div>
                <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                  {trip.status}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#94A3B8', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Navigation size={15} color="#64748B" />
                  <span>{trip.origin?.name || 'Origin'} → {trip.destination?.name || 'Destination'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={15} color="#64748B" />
                  <span>{trip.members?.length || 1} Pack Members</span>
                </div>
                <div style={{
                  background: '#0F172A',
                  padding: '6px 12px',
                  borderRadius: 6,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  color: '#CBD5E1',
                  display: 'flex',
                  justifyContent: 'space-between'
                }}>
                  <span>Invite Code:</span>
                  <strong style={{ color: '#00E5FF' }}>{trip.inviteCode}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #1E293B', paddingTop: 12 }}>
                {trip.status === TripStatus.PLANNED ? (
                  <button
                    onClick={(e) => handleQuickStart(e, trip.id)}
                    className="btn btn-primary"
                    style={{ padding: '6px 14px', fontSize: 12 }}
                  >
                    <Play size={13} /> Start Expedition
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: '#64748B' }}>
                    {trip.status === TripStatus.ACTIVE ? '🟢 Live in progress' : 'Trip finished'}
                  </span>
                )}

                <span style={{ fontSize: 12, fontWeight: 700, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 4 }}>
                  Details <ArrowRight size={13} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Trip Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#F8FAFC', marginBottom: 6 }}>Plan a New Expedition</h2>
            <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 20 }}>
              Set your destination and rally your pack members.
            </p>

            {createError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTrip} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Expedition Name
                </label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Pacific Coast Highway Run"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Travel Mode
                </label>
                <select
                  className="input"
                  value={travelMode}
                  onChange={(e) => setTravelMode(e.target.value as TravelMode)}
                >
                  <option value={TravelMode.MOTORCYCLE}>🏍️ Motorcycle Convoy</option>
                  <option value={TravelMode.ROAD_TRIP}>🚗 Road Trip</option>
                  <option value={TravelMode.HIKING}>🥾 Hiking / Backcountry</option>
                  <option value={TravelMode.FAMILY}>👨‍👩‍👦 Family Travel</option>
                  <option value={TravelMode.SOLO}>🎒 Solo Adventure</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Starting Location Name
                  </label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="e.g. San Francisco"
                    value={originName}
                    onChange={(e) => setOriginName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Origin Address
                  </label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Street or Landmark"
                    value={originAddress}
                    onChange={(e) => setOriginAddress(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Destination Name
                  </label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="e.g. Big Sur Coastal Camp"
                    value={destName}
                    onChange={(e) => setDestName(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Destination Address
                  </label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Address or Coordinates"
                    value={destAddress}
                    onChange={(e) => setDestAddress(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn btn-primary">
                  {creating ? 'Creating...' : 'Create Expedition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Trip Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#F8FAFC', marginBottom: 6 }}>Join an Expedition</h2>
            <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 20 }}>
              Enter the 6-character code provided by your Pack Leader.
            </p>

            {joinError && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinTrip} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  6-Character Invite Code
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  className="input"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 22,
                    textAlign: 'center',
                    letterSpacing: '6px',
                    textTransform: 'uppercase',
                    color: '#00E5FF'
                  }}
                  placeholder="ABC123"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={joining} className="btn btn-primary">
                  {joining ? 'Verifying...' : 'Join Pack'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
