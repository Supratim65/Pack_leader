import React from 'react';
import {
  Compass,
  Map as MapIcon,
  Wallet,
  ShieldAlert,
  LayoutDashboard,
  LogOut,
  Zap,
  User,
  GraduationCap,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type NavTab = 'dashboard' | 'plan_ride' | 'trip_room' | 'map' | 'expenses' | 'safety' | 'profile';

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
  const { user, logout, travelPersona } = useAuth();

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { id: 'plan_ride', label: 'Plan New Ride', icon: <PlusCircle size={17} /> },
    { id: 'map', label: 'Live Map', icon: <MapIcon size={17} /> },
    { id: 'expenses', label: 'Cost Breakdown', icon: <Wallet size={17} /> },
    { id: 'safety', label: 'Safety & Alerts', icon: <ShieldAlert size={17} /> },
  ];

  return (
    <header style={{
      background: 'rgba(13, 20, 36, 0.92)',
      backdropFilter: 'blur(14px)',
      borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
      position: 'sticky',
      top: 0,
      zIndex: 600,
      boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
    }}>
      <div style={{
        maxWidth: 1440,
        margin: '0 auto',
        padding: '0 22px',
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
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
              fontSize: 17,
              fontWeight: 900,
              letterSpacing: '0.8px',
              background: 'linear-gradient(90deg, #00E5FF, #38BDF8)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              PACK LEADER
            </div>
            <div style={{ fontSize: 9, color: '#94A3B8', fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase' }}>
              {travelPersona === 'solo' ? 'SOLO NAVIGATOR' : travelPersona === 'friends_family' ? 'FRIENDS & FAMILY' : 'CONVOY COCKPIT'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {navItems.map((item) => {
            const isActive = activeTab === item.id || (item.id === 'plan_ride' && activeTab === 'trip_room');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '8px 13px',
                  borderRadius: 9,
                  border: 'none',
                  background: isActive ? 'rgba(0, 229, 255, 0.13)' : 'transparent',
                  color: isActive ? '#00E5FF' : '#94A3B8',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13,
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
          <button
            onClick={onOpenGuideModal}
            className="btn btn-secondary"
            title="Project Guide Overview"
            style={{
              padding: '7px 12px',
              fontSize: 12,
              borderColor: 'rgba(0, 229, 255, 0.35)',
              background: 'rgba(0, 229, 255, 0.08)',
              color: '#00E5FF',
            }}
          >
            <GraduationCap size={15} />
            <span>Guide Brief</span>
          </button>

          <button
            onClick={onOpenQuickAlert}
            className="btn btn-secondary"
            title="Broadcast 1-tap Convoy Alert"
            style={{ padding: '7px 12px', fontSize: 12 }}
          >
            <Zap size={15} color="#F59E0B" />
            <span>Alert</span>
          </button>

          <button
            onClick={onOpenSos}
            className="btn btn-danger"
            title="Emergency SOS Distress Beacon"
            style={{ padding: '7px 13px', fontSize: 12, fontWeight: 800 }}
          >
            <ShieldAlert size={15} />
            <span>SOS</span>
          </button>

          <div
            title={socketConnected ? 'Realtime Telemetry Online' : 'Telemetry Connecting...'}
            style={{ display: 'flex', alignItems: 'center', padding: '0 2px' }}
          >
            <span className={socketConnected ? 'pulsing-dot' : ''} style={{
              background: socketConnected ? '#10B981' : '#F59E0B',
              width: 8,
              height: 8,
              borderRadius: '50%',
              display: 'inline-block',
            }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderLeft: '1px solid rgba(148,163,184,0.2)', paddingLeft: 10 }}>
            <div
              onClick={() => setActiveTab('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                cursor: 'pointer',
                background: '#1E293B',
                padding: '6px 12px',
                borderRadius: 20,
              }}
            >
              <User size={14} color="#00E5FF" />
              <span style={{ fontSize: 12, fontWeight: 700, color: '#F8FAFC' }}>
                {user?.name?.split(' ')[0] || 'Rider'}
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
                padding: 5,
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
