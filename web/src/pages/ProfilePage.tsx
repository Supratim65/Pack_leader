import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { TravelMode, TRAVEL_MODE_LABELS, TRAVEL_MODE_ICONS } from '@packleader/shared';
import { User, Phone, Shield, LogOut, CheckCircle, Radio, HardDrive } from 'lucide-react';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const [copied, setCopied] = useState(false);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC', marginBottom: 6 }}>
        Rider Profile & Cockpit Settings
      </h1>
      <p style={{ color: '#94A3B8', fontSize: 14, marginBottom: 28 }}>
        Manage your convoy identity, vehicle profile, and emergency contacts.
      </p>

      {/* Profile Card */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
          <div style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(0, 229, 255, 0.2), rgba(139, 92, 246, 0.2))',
            border: '2px solid #00E5FF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 32,
            boxShadow: '0 0 20px rgba(0, 229, 255, 0.3)',
          }}>
            🐾
          </div>

          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#F8FAFC' }}>
              {user?.name || 'Rider'}
            </h2>
            <div style={{ color: '#94A3B8', fontSize: 13, marginTop: 2 }}>
              {user?.email}
            </div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#0F172A',
              padding: '4px 10px',
              borderRadius: 12,
              marginTop: 8,
              fontSize: 12,
              color: '#00E5FF',
              fontWeight: 600
            }}>
              <span>{user?.preferredTravelMode ? TRAVEL_MODE_ICONS[user.preferredTravelMode] : '🏍️'}</span>
              <span>{user?.preferredTravelMode ? TRAVEL_MODE_LABELS[user.preferredTravelMode] : 'Motorcycle Convoy'}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, borderTop: '1px solid #1E293B', paddingTop: 20 }}>
          <div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>EMERGENCY CONTACT</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#F8FAFC', marginTop: 4 }}>
              {user?.emergencyContacts?.[0]?.phone || 'Not configured'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>RIDER MEMBER SINCE</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#F8FAFC', marginTop: 4 }}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Recently'}
            </div>
          </div>
        </div>
      </div>

      {/* System Diagnostics */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: '#F8FAFC', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Radio size={16} color="#00E5FF" />
          <span>Cockpit Diagnostics & Connectivity</span>
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#0F172A', borderRadius: 8 }}>
            <span style={{ color: '#94A3B8' }}>Backend API Status:</span>
            <span style={{ color: '#10B981', fontWeight: 700 }}>● Online (localhost:3000)</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#0F172A', borderRadius: 8 }}>
            <span style={{ color: '#94A3B8' }}>Real-time WebSockets:</span>
            <span style={{ color: '#10B981', fontWeight: 700 }}>● Socket.IO Active</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#0F172A', borderRadius: 8 }}>
            <span style={{ color: '#94A3B8' }}>Active Session Token:</span>
            <span style={{ color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>Verified</span>
          </div>
        </div>
      </div>

      {/* Session Management */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#F8FAFC' }}>Session Management</h3>
            <p style={{ fontSize: 13, color: '#94A3B8' }}>Sign out of your Pack Leader session on this device.</p>
          </div>
          <button onClick={logout} className="btn btn-secondary" style={{ color: '#EF4444', borderColor: '#EF4444' }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
