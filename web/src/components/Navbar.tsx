import React from 'react';
import {
  Compass,
  Map as MapIcon,
  Wallet,
  ShieldAlert,
  LayoutDashboard,
  LogOut,
  Zap,
  Radio,
  User,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type NavTab = 'dashboard' | 'trips' | 'map' | 'expenses' | 'safety' | 'profile';

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
  onOpenGuideModal: () => void;
  socketConnected: boolean;
}

export function Navbar({
  activeTab,
  setActiveTab,
  onOpenSos,
  onOpenQuickAlert,
  onOpenGuideModal,
  socketConnected,
}: NavbarProps) {
  const { user, logout } = useAuth();

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'trips', label: 'Trips', icon: <Compass size={18} /> },
    { id: 'map', label: 'Live Map & Radar', icon: <MapIcon size={18} /> },
    { id: 'expenses', label: 'Pack Ledger', icon: <Wallet size={18} /> },
    { id: 'safety', label: 'Safety Hub', icon: <ShieldAlert size={18} /> },
  ];

  return (
    <header style={{
      background: '#111827',
      borderBottom: '1px solid #1e293b',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
    }}>
      <div style={{
        maxWidth: 1400,
        margin: '0 auto',
        padding: '0 24px',
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}>
        {/* Brand */}
        <div
          onClick={() => setActiveTab('dashboard')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <span style={{ fontSize: 26 }}>🐾</span>
          <div>
            <div style={{
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '1px',
              background: 'linear-gradient(90deg, #00E5FF, #38BDF8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              PACK LEADER
            </div>
            <div style={{ fontSize: 10, color: '#64748B', fontWeight: 600, letterSpacing: '0.5px' }}>
              EXPEDITION COCKPIT
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: isActive ? 'rgba(0, 229, 255, 0.12)' : 'transparent',
                  color: isActive ? '#00E5FF' : '#94A3B8',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 14,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  borderBottom: isActive ? '2px solid #00E5FF' : '2px solid transparent',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions & Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Guide Presentation Brief Button */}
          <button
            onClick={onOpenGuideModal}
            className="btn btn-secondary"
            title="Open Academic Guide Presentation Brief"
            style={{
              padding: '7px 12px',
              fontSize: 12,
              borderColor: 'rgba(0, 229, 255, 0.4)',
              background: 'rgba(0, 229, 255, 0.08)',
              color: '#00E5FF'
            }}
          >
            <GraduationCap size={15} />
            <span>Guide Review</span>
          </button>

          {/* Quick Alert Button */}
          <button
            onClick={onOpenQuickAlert}
            className="btn btn-secondary"
            title="Broadcast 1-tap Convoy Alert"
            style={{ padding: '8px 12px', fontSize: 13 }}
          >
            <Zap size={16} color="#F59E0B" />
            <span>Alert</span>
          </button>

          {/* SOS Beacon Trigger Button */}
          <button
            onClick={onOpenSos}
            className="btn btn-danger"
            title="Emergency SOS Distress Beacon"
            style={{ padding: '8px 14px', fontSize: 13, fontWeight: 700 }}
          >
            <ShieldAlert size={16} />
            <span>SOS BEACON</span>
          </button>

          {/* Connection status dot */}
          <div
            title={socketConnected ? 'Realtime Telemetry Online' : 'Telemetry Connecting...'}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 4px' }}
          >
            <span className={socketConnected ? 'pulsing-dot' : ''} style={{
              background: socketConnected ? '#10B981' : '#F59E0B',
              width: 8,
              height: 8,
              borderRadius: '50%',
              display: 'inline-block'
            }} />
          </div>

          {/* User profile / Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderLeft: '1px solid #1E293B', paddingLeft: 12 }}>
            <div
              onClick={() => setActiveTab('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                background: '#1E293B',
                padding: '6px 12px',
                borderRadius: 20,
              }}
            >
              <User size={15} color="#00E5FF" />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#F8FAFC' }}>
                {user?.name || 'Rider'}
              </span>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: 6,
                borderRadius: 6,
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
