import React, { useState, useEffect } from 'react';
import { ISOSAlert, QuickAlertType, ITrip } from '@packleader/shared';
import { fetchActiveSosAlerts, triggerSosBeacon, resolveSosBeacon } from '../services/safety.api';
import { quickAlertService } from '../services/quick-alert.service';
import { fetchMyTrips } from '../services/trip.api';
import { useAuth } from '../contexts/AuthContext';
import {
  ShieldAlert,
  AlertTriangle,
  Radio,
  Fuel,
  OctagonAlert,
  RotateCcw,
  CloudRain,
  ShieldCheck,
  CheckCircle,
  Phone,
  Flame,
} from 'lucide-react';

interface SafetyPageProps {
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
}

export function SafetyPage({ onOpenSos, onOpenQuickAlert }: SafetyPageProps) {
  const { user } = useAuth();
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<ISOSAlert[]>([]);
  const [recentBroadcasts, setRecentBroadcasts] = useState<{ id: string; msg: string; time: string; type: string }[]>([]);

  useEffect(() => {
    fetchMyTrips().then((list) => {
      setTrips(list);
      if (list.length > 0) {
        setActiveTrip(list[0]);
      }
    });
  }, []);

  useEffect(() => {
    if (activeTrip) {
      loadAlerts();
    }
  }, [activeTrip]);

  const loadAlerts = async () => {
    if (!activeTrip) return;
    try {
      const data = await fetchActiveSosAlerts(activeTrip.id);
      setActiveAlerts(data);
    } catch (err) {
      console.warn('Failed to fetch active alerts:', err);
    }
  };

  useEffect(() => {
    const unsub = quickAlertService.onAlert((alert) => {
      setRecentBroadcasts((prev) => [
        {
          id: String(Date.now()),
          msg: alert.message || 'Convoy Alert',
          time: new Date().toLocaleTimeString(),
          type: alert.type,
        },
        ...prev.slice(0, 10),
      ]);
    });
    return unsub;
  }, []);

  const handleResolveAlert = async (id: string) => {
    try {
      await resolveSosBeacon(id);
      await loadAlerts();
    } catch (err: any) {
      alert(err.message || 'Failed to resolve alert');
    }
  };

  const handleSendQuick = (type: QuickAlertType) => {
    if (!activeTrip || !user) {
      alert('Please select an active expedition to send quick alerts.');
      return;
    }
    quickAlertService.sendAlert(
      activeTrip.id,
      type,
      { id: user.id, name: user.name },
      { latitude: 37.7749, longitude: -122.4194 }
    );
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 20, marginBottom: 8 }}>
            <ShieldAlert size={14} color="#EF4444" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#EF4444' }}>EMERGENCY RESPONSE PROTOCOL</span>
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>
            Safety & Convoy Distress Hub
          </h1>
          <p style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>
            Emergency SOS broadcasting, 1-tap quick alerts wheel, and real-time distress telemetry.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <select
            className="input"
            style={{ width: 220, background: '#111827' }}
            value={activeTrip?.id || ''}
            onChange={(e) => {
              const t = trips.find((item) => item.id === e.target.value);
              if (t) setActiveTrip(t);
            }}
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>

          <button onClick={onOpenSos} className="btn btn-danger" style={{ padding: '10px 20px', fontWeight: 800 }}>
            <ShieldAlert size={18} /> ACTIVATE SOS BEACON
          </button>
        </div>
      </div>

      {/* Active Distress Banner */}
      {activeAlerts.length > 0 ? (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '2px solid #EF4444',
          borderRadius: 14,
          padding: 24,
          marginBottom: 32,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="pulsing-dot-danger" style={{ width: 14, height: 14 }} />
            <h2 style={{ fontSize: 18, fontWeight: 900, color: '#EF4444' }}>
              CRITICAL DISTRESS BEACON ACTIVE ({activeAlerts.length})
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {activeAlerts.map((alert) => (
              <div
                key={alert.id}
                style={{
                  background: '#1E293B',
                  border: '1px solid #334155',
                  borderRadius: 10,
                  padding: 16,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, color: '#F8FAFC', fontSize: 15 }}>
                    {alert.message}
                  </div>
                  <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                    Coordinates: {alert.latitude.toFixed(5)}, {alert.longitude.toFixed(5)} • Triggered: {new Date(alert.createdAt || '').toLocaleTimeString()}
                  </div>
                </div>

                <button
                  onClick={() => handleResolveAlert(alert.id)}
                  className="btn btn-secondary"
                  style={{ color: '#10B981', borderColor: '#10B981', padding: '8px 16px' }}
                >
                  <CheckCircle size={15} /> Mark Resolved
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{
          background: 'rgba(16, 185, 129, 0.06)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          borderRadius: 12,
          padding: 20,
          marginBottom: 32,
          display: 'flex',
          alignItems: 'center',
          gap: 12
        }}>
          <CheckCircle size={22} color="#10B981" />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#10B981' }}>Convoy All Clear</div>
            <div style={{ fontSize: 13, color: '#94A3B8' }}>No distress beacons active in this trip. Real-time telemetry is running.</div>
          </div>
        </div>
      )}

      {/* Convoy Quick Alerts Board */}
      <div className="card" style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginBottom: 4 }}>
          1-Tap Convoy Quick Alerts
        </h2>
        <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 20 }}>
          Broadcast high-priority tactical updates directly to the helmets/devices of your entire pack.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
          <button
            onClick={() => handleSendQuick(QuickAlertType.LOW_FUEL)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <Fuel size={28} color="#F59E0B" />
            <span style={{ fontWeight: 700 }}>⛽ Low Fuel</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.OBSTACLE_AHEAD)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <AlertTriangle size={28} color="#F97316" />
            <span style={{ fontWeight: 700 }}>⚠️ Obstacle</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.PULL_OVER)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <OctagonAlert size={28} color="#EF4444" />
            <span style={{ fontWeight: 700 }}>🛑 Pull Over</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.REGROUP)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <RotateCcw size={28} color="#00E5FF" />
            <span style={{ fontWeight: 700 }}>🔄 Regroup</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.HAZARD_WEATHER)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <CloudRain size={28} color="#38BDF8" />
            <span style={{ fontWeight: 700 }}>🌧️ Weather</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.POLICE_TRAP)}
            className="btn btn-secondary"
            style={{ padding: '16px', flexDirection: 'column', gap: 8, alignItems: 'center' }}
          >
            <ShieldCheck size={28} color="#A855F7" />
            <span style={{ fontWeight: 700 }}>🚔 Police Ahead</span>
          </button>
        </div>
      </div>

      {/* Real-time Convoy Feed */}
      <div className="card">
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Radio size={18} color="#00E5FF" />
          <span>Real-Time Convoy Radio Feed</span>
        </h2>

        {recentBroadcasts.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
            Radio channel quiet. Transmissions from your pack will stream here live.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentBroadcasts.map((b) => (
              <div
                key={b.id}
                style={{
                  background: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div style={{ fontWeight: 600, color: '#F8FAFC', fontSize: 13 }}>
                  {b.msg}
                </div>
                <div style={{ fontSize: 11, color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                  {b.time}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
