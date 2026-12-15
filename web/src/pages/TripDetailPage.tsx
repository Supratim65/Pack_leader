import React, { useEffect, useState, useCallback } from 'react';
import {
  ITrip,
  TripStatus,
  UserRole,
  USER_ROLE_LABELS,
  TRAVEL_MODE_LABELS,
  TRAVEL_MODE_ICONS,
} from '@packleader/shared';
import {
  fetchTripById,
  updateTripStatus,
  updateMemberRole,
  removeTripMember,
  deleteTrip,
} from '../services/trip.api';
import { useAuth } from '../contexts/AuthContext';
import { NavTab } from '../components/Navbar';
import {
  ArrowLeft,
  Copy,
  Check,
  Play,
  CheckCircle2,
  Trash2,
  Map as MapIcon,
  Wallet,
  Shield,
  UserX,
  Users,
  Navigation,
} from 'lucide-react';

interface TripDetailPageProps {
  tripId: string;
  onBack: () => void;
  setActiveTab: (tab: NavTab) => void;
}

export function TripDetailPage({ tripId, onBack, setActiveTab }: TripDetailPageProps) {
  const { user } = useAuth();
  const [trip, setTrip] = useState<ITrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [updating, setUpdating] = useState(false);

  const loadTrip = useCallback(async () => {
    try {
      const data = await fetchTripById(tripId);
      setTrip(data);
    } catch (err) {
      console.warn('Failed to load trip detail:', err);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  const isLeader = trip && user && trip.leader === user.id;

  const handleCopyCode = () => {
    if (!trip) return;
    navigator.clipboard.writeText(trip.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStatusChange = async (nextStatus: TripStatus) => {
    if (!trip) return;
    setUpdating(true);
    try {
      const updated = await updateTripStatus(trip.id, nextStatus);
      setTrip(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleRoleChange = async (memberUserId: string, newRole: UserRole) => {
    if (!trip) return;
    try {
      const updated = await updateMemberRole(trip.id, memberUserId, newRole);
      setTrip(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to update member role');
    }
  };

  const handleRemoveMember = async (memberUserId: string) => {
    if (!trip) return;
    if (!confirm('Are you sure you want to remove this member from the trip?')) return;
    try {
      const updated = await removeTripMember(trip.id, memberUserId);
      setTrip(updated);
    } catch (err: any) {
      alert(err.message || 'Failed to remove member');
    }
  };

  const handleDeleteTrip = async () => {
    if (!trip) return;
    if (!confirm('Are you sure you want to permanently delete this expedition? This action cannot be undone.')) return;
    try {
      await deleteTrip(trip.id);
      onBack();
    } catch (err: any) {
      alert(err.message || 'Failed to delete trip');
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 1000, margin: '60px auto', textAlign: 'center', color: '#94A3B8' }}>
        Loading expedition details...
      </div>
    );
  }

  if (!trip) {
    return (
      <div style={{ maxWidth: 1000, margin: '60px auto', textAlign: 'center' }}>
        <p style={{ color: '#EF4444', marginBottom: 16 }}>Trip not found or access denied.</p>
        <button onClick={onBack} className="btn btn-secondary">
          <ArrowLeft size={16} /> Return to Trips
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
      {/* Back button */}
      <button
        onClick={onBack}
        style={{
          background: 'none',
          border: 'none',
          color: '#00E5FF',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontWeight: 700,
          cursor: 'pointer',
          marginBottom: 20
        }}
      >
        <ArrowLeft size={16} /> Back to Expeditions
      </button>

      {/* Main Trip Card Header */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 22 }}>{TRAVEL_MODE_ICONS[trip.travelMode]}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#00E5FF', textTransform: 'uppercase' }}>
                {TRAVEL_MODE_LABELS[trip.travelMode]}
              </span>
              <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                {trip.status}
              </span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>{trip.name}</h1>
            <div style={{ display: 'flex', gap: 20, marginTop: 8, fontSize: 13, color: '#94A3B8' }}>
              <span>Origin: <strong style={{ color: '#CBD5E1' }}>{trip.origin?.name}</strong></span>
              <span>Destination: <strong style={{ color: '#CBD5E1' }}>{trip.destination?.name}</strong></span>
            </div>
          </div>

          {/* Quick status actions */}
          <div style={{ display: 'flex', gap: 10 }}>
            {trip.status === TripStatus.PLANNED && isLeader && (
              <button
                disabled={updating}
                onClick={() => handleStatusChange(TripStatus.ACTIVE)}
                className="btn btn-primary"
              >
                <Play size={16} /> Start Expedition
              </button>
            )}

            {trip.status === TripStatus.ACTIVE && isLeader && (
              <button
                disabled={updating}
                onClick={() => handleStatusChange(TripStatus.COMPLETED)}
                className="btn btn-secondary"
                style={{ color: '#10B981', borderColor: '#10B981' }}
              >
                <CheckCircle2 size={16} /> Finish Expedition
              </button>
            )}

            <button
              onClick={() => setActiveTab('map')}
              className="btn btn-primary"
            >
              <MapIcon size={16} /> Launch Radar
            </button>

            <button
              onClick={() => setActiveTab('expenses')}
              className="btn btn-secondary"
            >
              <Wallet size={16} /> Ledger
            </button>
          </div>
        </div>

        {/* Invite Code banner */}
        <div style={{
          marginTop: 24,
          padding: 16,
          background: '#0F172A',
          borderRadius: 10,
          border: '1px solid #1E293B',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div>
            <div style={{ fontSize: 12, color: '#94A3B8', fontWeight: 600 }}>PACK INVITE CODE</div>
            <div style={{ fontSize: 22, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)', letterSpacing: '4px' }}>
              {trip.inviteCode}
            </div>
          </div>

          <button
            onClick={handleCopyCode}
            className="btn btn-secondary"
            style={{ padding: '8px 16px', fontSize: 13 }}
          >
            {copied ? <Check size={16} color="#10B981" /> : <Copy size={16} />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Invite Code'}</span>
          </button>
        </div>
      </div>

      {/* Pack Members Roster */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={20} color="#00E5FF" />
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC' }}>
              Convoy Roster ({trip.members?.length || 0} Members)
            </h2>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1E293B', color: '#64748B', fontWeight: 600 }}>
                <th style={{ padding: '12px 16px' }}>MEMBER</th>
                <th style={{ padding: '12px 16px' }}>ROLE</th>
                <th style={{ padding: '12px 16px' }}>JOINED</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {trip.members?.map((member) => {
                const memberUserId = member.userId;
                const memberName = member.name || 'Rider';

                return (
                  <tr key={memberUserId} style={{ borderBottom: '1px solid #172033' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#F8FAFC' }}>
                        {memberName} {memberUserId === trip.leader && '👑'}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748B' }}>{member.isActive ? '🟢 Active' : '⚪ Offline'}</div>
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      {isLeader && memberUserId !== trip.leader ? (
                        <select
                          className="input"
                          style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
                          value={member.role}
                          onChange={(e) => handleRoleChange(memberUserId, e.target.value as UserRole)}
                        >
                          <option value={UserRole.LEADER}>👑 Leader</option>
                          <option value={UserRole.SWEEPER}>🛡️ Sweeper</option>
                          <option value={UserRole.NAVIGATOR}>🧭 Navigator</option>
                          <option value={UserRole.MEMBER}>👤 Member</option>
                        </select>
                      ) : (
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: 12,
                          fontSize: 12,
                          fontWeight: 700,
                          background: member.role === UserRole.LEADER ? 'rgba(0, 229, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          color: member.role === UserRole.LEADER ? '#00E5FF' : '#CBD5E1',
                        }}>
                          {USER_ROLE_LABELS[member.role] || member.role}
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '14px 16px', color: '#94A3B8' }}>
                      {new Date(member.joinedAt).toLocaleDateString()}
                    </td>

                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {isLeader && memberUserId !== trip.leader && (
                        <button
                          onClick={() => handleRemoveMember(memberUserId)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#EF4444',
                            cursor: 'pointer',
                            padding: 4
                          }}
                          title="Remove from trip"
                        >
                          <UserX size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Danger Zone */}
      {isLeader && (
        <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#EF4444' }}>Danger Zone</h3>
              <p style={{ fontSize: 13, color: '#94A3B8' }}>Permanently remove this expedition and all expense/telemetry records.</p>
            </div>
            <button onClick={handleDeleteTrip} className="btn btn-danger" style={{ padding: '8px 16px' }}>
              <Trash2 size={16} /> Delete Trip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
