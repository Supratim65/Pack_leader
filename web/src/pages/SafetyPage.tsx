import React, { useState, useEffect } from 'react';
import { ISOSAlert, QuickAlertType, ITrip } from '@packleader/shared';
import { fetchActiveSosAlerts, resolveSosBeacon } from '../services/safety.api';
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
} from 'lucide-react';

interface SafetyPageProps {
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
}

export function SafetyPage({ onOpenSos }: SafetyPageProps) {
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
    if (activeTrip) loadAlerts();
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

  const handleSendQuick = (type: QuickAlertType, label: string) => {
    if (!activeTrip || !user) {
      alert('Please select an expedition to send quick alerts.');
      return;
    }
    quickAlertService.sendAlert(
      activeTrip.id,
      type,
      { id: user.id, name: user.name },
      { latitude: 22.5726, longitude: 88.3639 }
    );
    setRecentBroadcasts((prev) => [
      {
        id: String(Date.now()),
        msg: `${user.name}: ${label}`,
        time: new Date().toLocaleTimeString(),
        type,
      },
      ...prev.slice(0, 10),
    ]);
  };

  return (
    <div className="pl-page-wrap">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Safety, SOS & Convoy Alerts</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 3 }}>
            Emergency distress beacon, emergency contact registry, and 1-tap tactical convoy advisories.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="input"
            style={{ width: 240, background: 'var(--bg-card)' }}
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

          <button onClick={onOpenSos} className="btn btn-danger" style={{ padding: '10px 18px' }}>
            <ShieldAlert size={16} /> Activate SOS Beacon
          </button>
        </div>
      </div>

      {/* Status + Emergency Contact Row */}
      <div className="pl-two-col" style={{ marginBottom: 22 }}>
        {/* Safety Status Banner */}
        {activeAlerts.length > 0 ? (
          <div className="card" style={{ borderColor: 'rgba(240, 68, 68, 0.55)', background: 'var(--danger-tint)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <span className="pulsing-dot-danger" />
              <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--danger)' }}>
                Active Distress Beacon ({activeAlerts.length})
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    background: 'var(--bg-card)', border: '1px solid var(--border-color)',
                    borderRadius: 10, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{alert.message}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                      {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)} • {new Date(alert.createdAt || '').toLocaleTimeString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleResolveAlert(alert.id)}
                    className="btn btn-secondary"
                    style={{ color: 'var(--success)', borderColor: 'rgba(37,196,122,0.4)', padding: '6px 12px', fontSize: 12 }}
                  >
                    Resolve
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card" style={{ borderColor: 'rgba(37, 196, 122, 0.35)', display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, background: 'var(--success-tint)',
              color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <CheckCircle size={22} />
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--success)' }}>Expedition Status: All Clear</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                No active emergency SOS beacons on this trip. Safety telemetry is standing by.
              </div>
            </div>
          </div>
        )}

        {/* Emergency Contacts Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h2 style={{ fontSize: 15.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Phone size={15} color="#3D83B9" />
              <span>Emergency Contact Details</span>
            </h2>
            <span className="badge badge-active" style={{ fontSize: 10 }}>SOS Linked</span>
          </div>

          {user?.emergencyContacts && user.emergencyContacts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {user.emergencyContacts.map((ec, idx) => (
                <div key={idx} style={{
                  padding: '10px 12px', borderRadius: 10, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{ec.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{ec.relationship}</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5, color: 'var(--orange-secondary)', fontWeight: 600 }}>
                    {ec.phone}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              No emergency contacts added yet. Update your account profile to register an emergency contact.
            </p>
          )}
        </div>
      </div>

      {/* Quick Alerts Board */}
      <div className="card" style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>1-Tap Convoy Quick Alerts</h2>
        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 16 }}>
          Broadcast instant tactical alerts across all active group participants.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <button
            onClick={() => handleSendQuick(QuickAlertType.LOW_FUEL, 'Low Fuel — Refuel Stop Needed')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <Fuel size={24} color="#FF8A00" />
            <span>Low Fuel</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.OBSTACLE_AHEAD, 'Obstacle / Road Hazard Ahead')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <AlertTriangle size={24} color="#FF9D24" />
            <span>Obstacle Ahead</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.PULL_OVER, 'Pull Over — Immediate Shoulder Stop')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <OctagonAlert size={24} color="#F04444" />
            <span>Pull Over</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.REGROUP, 'Regroup — Close Convoy Formation')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <RotateCcw size={24} color="#3D83B9" />
            <span>Regroup</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.HAZARD_WEATHER, 'Weather / Visibility Hazard Ahead')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <CloudRain size={24} color="#6DB3E8" />
            <span>Weather Alert</span>
          </button>

          <button
            onClick={() => handleSendQuick(QuickAlertType.POLICE_TRAP, 'Checkpoint / Police Ahead')}
            className="btn btn-secondary"
            style={{ padding: '16px 12px', flexDirection: 'column', gap: 8 }}
          >
            <ShieldCheck size={24} color="#A0AAB8" />
            <span>Police Alert</span>
          </button>
        </div>
      </div>

      {/* Live Radio Feed */}
      <div className="card">
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Radio size={16} color="#FF8A00" />
          <span>Convoy Radio & Alert History</span>
        </h2>

        {recentBroadcasts.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
            Channel clear. Live alerts and SOS events will appear here.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recentBroadcasts.map((b) => (
              <div
                key={b.id}
                style={{
                  background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                  borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 13 }}>{b.msg}</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{b.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
