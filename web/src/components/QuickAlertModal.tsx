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
    icon: <Fuel size={24} color="#F59E0B" />,
    color: '#F59E0B',
    desc: 'Need fuel stop soon',
  },
  {
    type: QuickAlertType.OBSTACLE_AHEAD,
    title: 'Obstacle Ahead',
    icon: <AlertTriangle size={24} color="#F97316" />,
    color: '#F97316',
    desc: 'Debris or road hazard',
  },
  {
    type: QuickAlertType.PULL_OVER,
    title: 'Pull Over',
    icon: <OctagonAlert size={24} color="#EF4444" />,
    color: '#EF4444',
    desc: 'Immediate shoulder stop',
  },
  {
    type: QuickAlertType.REGROUP,
    title: 'Regroup Formation',
    icon: <RotateCcw size={24} color="#00E5FF" />,
    color: '#00E5FF',
    desc: 'Slow down & close gap',
  },
  {
    type: QuickAlertType.HAZARD_WEATHER,
    title: 'Weather Hazard',
    icon: <CloudRain size={24} color="#38BDF8" />,
    color: '#38BDF8',
    desc: 'Rain, ice, or low visibility',
  },
  {
    type: QuickAlertType.POLICE_TRAP,
    title: 'Police Ahead',
    icon: <ShieldCheck size={24} color="#A855F7" />,
    color: '#A855F7',
    desc: 'Speed checkpoint noted',
  },
];

export function QuickAlertModal({ isOpen, onClose, activeTripId, coords }: QuickAlertModalProps) {
  const { user } = useAuth();
  const [broadcastedAlert, setBroadcastedAlert] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSend = (type: QuickAlertType, title: string) => {
    if (!activeTripId || !user) {
      alert('You must be inside an active trip to broadcast convoy alerts.');
      return;
    }

    quickAlertService.sendAlert(
      activeTripId,
      type,
      { id: user.id, name: user.name },
      coords || { latitude: 37.7749, longitude: -122.4194 }
    );

    setBroadcastedAlert(title);
    setTimeout(() => {
      setBroadcastedAlert(null);
      onClose();
    }, 1200);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC' }}>CONVOY QUICK ALERTS</h2>
            <p style={{ fontSize: 12, color: '#94A3B8' }}>1-Tap real-time broadcast to all convoy members</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {broadcastedAlert ? (
          <div style={{
            padding: 32,
            textAlign: 'center',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: 12,
          }}>
            <CheckCircle size={48} color="#10B981" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: 18, color: '#10B981', fontWeight: 800 }}>ALERT BROADCASTED!</h3>
            <p style={{ color: '#F8FAFC', marginTop: 4 }}>"{broadcastedAlert}" sent to the pack.</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
          }}>
            {ALERTS_CONFIG.map((alert) => (
              <button
                key={alert.type}
                onClick={() => handleSend(alert.type, alert.title)}
                style={{
                  background: '#0F172A',
                  border: `1px solid ${alert.color}40`,
                  borderRadius: 10,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = alert.color;
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 4px 15px ${alert.color}30`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = `${alert.color}40`;
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  {alert.icon}
                  <span style={{ fontSize: 10, fontWeight: 700, color: alert.color, letterSpacing: '0.5px' }}>
                    1-TAP
                  </span>
                </div>
                <div style={{ fontWeight: 700, color: '#F8FAFC', fontSize: 14 }}>{alert.title}</div>
                <div style={{ fontSize: 11, color: '#94A3B8' }}>{alert.desc}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
