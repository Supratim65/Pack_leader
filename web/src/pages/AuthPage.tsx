import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, TravelPersona, personaToTravelMode } from '../contexts/AuthContext';
import { extractApiErrorMessage } from '../config/api';
import { BrandLogo } from '../components/BrandLogo';
import {
  LogIn,
  UserPlus,
  Sparkles,
  User,
  Users,
  Bike,
  Compass,
  ShieldCheck,
  Navigation,
  Wallet,
  CheckCircle2,
  Sun,
  Moon,
} from 'lucide-react';

const TRAVEL_PERSONAS: {
  id: TravelPersona;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
  perks: string[];
}[] = [
  {
    id: 'solo',
    title: 'Solo Traveler',
    subtitle: 'Independent explorer & automated safety check-ins',
    icon: <User size={19} />,
    accent: '#3D83B9',
    perks: ['Automated safety check-ins', 'Offline bike route packs', 'SmartPath navigator'],
  },
  {
    id: 'friends_family',
    title: 'Friends / Family',
    subtitle: 'Comfort halts, shared itinerary & cost splitter',
    icon: <Users size={19} />,
    accent: '#25C47A',
    perks: ['Lunch & rest stop planner', 'Shared trip checklist', 'Fair expense breakdown'],
  },
  {
    id: 'group',
    title: 'Group / Convoy',
    subtitle: 'Captain, Sweeper & real-time expedition radar',
    icon: <Bike size={19} />,
    accent: '#FF8A00',
    perks: ['Live participant pins', '1-Tap convoy alerts', 'SOS beacon & pack spread'],
  },
];

