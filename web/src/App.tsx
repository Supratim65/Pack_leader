import React, { useState, useEffect } from 'react';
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

function MainCockpit() {
  const { isAuthenticated, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const [isQuickAlertOpen, setIsQuickAlertOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);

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

        {activeTab === 'trips' && (
          <TripsPage
            onSelectTrip={(id) => {
              setSelectedTripId(id);
              setActiveTab('trip_room');
            }}
            onOpenPlanRide={() => setActiveTab('plan_ride')}
            showCreateModal={showCreateModal}
            setShowCreateModal={setShowCreateModal}
            showJoinModal={showJoinModal}
            setShowJoinModal={setShowJoinModal}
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
