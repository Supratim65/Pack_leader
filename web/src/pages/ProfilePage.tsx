import React, { useState } from 'react';
import { useAuth, TravelPersona } from '../contexts/AuthContext';
import { TRAVEL_MODE_LABELS } from '@packleader/shared';
import { BrandLogo } from '../components/BrandLogo';
import { getActiveGeoapifyKey, saveGeoapifyKey } from '../services/geoapify.service';
import { LogOut, Radio, Key, Phone, Compass } from 'lucide-react';

export function ProfilePage() {
  const { user, logout, travelPersona, setTravelPersona, googleMapsApiKey, setGoogleMapsApiKey } = useAuth();
  const [apiKeyDraft, setApiKeyDraft] = useState(() => getActiveGeoapifyKey() || googleMapsApiKey);
  const [saved, setSaved] = useState(false);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeoapifyKey(apiKeyDraft.trim());
    setGoogleMapsApiKey(apiKeyDraft.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="pl-page-wrap" style={{ maxWidth: 900 }}>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>Profile & System Settings</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 3 }}>
          Manage your traveler identity, travel mode preferences, emergency contacts, and map API configuration.
        </p>
      </div>

      {/* Traveler Identity Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 20, flexWrap: 'wrap' }}>
          <BrandLogo variant="icon" size={62} />
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>{user?.name || 'Explorer'}</h2>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>{user?.email}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-planned">
                {user?.preferredTravelMode ? TRAVEL_MODE_LABELS[user.preferredTravelMode] : 'Motorcycle Touring'}
              </span>
              <span className="badge badge-blue">
                {travelPersona === 'solo' ? 'Solo Mode' : travelPersona === 'friends_family' ? 'Friends / Family' : 'Group Convoy'}
              </span>
            </div>
          </div>
        </div>

        <div className="pl-two-col" style={{ borderTop: '1px solid var(--border-color)', paddingTop: 18 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Phone size={12} color="#3D83B9" /> EMERGENCY CONTACT
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
              {user?.emergencyContacts?.[0]
                ? `${user.emergencyContacts[0].name} (${user.emergencyContacts[0].phone})`
                : 'Not configured'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Compass size={12} color="#FF8A00" /> MEMBER SINCE
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Recently'}
            </div>
          </div>
        </div>
      </div>

      {/* Travel Mode & Map Settings */}
      <div className="pl-two-col" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 8 }}>Default Travel Mode</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
            Adapts your dashboard layout, SmartPath suggestions, and safety check-in preferences.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {([
              { id: 'solo', label: 'Solo Traveler', desc: 'Safety check-ins & offline routes' },
              { id: 'friends_family', label: 'Friends / Family', desc: 'Rest halts & shared cost split' },
              { id: 'group', label: 'Group / Convoy', desc: 'Captain, Sweeper & pack radar' },
            ] as { id: TravelPersona; label: string; desc: string }[]).map((m) => (
              <button
                key={m.id}
                onClick={() => setTravelPersona(m.id)}
                style={{
                  padding: '10px 12px', borderRadius: 10, textAlign: 'left', cursor: 'pointer',
                  border: `1px solid ${travelPersona === m.id ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                  background: travelPersona === m.id ? 'var(--orange-tint)' : 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: travelPersona === m.id ? 'var(--orange-primary)' : 'var(--text-primary)' }}>
                  {m.label}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Key size={15} color="#FF8A00" /> Map API & Diagnostics
          </h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
            Geoapify Maps, Geocoding & Routing API key configuration.
          </p>

          <form onSubmit={handleSaveKey} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              type="password"
              className="input"
              placeholder="Geoapify API Key"
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" style={{ whiteSpace: 'nowrap' }}>
              {saved ? 'Saved ✓' : 'Save'}
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Backend API</span>
              <span style={{ color: 'var(--success)', fontWeight: 700 }}>● Online</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Socket.IO Telemetry</span>
              <span style={{ color: 'var(--success)', fontWeight: 700 }}>● Connected</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: 8 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Geoapify Engine</span>
              <span style={{ color: getActiveGeoapifyKey() ? 'var(--success)' : 'var(--orange-secondary)', fontWeight: 700 }}>
                {getActiveGeoapifyKey() ? '● Active' : 'Fallback'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Session Sign Out */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Session Management</h3>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Sign out of your Pack Leader session on this device.</p>
          </div>
          <button onClick={logout} className="btn btn-secondary" style={{ color: 'var(--danger)', borderColor: 'rgba(240,68,68,0.45)' }}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