export function AuthPage() {
  const { signIn, signUp, travelPersona, setTravelPersona, theme, toggleTheme } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signIn({ email: email.trim(), password });
      } else {
        await signUp({
          email: email.trim(),
          password,
          name: name.trim(),
          preferredTravelMode: personaToTravelMode(travelPersona),
        });
      }
    } catch (err: any) {
      setError(extractApiErrorMessage(err, 'Authentication failed. Check your credentials or backend connection.'));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, persona: TravelPersona) => {
    setError('');
    setTravelPersona(persona);
    setLoading(true);
    try {
      await signIn({ email: demoEmail, password: 'password123' });
    } catch (err: any) {
      setError(extractApiErrorMessage(err, 'Demo login failed.'));
    } finally {
      setLoading(false);
    }
  };

  const activePersonaObj = TRAVEL_PERSONAS.find((p) => p.id === travelPersona) || TRAVEL_PERSONAS[2];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-main)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Subtle Topographic / Horizon Backdrop */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage:
          'radial-gradient(circle at 18% 20%, rgba(255, 138, 0, 0.08) 0%, transparent 45%), radial-gradient(circle at 82% 82%, rgba(61, 131, 185, 0.09) 0%, transparent 45%)',
        pointerEvents: 'none',
      }} />

      <div style={{
        position: 'absolute',
        top: 18,
        right: 20,
        zIndex: 5,
      }}>
        <button
          type="button"
          onClick={toggleTheme}
          className="btn btn-secondary"
          style={{ padding: '7px 12px', fontSize: 12 }}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun size={14} color="var(--primary)" /> : <Moon size={14} color="var(--primary)" />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>

      <div style={{
        width: '100%',
        maxWidth: 1120,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
        gap: 36,
        alignItems: 'center',
        zIndex: 2,
      }}>
        {/* Left: Brand Identity & Travel Mode Selector */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div style={{ marginBottom: 24 }}>
            <BrandLogo variant="full" size={48} subtitle="Plan. Navigate. Travel Together." />
          </div>

          <h1 style={{
            fontSize: 32,
            fontWeight: 800,
            color: 'var(--text-primary)',
            lineHeight: 1.2,
            marginBottom: 12,
          }}>
            One command center for every journey.
          </h1>

          <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', marginBottom: 22, maxWidth: 490, lineHeight: 1.6 }}>
            Select your travel mode below to configure SmartPath routing, live convoy telemetry, safety protocols, and cost splitting.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
            {TRAVEL_PERSONAS.map((mode) => {
              const selected = travelPersona === mode.id;
              return (
                <div
                  key={mode.id}
                  onClick={() => setTravelPersona(mode.id)}
                  style={{
                    cursor: 'pointer',
                    padding: '14px 16px',
                    borderRadius: 12,
                    background: selected ? 'var(--bg-card)' : 'var(--bg-secondary)',
                    border: `1.5px solid ${selected ? mode.accent : 'var(--border-color)'}`,
                    transition: 'all 0.18s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 38,
                        height: 38,
                        borderRadius: 10,
                        background: `${mode.accent}1f`,
                        color: mode.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                        {mode.icon}
                      </div>
                      <div>
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text-primary)' }}>{mode.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{mode.subtitle}</div>
                      </div>
                    </div>
                    {selected && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, color: mode.accent }}>
                        <CheckCircle2 size={15} /> Active
                      </span>
                    )}
                  </div>

                  {selected && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                      {mode.perks.map((perk) => (
                        <span
                          key={perk}
                          style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            background: 'var(--bg-elevated)',
                            padding: '3px 9px',
                            borderRadius: 999,
                          }}
                        >
                          {perk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Navigation size={14} color="#FF8A00" /> SmartPath Routes</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Compass size={14} color="#3D83B9" /> Offline Bike Maps</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={14} color="#25C47A" /> SOS & Alerts</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Wallet size={14} color="#FF9D24" /> Cost Breakdown</span>
          </div>
        </motion.div>

        {/* Right: Classic Online Login / Register Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.06 }}
          className="card"
          style={{
            padding: 30,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          {/* Mode Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: 10,
            padding: '10px 14px',
            marginBottom: 18,
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>Selected Mode</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: activePersonaObj.accent }}>
              {activePersonaObj.icon}
              <span>{activePersonaObj.title}</span>
            </span>
          </div>

          {/* Auth Tabs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            background: 'var(--bg-main)',
            borderRadius: 10,
            padding: 4,
            marginBottom: 20,
            border: '1px solid var(--border-color)',
          }}>
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(''); }}
              style={{
                padding: '9px 0',
                borderRadius: 7,
                border: 'none',
                background: isLogin ? 'var(--bg-elevated)' : 'transparent',
                color: isLogin ? 'var(--orange-primary)' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(''); }}
              style={{
                padding: '9px 0',
                borderRadius: 7,
                border: 'none',
                background: !isLogin ? 'var(--bg-elevated)' : 'transparent',
                color: !isLogin ? 'var(--orange-primary)' : 'var(--text-secondary)',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <UserPlus size={15} /> Create Account
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{
                  background: 'var(--danger-tint)',
                  border: '1px solid rgba(240, 68, 68, 0.45)',
                  color: '#B91C1C',
                  fontWeight: 600,
                  padding: '10px 13px',
                  borderRadius: 8,
                  fontSize: 13,
                  marginBottom: 16,
                }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!isLogin && (
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Full Name / Traveler Call-sign
                </label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Supratim Banerjee"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Email Address
              </label>
              <input
                type="email"
                required
                className="input"
                placeholder="you@packleader.app"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', marginTop: 4, fontSize: 14 }}
            >
              {loading
                ? 'Authenticating...'
                : isLogin
                  ? `Enter ${activePersonaObj.title} Dashboard`
                  : `Create Account & Continue`}
            </button>
          </form>

          {/* Quick Demo Access */}
          <div style={{
            marginTop: 20,
            paddingTop: 16,
            borderTop: '1px solid var(--border-color)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sparkles size={13} color="#FF8A00" />
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>
                INSTANT DEMO ACCESS
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemoLogin('maverick@packleader.app', travelPersona)}
                className="btn btn-secondary"
                style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start' }}
              >
                <span style={{ color: '#FF8A00' }}>●</span>
                <span>Captain Demo</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemoLogin('valkyrie@packleader.app', travelPersona)}
                className="btn btn-secondary"
                style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start' }}
              >
                <span style={{ color: '#3D83B9' }}>●</span>
                <span>Member Demo</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
