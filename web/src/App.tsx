import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Navbar, NavTab } from './components/Navbar';
import { SosModal } from './components/SosModal';
import { QuickAlertModal } from './components/QuickAlertModal';
import { GuidePresentationModal } from './components/GuidePresentationModal';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { TripsPage } from './pages/TripsPage';
import { TripDetailPage } from './pages/TripDetailPage';
import { MapPage } from './pages/MapPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { SafetyPage } from './pages/SafetyPage';
import { ProfilePage } from './pages/ProfilePage';
import { connectSocket, getSocket } from './services/socket.service';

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

  // Initialize socket when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const socket = connectSocket();
      setSocketConnected(socket.connected);

      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));

      return () => {
        socket.off('connect');
        socket.off('disconnect');
      };
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0A0E17',
        color: '#00E5FF'
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🐾</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#F8FAFC' }}>Starting Pack Leader Cockpit...</div>
        <div style={{ fontSize: 12, color: '#64748B', marginTop: 8 }}>Initializing systems & telemetry</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          // When switching tabs explicitly, clear selected trip if leaving trips tab
          if (tab !== 'trips') {
            // Keep selectedTripId for map and ledger
          }
        }}
        onOpenSos={() => setIsSosOpen(true)}
        onOpenQuickAlert={() => setIsQuickAlertOpen(true)}
        onOpenGuideModal={() => setIsGuideModalOpen(true)}
        socketConnected={socketConnected}
      />

      {/* Main Tab Pages */}
      <main style={{ flex: 1 }}>
        {activeTab === 'dashboard' && (
          <DashboardPage
            setActiveTab={setActiveTab}
            onSelectTrip={(id) => {
              setSelectedTripId(id);
              setActiveTab('trips');
            }}
            onOpenCreateTrip={() => {
              setActiveTab('trips');
              setShowCreateModal(true);
            }}
            onOpenJoinTrip={() => {
              setActiveTab('trips');
              setShowJoinModal(true);
            }}
          />
        )}

        {activeTab === 'trips' && (
          selectedTripId ? (
            <TripDetailPage
              tripId={selectedTripId}
              onBack={() => setSelectedTripId(null)}
              setActiveTab={setActiveTab}
            />
          ) : (
            <TripsPage
              onSelectTrip={(id) => setSelectedTripId(id)}
              showCreateModal={showCreateModal}
              setShowCreateModal={setShowCreateModal}
              showJoinModal={showJoinModal}
              setShowJoinModal={setShowJoinModal}
            />
          )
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

        {activeTab === 'profile' && (
          <ProfilePage />
        )}
      </main>

      {/* Global Modals */}
      <SosModal
        isOpen={isSosOpen}
        onClose={() => setIsSosOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 37.7749, longitude: -122.4194 }}
      />

      <QuickAlertModal
        isOpen={isQuickAlertOpen}
        onClose={() => setIsQuickAlertOpen(false)}
        activeTripId={selectedTripId}
        coords={{ latitude: 37.7749, longitude: -122.4194 }}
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
