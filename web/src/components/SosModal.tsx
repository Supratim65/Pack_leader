import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, X, CheckCircle, Radio } from 'lucide-react';
import { triggerSosBeacon, fetchActiveSosAlerts, resolveSosBeacon } from '../services/safety.api';
import { ISOSAlert } from '@packleader/shared';

interface SosModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTripId: string | null;
  coords: { latitude: number; longitude: number } | null;
}

export function SosModal({ isOpen, onClose, activeTripId, coords }: SosModalProps) {
  const [countdown, setCountdown] = useState<number | null>(null);
  const [activeAlerts, setActiveAlerts] = useState<ISOSAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState<boolean>(false);
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(false);
  const [broadcastSuccess, setBroadcastSuccess] = useState<boolean>(false);
  const [customMsg, setCustomMsg] = useState<string>('Emergency distress beacon activated by group member');

  useEffect(() => {
    if (isOpen && activeTripId) loadActiveAlerts();
  }, [isOpen, activeTripId]);

  useEffect(() => {
    let timer: any;
    if (countdown !== null && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (countdown === 0) {
      setCountdown(null);
      executeBroadcast();
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const loadActiveAlerts = async () => {
    if (!activeTripId) return;
    setLoadingAlerts(true);
    try {
      const data = await fetchActiveSosAlerts(activeTripId);
      setActiveAlerts(data);
    } catch (err) {
      console.warn('Failed to fetch active SOS alerts:', err);
    } finally {
      setLoadingAlerts(false);
    }
  };

  const executeBroadcast = async () => {
    if (!activeTripId) {
      alert('Please select or join an expedition before broadcasting an SOS.');
      return;
    }
    setIsBroadcasting(true);
    try {
      const lat = coords?.latitude || 22.5726;
      const lng = coords?.longitude || 88.3639;
      await triggerSosBeacon(activeTripId, lat, lng, customMsg);
      setBroadcastSuccess(true);
      await loadActiveAlerts();
    } catch (err: any) {
      alert(err.message || 'Failed to broadcast SOS alert');
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleResolve = async (alertId: string) => {
    try {
      await resolveSosBeacon(alertId);
      await loadActiveAlerts();
    } catch (err: any) {
      alert(err.message || 'Failed to resolve SOS');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ border: '1.5px solid var(--danger)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, background: 'var(--danger-tint)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ShieldAlert size={20} color="#F04444" />
            </div>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 800, color: 'var(--danger)' }}>EMERGENCY SOS BEACON</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Distress broadcast & active emergency telemetry</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{
          background: 'var(--danger-tint)', border: '1px solid rgba(240, 68, 68, 0.35)',
          borderRadius: 12, padding: 20, textAlign: 'center', marginBottom: 20,
        }}>
          {countdown !== null ? (
            <div>
              <div className="pulsing-dot-danger" style={{ width: 14, height: 14, marginBottom: 10 }} />
              <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>
                {countdown}s
              </div>
              <p style={{ fontSize: 13.5, margin: '8px 0 14px', fontWeight: 600 }}>
                Broadcasting emergency SOS beacon to all group members...
              </p>
              <button onClick={() => setCountdown(null)} className="btn btn-secondary" style={{ padding: '8px 22px' }}>
                Cancel Broadcast
              </button>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                Triggering the beacon broadcasts your exact coordinates to the Captain, Sweeper, and all participants.
              </p>
              <div style={{ marginBottom: 14 }}>
                <input
                  type="text"
                  className="input"
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  placeholder="Distress note..."
                />
              </div>
              <button
                onClick={() => setCountdown(5)}
                disabled={isBroadcasting}
                className="btn btn-danger"
                style={{ width: '100%', padding: '12px', fontSize: 14 }}
              >
                {isBroadcasting ? 'Broadcasting...' : 'Activate SOS Beacon (5s Countdown)'}
              </button>
            </div>
          )}

          {broadcastSuccess && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              color: 'var(--success)', marginTop: 12, fontSize: 12.5, fontWeight: 700,
            }}>
              <CheckCircle size={15} /> Distress Beacon Active — Group alerted.
            </div>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Radio size={15} color="#FF8A00" />
            <span>Active Distress Beacons ({activeAlerts.length})</span>
          </h3>

          {loadingAlerts ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Loading active alerts...</p>
          ) : activeAlerts.length === 0 ? (
            <div style={{ padding: 14, background: 'var(--bg-secondary)', borderRadius: 8, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 12.5 }}>
              No active distress beacons on this trip.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    background: 'var(--bg-secondary)', border: '1px solid rgba(240, 68, 68, 0.35)',
                    borderRadius: 8, padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--danger)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle size={14} /> {alert.message}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 3, fontFamily: 'var(--font-mono)' }}>
                      {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleResolve(alert.id)}
                    className="btn btn-secondary"
                    style={{ padding: '6px 11px', fontSize: 12, color: 'var(--success)' }}
                  >
                    Resolve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
