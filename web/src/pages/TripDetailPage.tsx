import React, { useEffect, useState, useCallback } from 'react';
import {
  ITrip,
  TripStatus,
  UserRole,
  USER_ROLE_LABELS,
  TRAVEL_MODE_LABELS,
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
  UserX,
  Users,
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
    if (!confirm('Permanently delete this expedition? This cannot be undone.')) return;
    try {
      await deleteTrip(trip.id);
      onBack();
    } catch (err: any) {
      alert(err.message || 'Failed to delete trip');
    }
  };

  if (loading) {
    return (
      <div className="pl-page-wrap" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading expedition details...
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="pl-page-wrap" style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--danger)', marginBottom: 16 }}>Trip not found or access denied.</p>
        <button onClick={onBack} className="btn btn-secondary">
          <ArrowLeft size={16} /> Return to Trips
        </button>
      </div>
    );
  }

  return (
    <div className="pl-page-wrap">
      <button
        onClick={onBack}
        style={{
          background: 'none', border: 'none', color: 'var(--orange-primary)',
          display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, cursor: 'pointer', marginBottom: 18,
        }}
      >
        <ArrowLeft size={16} /> Back to Expeditions
      </button>

      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--orange-primary)', textTransform: 'uppercase' }}>
                {TRAVEL_MODE_LABELS[trip.travelMode]}
              </span>
              <span className={`badge ${trip.status === TripStatus.ACTIVE ? 'badge-active' : trip.status === TripStatus.PLANNED ? 'badge-planned' : 'badge-completed'}`}>
                {trip.status}
              </span>
            </div>
            <h1 style={{ fontSize: 25, fontWeight: 800 }}>{trip.name}</h1>
            <div style={{ display: 'flex', gap: 18, marginTop: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              <span>Origin: <strong style={{ color: 'var(--text-primary)' }}>{trip.origin?.name}</strong></span>
              <span>Destination: <strong style={{ color: 'var(--text-primary)' }}>{trip.destination?.name}</strong></span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {trip.status === TripStatus.PLANNED && isLeader && (
              <button disabled={updating} onClick={() => handleStatusChange(TripStatus.ACTIVE)} className="btn btn-primary">
                <Play size={15} /> Launch Trip
              </button>
            )}
            {trip.status === TripStatus.ACTIVE && isLeader && (
              <button
                disabled={updating}
                onClick={() => handleStatusChange(TripStatus.COMPLETED)}
                className="btn btn-secondary"
                style={{ color: 'var(--success)', borderColor: 'rgba(37,196,122,0.45)' }}
              >
                <CheckCircle2 size={15} /> Complete Trip
              </button>
            )}
            <button onClick={() => setActiveTab('map')} className="btn btn-blue">
              <MapIcon size={15} /> Live Map
            </button>
            <button onClick={() => setActiveTab('expenses')} className="btn btn-secondary">
              <Wallet size={15} /> Cost Split
            </button>
          </div>
        </div>

        <div style={{
          marginTop: 20, padding: 14, background: 'var(--bg-secondary)', borderRadius: 10,
          border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12,
        }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>INVITE CODE</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)', letterSpacing: '4px' }}>
              {trip.inviteCode}
            </div>
          </div>
          <button onClick={handleCopyCode} className="btn btn-secondary" style={{ padding: '8px 15px', fontSize: 12.5 }}>
            {copied ? <Check size={15} color="#25C47A" /> : <Copy size={15} />}
            <span>{copied ? 'Copied!' : 'Copy Invite Code'}</span>
          </button>
        </div>
      </div>

      {/* Roster */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <Users size={18} color="#FF8A00" />
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Group Roster ({trip.members?.length || 0} Members)</h2>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: 11.5, fontWeight: 700 }}>
                <th style={{ padding: '11px 14px' }}>MEMBER</th>
                <th style={{ padding: '11px 14px' }}>ROLE</th>
                <th style={{ padding: '11px 14px' }}>JOINED</th>
                <th style={{ padding: '11px 14px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {trip.members?.map((member) => {
                const memberUserId = member.userId;
                const memberName = member.name || 'Rider';
                return (
                  <tr key={memberUserId} style={{ borderBottom: '1px solid rgba(40, 54, 71, 0.55)' }}>
                    <td style={{ padding: '13px 14px' }}>
                      <div style={{ fontWeight: 700 }}>
                        {memberName} {memberUserId === trip.leader && '👑'}
                      </div>
                      <div style={{ fontSize: 11, color: member.isActive ? 'var(--success)' : 'var(--text-muted)' }}>
                        {member.isActive ? '● Active' : 'Offline'}
                      </div>
                    </td>
                    <td style={{ padding: '13px 14px' }}>
                      {isLeader && memberUserId !== trip.leader ? (
                        <select
                          className="input"
                          style={{ padding: '5px 8px', fontSize: 12, width: 'auto' }}
                          value={member.role}
                          onChange={(e) => handleRoleChange(memberUserId, e.target.value as UserRole)}
                        >
                          <option value={UserRole.LEADER}>Leader</option>
                          <option value={UserRole.SWEEPER}>Sweeper</option>
                          <option value={UserRole.NAVIGATOR}>Navigator</option>
                          <option value={UserRole.MEMBER}>Member</option>
                        </select>
                      ) : (
                        <span className={`badge ${member.role === UserRole.LEADER ? 'badge-planned' : 'badge-completed'}`}>
                          {USER_ROLE_LABELS[member.role] || member.role}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '13px 14px', color: 'var(--text-secondary)' }}>
                      {new Date(member.joinedAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                      {isLeader && memberUserId !== trip.leader && (
                        <button
                          onClick={() => handleRemoveMember(memberUserId)}
                          style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 4 }}
                          title="Remove member"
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

      {isLeader && (
        <div className="card" style={{ borderColor: 'rgba(240, 68, 68, 0.35)', background: 'var(--danger-tint)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--danger)' }}>Delete Expedition</h3>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Permanently remove this trip and all associated expense & telemetry logs.
              </p>
            </div>
            <button onClick={handleDeleteTrip} className="btn btn-danger" style={{ padding: '8px 15px' }}>
              <Trash2 size={15} /> Delete Trip
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
