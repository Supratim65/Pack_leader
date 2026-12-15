import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar, NavTab } from './components/Navbar';
import { SosModal } from './components/SosModal';
import { QuickAlertModal } from './components/QuickAlertModal';
import { GuidePresentationModal } from './components/GuidePresentationModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlanRidePage } from './pages/PlanRidePage';
import { TripRoomPage } from './pages/TripRoomPage';
import { MapPage } from './pages/MapPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { SafetyPage } from './pages/SafetyPage';
import { ProfilePage } from './pages/ProfilePage';
import { connectSocket } from './services/socket.service';
import { fetchMyTrips, joinTripByCode } from './services/trip.api';
import { TripStatus } from '@packleader/shared';

function MainCockpit() {
  const { isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isQuickAlertOpen, setIsQuickAlertOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);

  // Initialize socket & auto-select active trip when authenticated (also handle ?join=CODE links)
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
          setSelectedTripId(joinedTrip.id);
          setActiveTab('trip_room');
          window.history.replaceState({}, document.title, window.location.pathname);
        })
        .catch(() => {});
    } else if (!selectedTripId) {
      fetchMyTrips()
        .then((list) => {
          const active = list.find((t) => t.status === TripStatus.ACTIVE) || list[0];
          if (active) setSelectedTripId(active.id);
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
        background: '#070B14',
        color: '#00E5FF',
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }} className="float-slow">🐾</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC' }}>Initializing Pack Leader...</div>
        <div style={{ fontSize: 12, color: '#64748B', marginTop: 8 }}>Syncing maps, routes & telemetry</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSos={() => setIsSosOpen(true)}
        onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
        socketConnected={socketConnected}
      />

      <main style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <DashboardPage
            setActiveTab={setActiveTab}
            onOpenPlanRide={() => setActiveTab('plan_ride')}
            onOpenTripRoom={(id) => {
              setSelectedTripId(id);
              setActiveTab('trip_room');
            }}
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'plan_ride' && (
          <PlanRidePage
            onBack={() => setActiveTab('dashboard')}
            onTripCreated={(newTripId) => {
              setSelectedTripId(newTripId);
              setActiveTab('trip_room');
            }}
          />
        )}

        {activeTab === 'trip_room' && selectedTripId && (
          <TripRoomPage
            tripId={selectedTripId}
            onBack={() => setActiveTab('dashboard')}
            onOpenSos={(tId) => {
              setSelectedTripId(tId);
              setIsSosOpen(true);
            }}
          />
        )}

        {activeTab === 'map' && (
          <MapPage
            selectedTripId={selectedTripId}
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesPage selectedTripId={selectedTripId} />
        )}

        {activeTab === 'safety' && (
          <SafetyPage
            onOpenSos={() => setIsSosOpen(true)}
            onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
          />
        )}

        {activeTab === 'profile' && <ProfilePage />}
      </main>

      <SosModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 23.6889, longitude: 86.9661 }}
      />

      <QuickAlertModal
        isOpen={isQuickAlertOpen}
        onClose={() => setIsQuickAlertOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 23.6889, longitude: 86.9661 }}
      />

      <GuidePresentationModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainCockpit />
    </AuthProvider>
  );
}
