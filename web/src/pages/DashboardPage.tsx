import React, { useEffect, useState } from 'react';
import { ITrip, TripStatus, TRAVEL_MODE_LABELS, TRAVEL_MODE_ICONS } from '@packleader/shared';
import { fetchMyTrips } from '../services/trip.api';
import { NavTab } from '../components/Navbar';
import {
  Compass,
  Map as MapIcon,
  Wallet,
  ShieldAlert,
  ArrowRight,
  Users,
  Calendar,
  Navigation,
  Plus,
} from 'lucide-react';

interface DashboardPageProps {
  setActiveTab: (tab: NavTab) => void;
  onSelectTrip: (tripId: string) => void;
  onOpenCreateTrip: () => void;
  onOpenJoinTrip: () => void;
}

export function DashboardPage({
  setActiveTab,
  onSelectTrip,
  onOpenCreateTrip,
  onOpenJoinTrip,
}: DashboardPageProps) {
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await fetchMyTrips();
      setTrips(data);
      const active = data.find((t) => t.status === TripStatus.ACTIVE);
      setActiveTrip(active || null);
    } catch (e) {
      console.warn('Failed to load trips for dashboard:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      {/* Hero Welcome */}
      <div style={{
        background: 'linear-gradient(135deg, #111827 0%, #1e293b 100%)',
        border: '1px solid #1E293B',
        borderRadius: 16,
        padding: '36px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 32,
        boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', background: 'rgba(0, 229, 255, 0.1)', borderRadius: 20, marginBottom: 12 }}>
            <span className="pulsing-dot" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#00E5FF' }}>PACK LEADER WEB COCKPIT</span>
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, color: '#F8FAFC' }}>
            Welcome to Pack Leader
          </h1>
          <p style={{ color: '#94A3B8', fontSize: 15, marginTop: 6, maxWidth: 540 }}>
            Real-time group tracking, convoy telemetry, turn-by-turn navigation, and debt-free expense splitting for your pack.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onOpenJoinTrip} className="btn btn-secondary">
            Enter Invite Code
          </button>
          <button onClick={onOpenCreateTrip} className="btn btn-primary">
            <Plus size={16} /> Plan New Trip
          </button>
        </div>
      </div>

      {/* Active Expedition in Progress Banner */}
      {activeTrip && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          borderRadius: 14,
          padding: 24,
          marginBottom: 32,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'rgba(16, 185, 129, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24
              }}>
                {TRAVEL_MODE_ICONS[activeTrip.travelMode] || '🚗'}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="pulsing-dot" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#10B981', letterSpacing: '0.5px' }}>
                    CURRENT EXPEDITION IN PROGRESS
                  </span>
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: '#F8FAFC', marginTop: 2 }}>
                  {activeTrip.name}
                </h2>
                <div style={{ display: 'flex', gap: 16, marginTop: 4, fontSize: 13, color: '#94A3B8' }}>
                  <span>From: {activeTrip.origin?.name || 'Starting Point'}</span>
                  <span>To: {activeTrip.destination?.name || 'Destination'}</span>
                  <span>{activeTrip.members?.length || 1} Riders in Pack</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => {
                  onSelectTrip(activeTrip.id);
                  setActiveTab('map');
                }}
                className="btn btn-primary"
                style={{ padding: '10px 20px' }}
              >
                <MapIcon size={16} /> Open Pack Radar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Action Hub Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: 20,
        marginBottom: 36,
      }}>
        {/* Card 1: Trips */}
        <div
          onClick={() => setActiveTab('trips')}
          className="card"
          style={{ cursor: 'pointer' }}
        >
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: 'rgba(0, 229, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Compass size={22} color="#00E5FF" />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC' }}>Expedition Planner</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Organize trips, invite pack members, assign roles (Leader, Sweeper, Navigator).
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#00E5FF', fontSize: 13, fontWeight: 700, marginTop: 14 }}>
            <span>View All Trips ({trips.length})</span> <ArrowRight size={14} />
          </div>
        </div>

        {/* Card 2: Live Radar */}
        <div
          onClick={() => setActiveTab('map')}
          className="card"
          style={{ cursor: 'pointer' }}
        >
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: 'rgba(139, 92, 246, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <MapIcon size={22} color="#8B5CF6" />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC' }}>Live Radar & Map</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Real-time convoy telemetry, separation distance warnings, and interactive map.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8B5CF6', fontSize: 13, fontWeight: 700, marginTop: 14 }}>
            <span>Launch Cockpit Map</span> <ArrowRight size={14} />
          </div>
        </div>

        {/* Card 3: Expenses */}
        <div
          onClick={() => setActiveTab('expenses')}
          className="card"
          style={{ cursor: 'pointer' }}
        >
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: 'rgba(245, 158, 11, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Wallet size={22} color="#F59E0B" />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC' }}>Pack Ledger</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            Track fuel, meals, tolls, and calculate optimal "who owes whom" settlements.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#F59E0B', fontSize: 13, fontWeight: 700, marginTop: 14 }}>
            <span>Manage Expenses</span> <ArrowRight size={14} />
          </div>
        </div>

        {/* Card 4: Safety Hub */}
        <div
          onClick={() => setActiveTab('safety')}
          className="card"
          style={{ cursor: 'pointer' }}
        >
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <ShieldAlert size={22} color="#EF4444" />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC' }}>Safety & SOS Hub</h3>
          <p style={{ fontSize: 13, color: '#94A3B8', marginTop: 6 }}>
            1-Tap convoy quick alerts (Fuel, Hazard, Police) and emergency beacon broadcast.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#EF4444', fontSize: 13, fontWeight: 700, marginTop: 14 }}>
            <span>Open Safety Controls</span> <ArrowRight size={14} />
          </div>
        </div>
      </div>

      {/* Recent Trips Section */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#F8FAFC' }}>Your Expeditions</h2>
          <button onClick={() => setActiveTab('trips')} style={{ background: 'none', border: 'none', color: '#00E5FF', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            View All ({trips.length})
          </button>
        </div>

        {loading ? (
          <p style={{ color: '#94A3B8' }}>Loading expeditions...</p>
        ) : trips.length === 0 ? (
          <div style={{
            background: '#111827',
            border: '1px dashed #334155',
            borderRadius: 12,
            padding: 40,
            textAlign: 'center'
          }}>
            <p style={{ color: '#94A3B8', fontSize: 15, marginBottom: 16 }}>
              No expeditions planned yet. Create your first trip or join with an invite code!
            </p>
            <button onClick={onOpenCreateTrip} className="btn btn-primary">
              <Plus size={16} /> Create Trip
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {trips.slice(0, 4).map((trip) => (
              <div
                key={trip.id}
                onClick={() => {
                  onSelectTrip(trip.id);
                  setActiveTab('trips');
                }}
                className="card"
                style={{ cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#00E5FF', textTransform: 'uppercase' }}>
                      {TRAVEL_MODE_LABELS[trip.travelMode]}
                    </span>
                    <h3 style={{ fontSize: 17, fontWeight: 700, color: '#F8FAFC', marginTop: 2 }}>{trip.name}</h3>
                  </div>
                  <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                    {trip.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: '#94A3B8', marginBottom: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Navigation size={14} color="#64748B" />
                    <span>{trip.origin?.name || 'Start'} → {trip.destination?.name || 'Destination'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Users size={14} color="#64748B" />
                    <span>{trip.members?.length || 1} Pack Members • Code: <strong style={{ color: '#F8FAFC', fontFamily: 'var(--font-mono)' }}>{trip.inviteCode}</strong></span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', color: '#00E5FF', fontSize: 12, fontWeight: 700 }}>
                  Manage Trip →
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
