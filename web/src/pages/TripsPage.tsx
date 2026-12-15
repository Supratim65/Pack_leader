import React, { useState, useEffect } from 'react';
import {
  ITrip,
  TripStatus,
  TravelMode,
  TRAVEL_MODE_LABELS,
} from '@packleader/shared';
import { fetchMyTrips, createTrip, joinTripByCode, updateTripStatus } from '../services/trip.api';
import {
  Plus,
  KeyRound,
  Users,
  Navigation,
  Compass,
  ArrowRight,
  Play,
  Bike,
  Car,
} from 'lucide-react';

interface TripsPageProps {
  onSelectTrip: (tripId: string) => void;
  onOpenPlanRide?: () => void;
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
  showJoinModal: boolean;
  setShowJoinModal: (show: boolean) => void;
}

export function TripsPage({
  onSelectTrip,
  onOpenPlanRide,
  showCreateModal,
  setShowCreateModal,
  showJoinModal,
  setShowJoinModal,
}: TripsPageProps) {
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [filter, setFilter] = useState<'ALL' | TripStatus>('ALL');
  const [loading, setLoading] = useState(true);

  const [tripName, setTripName] = useState('');
  const [travelMode, setTravelMode] = useState<TravelMode>(TravelMode.MOTORCYCLE);
  const [originName, setOriginName] = useState('');
  const [originAddress, setOriginAddress] = useState('');
  const [destName, setDestName] = useState('');
  const [destAddress, setDestAddress] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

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
          name: originName.trim() || 'Kolkata',
          address: originAddress.trim(),
          coordinates: { latitude: 22.5726, longitude: 88.3639 },
        },
        destination: {
          name: destName.trim() || 'Benaras (Varanasi)',
          address: destAddress.trim(),
          coordinates: { latitude: 25.3176, longitude: 82.9739 },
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

  const filteredTrips = trips.filter((t) => (filter === 'ALL' ? true : t.status === filter));

  return (
    <div className="pl-page-wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Trips & Ride Groups</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 3 }}>
            Manage group travels, inspect itineraries, and coordinate invites.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => setShowJoinModal(true)} className="btn btn-secondary">
            <KeyRound size={15} color="#FF8A00" /> Join via Code
          </button>
          <button onClick={() => (onOpenPlanRide ? onOpenPlanRide() : setShowCreateModal(true))} className="btn btn-primary">
            <Plus size={16} /> Plan New Ride
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, overflowX: 'auto', paddingBottom: 4 }}>
        {(['ALL', TripStatus.ACTIVE, TripStatus.PLANNED, TripStatus.COMPLETED] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            style={{
              padding: '6px 14px', borderRadius: 999, fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
              textTransform: 'uppercase', border: '1px solid',
              borderColor: filter === status ? 'var(--orange-primary)' : 'var(--border-color)',
              background: filter === status ? 'var(--orange-tint)' : 'var(--bg-card)',
              color: filter === status ? 'var(--orange-primary)' : 'var(--text-secondary)',
            }}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-secondary)' }}>Loading expeditions...</p>
      ) : filteredTrips.length === 0 ? (
        <div className="card" style={{ borderStyle: 'dashed', padding: 44, textAlign: 'center' }}>
          <Compass size={38} color="#707D8F" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>No Expeditions Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4, marginBottom: 16 }}>
            {filter !== 'ALL' ? `No trips currently marked as ${filter}.` : 'Create your first expedition to begin.'}
          </p>
          <button onClick={() => (onOpenPlanRide ? onOpenPlanRide() : setShowCreateModal(true))} className="btn btn-primary">
            <Plus size={15} /> Create Trip
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
          {filteredTrips.map((trip) => (
            <div
              key={trip.id}
              onClick={() => onSelectTrip(trip.id)}
              className="card card-interactive"
              style={{
                cursor: 'pointer',
                borderLeft: trip.status === TripStatus.ACTIVE ? '4px solid var(--success)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--orange-primary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {trip.vehicleType === 'car' ? <Car size={13} /> : <Bike size={13} />}
                    <span>{TRAVEL_MODE_LABELS[trip.travelMode]}</span>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, marginTop: 4 }}>{trip.name}</h3>
                </div>
                <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                  {trip.status}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Navigation size={14} color="#707D8F" />
                  <span>{trip.origin?.name || 'Origin'} → {trip.destination?.name || 'Destination'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={14} color="#707D8F" />
                  <span>{Math.max(trip.members?.length || 1, trip.plannedMemberCount || 1)} Members</span>
                </div>
                <div style={{
                  background: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: 8,
                  border: '1px solid var(--border-color)', fontFamily: 'var(--font-mono)', fontSize: 12,
                  display: 'flex', justifyContent: 'space-between',
                }}>
                  <span>Invite Code:</span>
                  <strong style={{ color: 'var(--orange-primary)' }}>{trip.inviteCode}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                {trip.status === TripStatus.PLANNED ? (
                  <button
                    onClick={(e) => handleQuickStart(e, trip.id)}
                    className="btn btn-primary"
                    style={{ padding: '6px 13px', fontSize: 12 }}
                  >
                    <Play size={13} /> Launch
                  </button>
                ) : (
                  <span style={{ fontSize: 12, color: trip.status === TripStatus.ACTIVE ? 'var(--success)' : 'var(--text-muted)', fontWeight: 600 }}>
                    {trip.status === TripStatus.ACTIVE ? '● Active in transit' : 'Completed'}
                  </span>
                )}

                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--orange-primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  Open Room <ArrowRight size={13} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Create Modal (fallback) */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>Plan a New Expedition</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Set your destination and rally your travel group.
            </p>

            {createError && (
              <div style={{ background: 'var(--danger-tint)', color: '#FCA5A5', padding: '10px 13px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTrip} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
                  Expedition Name
                </label>
                <input
                  type="text" required className="input"
                  placeholder="e.g. Kolkata to Benaras Run"
                  value={tripName} onChange={(e) => setTripName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
                  Travel Mode
                </label>
                <select className="input" value={travelMode} onChange={(e) => setTravelMode(e.target.value as TravelMode)}>
                  <option value={TravelMode.MOTORCYCLE}>Motorcycle Convoy</option>
                  <option value={TravelMode.ROAD_TRIP}>Road Trip</option>
                  <option value={TravelMode.HIKING}>Hiking / Backcountry</option>
                  <option value={TravelMode.FAMILY}>Family Travel</option>
                  <option value={TravelMode.SOLO}>Solo Adventure</option>
                </select>
              </div>

              <div className="pl-two-col" style={{ gap: 10 }}>
                <input type="text" required className="input" placeholder="Starting Location" value={originName} onChange={(e) => setOriginName(e.target.value)} />
                <input type="text" className="input" placeholder="Origin Address" value={originAddress} onChange={(e) => setOriginAddress(e.target.value)} />
              </div>

              <div className="pl-two-col" style={{ gap: 10 }}>
                <input type="text" required className="input" placeholder="Destination Name" value={destName} onChange={(e) => setDestName(e.target.value)} />
                <input type="text" className="input" placeholder="Destination Address" value={destAddress} onChange={(e) => setDestAddress(e.target.value)} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={creating} className="btn btn-primary">{creating ? 'Creating...' : 'Create Trip'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Modal */}
      {showJoinModal && (
        <div className="modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>Join a Ride Group</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Enter the 6-character code shared by your Captain.
            </p>

            {joinError && (
              <div style={{ background: 'var(--danger-tint)', color: '#FCA5A5', padding: '10px 13px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {joinError}
              </div>
            )}

            <form onSubmit={handleJoinTrip} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input
                type="text" required maxLength={6} className="input"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 22, textAlign: 'center', letterSpacing: '6px', textTransform: 'uppercase', color: 'var(--orange-primary)' }}
                placeholder="KOL101"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowJoinModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={joining} className="btn btn-primary">{joining ? 'Joining...' : 'Join Group'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
