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
  const [customMsg, setCustomMsg] = useState<string>('Emergency distress beacon broadcasted by pack member');

  useEffect(() => {
    if (isOpen && activeTripId) {
      loadActiveAlerts();
    }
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

  const startCountdown = () => {
    setCountdown(5);
  };

  const cancelCountdown = () => {
    setCountdown(null);
  };

  const executeBroadcast = async () => {
    if (!activeTripId) {
      alert('Please select or join an active trip before broadcasting an SOS.');
      return;
    }
    setIsBroadcasting(true);
    try {
      const lat = coords?.latitude || 37.7749;
      const lng = coords?.longitude || -122.4194;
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
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ border: '2px solid #EF4444' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ShieldAlert size={22} color="#EF4444" />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: '#EF4444' }}>EMERGENCY SOS BEACON</h2>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>Distress broadcast & active emergency telemetry</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* SOS Countdown or Action Trigger */}
        <div style={{
          background: 'rgba(239, 68, 68, 0.08)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: 12,
          padding: 24,
          textAlign: 'center',
          marginBottom: 20
        }}>
          {countdown !== null ? (
            <div>
              <div className="pulsing-dot-danger" style={{ width: 16, height: 16, marginBottom: 12 }} />
              <div style={{ fontSize: 44, fontWeight: 900, color: '#EF4444', fontFamily: 'var(--font-mono)' }}>
                {countdown}s
              </div>
              <p style={{ fontSize: 14, color: '#F8FAFC', margin: '8px 0 16px', fontWeight: 600 }}>
                Broadcasting emergency SOS beacon to all convoy members...
              </p>
              <button onClick={cancelCountdown} className="btn btn-secondary" style={{ padding: '8px 24px', fontWeight: 700 }}>
                CANCEL BROADCAST
              </button>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 14, color: '#CBD5E1', marginBottom: 16 }}>
                Triggering the beacon immediately broadcasts your exact coordinates to the leader, sweeper, and all convoy riders.
              </p>
              <div style={{ marginBottom: 16 }}>
                <input
                  type="text"
                  className="input"
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  placeholder="Distress note (e.g. crash, engine fire, injury)..."
                />
              </div>
              <button
                onClick={startCountdown}
                disabled={isBroadcasting}
                className="btn btn-danger"
                style={{ width: '100%', padding: '14px', fontSize: 16, fontWeight: 800, letterSpacing: '0.5px' }}
              >
                {isBroadcasting ? 'BROADCASTING DISTRESS...' : '🚨 ACTIVATE SOS BEACON (5s TIMER)'}
              </button>
            </div>
          )}

          {broadcastSuccess && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: '#10B981',
              marginTop: 12,
              fontSize: 13,
              fontWeight: 600
            }}>
              <CheckCircle size={16} /> Distress Beacon Active! Convoy alerted.
            </div>
          )}
        </div>

        {/* Active Emergency Distress Alerts in Trip */}
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: '#F8FAFC', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={16} color="#00E5FF" />
            <span>Active Distress Beacons in Current Trip ({activeAlerts.length})</span>
          </h3>

          {loadingAlerts ? (
            <p style={{ color: '#94A3B8', fontSize: 13 }}>Loading active alerts...</p>
          ) : activeAlerts.length === 0 ? (
            <div style={{
              padding: 16,
              background: '#0F172A',
              borderRadius: 8,
              textAlign: 'center',
              color: '#64748B',
              fontSize: 13
            }}>
              No active distress alerts in this expedition. Convoy is all clear.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activeAlerts.map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    background: '#1E293B',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    borderRadius: 8,
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#EF4444', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle size={14} /> {alert.message}
                    </div>
                    <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                      Location: {alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleResolve(alert.id)}
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: 12, color: '#10B981' }}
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
