import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppShell, NavTab } from './components/Navbar';
import { BrandLogo } from './components/BrandLogo';
import { SosModal } from './components/SosModal';
import { QuickAlertModal } from './components/QuickAlertModal';
import { GuidePresentationModal } from './components/GuidePresentationModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlanRidePage } from './pages/PlanRidePage';
import { TripsPage } from './pages/TripsPage';
import { TripRoomPage } from './pages/TripRoomPage';
import { MapPage } from './pages/MapPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { SafetyPage } from './pages/SafetyPage';
import { ProfilePage } from './pages/ProfilePage';
import { connectSocket } from './services/socket.service';
import { fetchMyTrips, joinTripByCode } from './services/trip.api';
import { TripStatus } from '@packleader/shared';

const SELECTED_TRIP_STORAGE_KEY = 'packleader_selected_trip_id';
const ACTIVE_TAB_STORAGE_KEY = 'packleader_active_tab';

const TAB_TO_PATH: Record<NavTab, string> = {
  dashboard: '/',
  plan_ride: '/plan-ride',
  trips: '/trips',
  trip_room: '/trip-room',
  map: '/map',
  expenses: '/expenses',
  safety: '/safety',
  profile: '/profile',
};

function parseRouteFromLocation(): { tab: NavTab; tripId: string | null } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const savedTripId = localStorage.getItem(SELECTED_TRIP_STORAGE_KEY);

  if (path.startsWith('/trip-room')) {
    const tripSegment = path.slice('/trip-room'.length).replace(/^\/+/, '');
    return { tab: 'trip_room', tripId: tripSegment || savedTripId };
  }

  const matchedTab = (Object.keys(TAB_TO_PATH) as NavTab[]).find(
    (tab) => TAB_TO_PATH[tab] === path
  );
  if (matchedTab) {
    return { tab: matchedTab, tripId: savedTripId };
  }

  const savedTab = localStorage.getItem(ACTIVE_TAB_STORAGE_KEY) as NavTab | null;
  if (savedTab && savedTab in TAB_TO_PATH) {
    return { tab: savedTab, tripId: savedTripId };
  }
  return { tab: 'dashboard', tripId: savedTripId };
}

function buildPathForState(tab: NavTab, tripId: string | null): string {
  if (tab === 'trip_room' && tripId) {
    return `/trip-room/${encodeURIComponent(tripId)}`;
  }
  return TAB_TO_PATH[tab] || '/';
}

function MainCockpit() {
  const { isAuthenticated, isLoading } = useAuth();
  const initialRoute = parseRouteFromLocation();
  const [activeTab, setActiveTabState] = useState<NavTab>(initialRoute.tab);
  const [selectedTripId, setSelectedTripIdState] = useState<string | null>(initialRoute.tripId);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isQuickAlertOpen, setIsQuickAlertOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

  const setSelectedTripId = useCallback((id: string | null) => {
    setSelectedTripIdState(id);
    if (id) {
      localStorage.setItem(SELECTED_TRIP_STORAGE_KEY, id);
    } else {
      localStorage.removeItem(SELECTED_TRIP_STORAGE_KEY);
    }
  }, []);

  const navigate = useCallback(
    (nextTab: NavTab, tripIdOverride?: string | null, replace = false) => {
      const nextTripId = tripIdOverride !== undefined ? tripIdOverride : selectedTripId;
      if (tripIdOverride !== undefined) {
        setSelectedTripId(tripIdOverride);
      }
      setActiveTabState(nextTab);
      localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, nextTab);

      const targetPath = buildPathForState(nextTab, nextTripId);
      if (window.location.pathname !== targetPath || window.location.search) {
        if (replace) {
          window.history.replaceState(null, '', targetPath);
        } else {
          window.history.pushState(null, '', targetPath);
        }
      }
    },
    [selectedTripId, setSelectedTripId]
  );

  const setActiveTab = useCallback(
    (tab: NavTab) => {
      navigate(tab);
    },
    [navigate]
  );

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    const handlePopState = () => {
      const parsed = parseRouteFromLocation();
      setActiveTabState(parsed.tab);
      if (parsed.tripId) {
        setSelectedTripId(parsed.tripId);
      }
      localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, parsed.tab);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setSelectedTripId]);

  useEffect(() => {
    const scrollToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    scrollToTop();
    const raf = requestAnimationFrame(scrollToTop);
    return () => cancelAnimationFrame(raf);
  }, [activeTab, isLoading, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();
    setSocketConnected(socket.connected);
    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');

    if (joinCode && joinCode.trim().length === 6) {
      joinTripByCode(joinCode.trim())
        .then((joinedTrip) => {
          navigate('trip_room', joinedTrip.id, true);
        })
        .catch(() => {});
    } else {
      fetchMyTrips()
        .then((list) => {
          const currentMatches = selectedTripId && list.some((t) => t.id === selectedTripId);
          if (currentMatches) return;

          const active = list.find((t) => t.status === TripStatus.ACTIVE) || list[0];
          if (active) {
            setSelectedTripId(active.id);
            if (activeTab === 'trip_room') {
              navigate('trip_room', active.id, true);
            }
          } else {
            setSelectedTripId(null);
            if (activeTab === 'trip_room') {
              navigate('trips', null, true);
            }
          }
        })
        .catch(() => {});
    }

    return () => {
      socket.off('connect');
      socket.off('disconnect');
    };
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-main)',
        gap: 16,
      }}>
        <BrandLogo variant="icon" size={56} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
          Starting Pack Leader...
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Syncing SmartPath routes & live telemetry
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSos={() => setIsSosOpen(true)}
        onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
        socketConnected={socketConnected}
      >
        {activeTab === 'dashboard' && (
          <DashboardPage
            setActiveTab={setActiveTab}
            onOpenPlanRide={() => setActiveTab('plan_ride')}
            onOpenTripRoom={(id) => navigate('trip_room', id)}
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'plan_ride' && (
          <PlanRidePage
            onBack={() => setActiveTab('dashboard')}
            onTripCreated={(newTripId) => navigate('trip_room', newTripId)}
          />
        )}

        {activeTab === 'trips' && (
          <TripsPage
            onSelectTrip={(id) => navigate('trip_room', id)}
            onOpenPlanRide={() => setActiveTab('plan_ride')}
            showCreateModal={showCreateModal}
            setShowCreateModal={setShowCreateModal}
            showJoinModal={showJoinModal}
            setShowJoinModal={setShowJoinModal}
          />
        )}

        {activeTab === 'trip_room' &&
          (selectedTripId ? (
            <TripRoomPage
              tripId={selectedTripId}
              onBack={() => setActiveTab('dashboard')}
              onOpenSos={(tId) => {
                setSelectedTripId(tId);
                setIsSosOpen(true);
              }}
            />
          ) : (
            <div className="pl-page-wrap" style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Loading Expedition Room...
            </div>
          ))}

        {activeTab === 'map' && (
          <MapPage
            selectedTripId={selectedTripId}
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'expenses' && <ExpensesPage selectedTripId={selectedTripId} />}

        {activeTab === 'safety' && (
          <SafetyPage
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'profile' && <ProfilePage />}
      </AppShell>

      <SosModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 22.5726, longitude: 88.3639 }}
      />

      <QuickAlertModal
        isOpen={isQuickAlertOpen}
        onClose={() => setIsQuickAlertOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 22.5726, longitude: 88.3639 }}
      />

      <GuidePresentationModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainCockpit />
    </AuthProvider>
  );
}
