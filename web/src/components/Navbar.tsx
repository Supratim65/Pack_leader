import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Map as MapIcon,
  Compass,
  Wallet,
  ShieldAlert,
  User,
  GraduationCap,
  Zap,
  LogOut,
  Radio,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth, TravelPersona } from '../contexts/AuthContext';
import { BrandLogo } from './BrandLogo';

export type NavTab =
  | 'dashboard'
  | 'plan_ride'
  | 'trip_room'
  | 'trips'
  | 'map'
  | 'expenses'
  | 'safety'
  | 'profile';

interface ShellNavProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  onOpenSos: () => void;
  onOpenQuickAlert: () => void;
  onOpenGuideModal: () => void;
  socketConnected: boolean;
  children: React.ReactNode;
}

const PAGE_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Command Center', subtitle: 'Overview, active expeditions & route readiness' },
  plan_ride: { title: 'SmartPath Ride Planner', subtitle: 'Build a ride room, compare routes & set halts' },
  trip_room: { title: 'Expedition Room', subtitle: 'Invite crew, launch tracking & coordinate live' },
  trips: { title: 'Trips & Ride Groups', subtitle: 'Manage planned, active & completed journeys' },
  map: { title: 'Live Map & Pack Radar', subtitle: 'Real-time participant pins & formation telemetry' },
  expenses: { title: 'Travel Finance & Cost Split', subtitle: 'Participant spending, categories & settlements' },
  safety: { title: 'Safety & Emergency Hub', subtitle: 'SOS beacon, emergency contacts & convoy alerts' },
  profile: { title: 'Profile & Settings', subtitle: 'Traveler identity, map API & diagnostics' },
};

