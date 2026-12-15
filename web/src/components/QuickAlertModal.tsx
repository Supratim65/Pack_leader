import React, { useState } from 'react';
import { QuickAlertType } from '@packleader/shared';
import { quickAlertService } from '../services/quick-alert.service';
import { useAuth } from '../contexts/AuthContext';
import {
  X,
  Fuel,
  AlertTriangle,
  OctagonAlert,
  RotateCcw,
  CloudRain,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';

interface QuickAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTripId: string | null;
  coords: { latitude: number; longitude: number } | null;
}

const ALERTS_CONFIG = [
  {
    type: QuickAlertType.LOW_FUEL,
    title: 'Low Fuel',
    icon: <Fuel size={20} color="#FF8A00" />,
    color: '#FF8A00',
    desc: 'Need fuel stop soon',
  },
  {
    type: QuickAlertType.OBSTACLE_AHEAD,
    title: 'Obstacle Ahead',
    icon: <AlertTriangle size={20} color="#FF9D24" />,
    color: '#FF9D24',
    desc: 'Debris or road hazard',
  },
  {
    type: QuickAlertType.PULL_OVER,
    title: 'Pull Over',
    icon: <OctagonAlert size={20} color="#F04444" />,
    color: '#F04444',
    desc: 'Immediate shoulder stop',
  },
  {
    type: QuickAlertType.REGROUP,
    title: 'Regroup Formation',
    icon: <RotateCcw size={20} color="#3D83B9" />,
    color: '#3D83B9',
    desc: 'Slow down & close gap',
  },
  {
    type: QuickAlertType.HAZARD_WEATHER,
    title: 'Weather Hazard',
    icon: <CloudRain size={20} color="#6DB3E8" />,
    color: '#6DB3E8',
    desc: 'Rain, fog or low visibility',
  },
  {
    type: QuickAlertType.POLICE_TRAP,
    title: 'Police Ahead',
    icon: <ShieldCheck size={20} color="#A0AAB8" />,
    color: '#A0AAB8',
    desc: 'Speed checkpoint noted',
  },
];

export function QuickAlertModal({ isOpen, onClose, activeTripId, coords }: QuickAlertModalProps) {
  const { user } = useAuth();
  const [broadcastedAlert, setBroadcastedAlert] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSend = (type: QuickAlertType, title: string) => {
    if (!activeTripId || !user) {
      alert('Please select or join an expedition to broadcast convoy alerts.');
      return;
    }

    quickAlertService.sendAlert(
      activeTripId,
      type,
      { id: user.id, name: user.name },
      coords || { latitude: 22.5726, longitude: 88.3639 }
    );

    setBroadcastedAlert(title);
    setTimeout(() => {
      setBroadcastedAlert(null);
      onClose();
    }, 1100);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Convoy Quick Alerts</h2>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>1-Tap real-time advisory to all group members</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {broadcastedAlert ? (
          <div style={{
            padding: 28, textAlign: 'center', background: 'var(--success-tint)',
            border: '1px solid rgba(37, 196, 122, 0.35)', borderRadius: 12,
          }}>
            <CheckCircle size={42} color="#25C47A" style={{ margin: '0 auto 10px' }} />
            <h3 style={{ fontSize: 17, color: 'var(--success)', fontWeight: 800 }}>Alert Sent</h3>
            <p style={{ color: 'var(--text-primary)', fontSize: 13, marginTop: 4 }}>&quot;{broadcastedAlert}&quot; broadcast to group.</p>
          </div>
        ) : (
          <div className="pl-two-col" style={{ gap: 10 }}>
            {ALERTS_CONFIG.map((alert) => (
              <button
                key={alert.type}
                onClick={() => handleSend(alert.type, alert.title)}
                style={{
                  background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                  borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column',
                  alignItems: 'flex-start', gap: 6, cursor: 'pointer', textAlign: 'left',
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  {alert.icon}
                  <span style={{ fontSize: 10, fontWeight: 700, color: alert.color }}>1-TAP</span>
                </div>
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: 13.5 }}>{alert.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{alert.desc}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