export function AppShell({
  activeTab,
  setActiveTab,
  onOpenSos,
  onOpenQuickAlert,
  onOpenGuideModal,
  socketConnected,
  children,
}: ShellNavProps) {
  const { user, logout, travelPersona, setTravelPersona, theme, toggleTheme } = useAuth();

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Command Center', icon: <LayoutDashboard size={18} /> },
    { id: 'plan_ride', label: 'Plan New Ride', icon: <PlusCircle size={18} /> },
    { id: 'map', label: 'SmartPath & Map', icon: <MapIcon size={18} /> },
    { id: 'trips', label: 'Trips & Groups', icon: <Compass size={18} /> },
    { id: 'expenses', label: 'Cost Breakdown', icon: <Wallet size={18} /> },
    { id: 'safety', label: 'Safety & Alerts', icon: <ShieldAlert size={18} /> },
  ];

  const mobileNavItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Home', icon: <LayoutDashboard size={19} /> },
    { id: 'plan_ride', label: 'Plan', icon: <PlusCircle size={19} /> },
    { id: 'map', label: 'Map', icon: <MapIcon size={19} /> },
    { id: 'expenses', label: 'Costs', icon: <Wallet size={19} /> },
    { id: 'safety', label: 'Safety', icon: <ShieldAlert size={19} /> },
  ];

  const pageMeta = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;

  return (
    <div className="pl-shell">
      {/* Desktop Left Sidebar */}
      <aside className="pl-sidebar">
        <div style={{ padding: '18px 18px 16px', borderBottom: '1px solid var(--border-color)' }}>
          <div onClick={() => setActiveTab('dashboard')} style={{ cursor: 'pointer' }}>
            <BrandLogo variant="sidebar" size={38} subtitle="Plan. Navigate. Travel." />
          </div>

          {/* Mode Selector Pill */}
          <div style={{
            marginTop: 14,
            background: 'var(--bg-main)',
            border: '1px solid var(--border-color)',
            borderRadius: 10,
            padding: 3,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 2,
          }}>
            {([
              { id: 'solo', label: 'Solo' },
              { id: 'friends_family', label: 'Family' },
              { id: 'group', label: 'Group' },
            ] as { id: TravelPersona; label: string }[]).map((m) => {
              const active = travelPersona === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setTravelPersona(m.id)}
                  style={{
                    padding: '5px 4px',
                    borderRadius: 7,
                    border: 'none',
                    fontSize: 11,
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    background: active ? 'var(--bg-elevated)' : 'transparent',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Links */}
        <nav style={{ flex: 1, padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', padding: '4px 10px 6px' }}>
            NAVIGATION
          </div>

          {navItems.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'trips' && activeTab === 'trip_room');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: 'none',
                  borderLeft: isActive ? '3px solid var(--primary)' : '3px solid transparent',
                  background: isActive ? 'var(--bg-secondary)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: 13.5,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ color: isActive ? 'var(--primary)' : 'var(--text-secondary)', display: 'flex' }}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button
            onClick={onOpenGuideModal}
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'flex-start', padding: '9px 12px', fontSize: 12.5 }}
          >
            <GraduationCap size={16} color="var(--primary)" />
            <span>Platform Architecture</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid var(--border-color)',
              background: activeTab === 'profile' ? 'var(--bg-elevated)' : 'var(--bg-main)',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={15} color="var(--primary)" />
              <span>{user?.name?.split(' ')[0] || 'Profile'}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: socketConnected ? 'var(--success)' : 'var(--text-secondary)' }}>
              <span className={socketConnected ? 'pulsing-dot' : ''} style={{ width: 7, height: 7, borderRadius: '50%', background: socketConnected ? 'var(--success)' : 'var(--border-color)' }} />
              {socketConnected ? 'Live' : 'Sync'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="pl-main-column">
        {/* Top Utility Header */}
        <header className="pl-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Mobile Compact Brand */}
            <div className="pl-mobile-only" onClick={() => setActiveTab('dashboard')} style={{ display: 'none', cursor: 'pointer' }}>
              <BrandLogo variant="icon" size={34} />
            </div>

            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {pageMeta.title}
              </div>
              <div className="pl-hide-mobile" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {pageMeta.subtitle}
              </div>
            </div>
          </div>

          {/* Right Header Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="pl-hide-mobile" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '5px 10px', borderRadius: 999,
              background: 'var(--bg-card)', border: '1px solid var(--border-color)',
              fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)'
            }}>
              <Radio size={13} color={socketConnected ? '#25C47A' : '#FF8A00'} />
              <span>{socketConnected ? 'Telemetry Ready' : 'Connecting...'}</span>
            </div>

            <button
              onClick={toggleTheme}
              className="btn btn-secondary"
              style={{ padding: '7px 11px', fontSize: 12.5 }}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle dark or light theme"
            >
              {theme === 'dark' ? <Sun size={14} color="var(--primary)" /> : <Moon size={14} color="var(--primary)" />}
              <span className="pl-hide-mobile">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            <button
              onClick={onOpenQuickAlert}
              className="btn btn-secondary"
              style={{ padding: '7px 12px', fontSize: 12.5 }}
              title="Send Convoy Quick Alert"
            >
              <Zap size={14} color="#FF8A00" />
              <span className="pl-hide-mobile">Quick Alert</span>
            </button>

            <button
              onClick={onOpenSos}
              className="btn btn-danger"
              style={{ padding: '7px 13px', fontSize: 12.5 }}
              title="Emergency SOS Beacon"
            >
              <ShieldAlert size={14} />
              <span>SOS</span>
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className="btn btn-secondary pl-hide-mobile"
              style={{ padding: '7px 11px', fontSize: 12.5 }}
              title="Profile & Settings"
            >
              <User size={14} color="#3D83B9" />
              <span>{user?.name?.split(' ')[0] || 'Account'}</span>
            </button>

            <button
              onClick={logout}
              className="btn btn-secondary"
              style={{ padding: '7px 9px', color: 'var(--text-secondary)' }}
              title="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="pl-content">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="pl-mobile-bottom-nav" aria-label="Mobile Navigation">
        {mobileNavItems.map((item) => {
          const isActive =
            activeTab === item.id ||
            (item.id === 'dashboard' && activeTab === 'trip_room');
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                flex: 1,
                height: '100%',
                border: 'none',
                background: 'transparent',
                color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                fontSize: 10.5,
                fontWeight: isActive ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
