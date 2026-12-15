import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth, TravelPersona, personaToTravelMode } from '../contexts/AuthContext';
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
    subtitle: 'Independent explorer & safety check-in mode',
    icon: <User size={20} />,
    accent: '#00E5FF',
    perks: ['Automated safety check-ins', 'Offline bike/road route maps', 'SmartPath route optimizer'],
  },
  {
    id: 'friends_family',
    title: 'Friends / Family',
    subtitle: 'Comfort stops, shared itinerary & expense split',
    icon: <Users size={20} />,
    accent: '#10B981',
    perks: ['Rest & lunch halt planner', 'Shared trip checklist & stay', 'Easy per-person cost splitter'],
  },
  {
    id: 'group',
    title: 'Group / Convoy',
    subtitle: 'Captain, Sweeper & real-time live radar',
    icon: <Bike size={20} />,
    accent: '#8B5CF6',
    perks: ['Live member pins on map', '1-Tap Fuel/Hazard alerts', 'SOS beacon & pack spread radar'],
  },
];

export function AuthPage() {
  const { signIn, signUp, travelPersona, setTravelPersona } = useAuth();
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
      setError(err.message || 'Authentication failed. Check your credentials or backend connection.');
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
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  const activePersonaObj = TRAVEL_PERSONAS.find((p) => p.id === travelPersona) || TRAVEL_PERSONAS[2];

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 24px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Animated background orbs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.35, 0.22] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          top: '-10%',
          left: '-5%',
          width: 480,
          height: 480,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0, 229, 255, 0.22) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.18, 0.3, 0.18] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        style={{
          position: 'absolute',
          bottom: '-15%',
          right: '-5%',
          width: 520,
          height: 520,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139, 92, 246, 0.24) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      <div style={{
        width: '100%',
        maxWidth: 1120,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: 32,
        alignItems: 'center',
        zIndex: 2,
      }}>
        {/* Left Column: Travel Mode Selection & Platform Vision */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '6px 14px', borderRadius: 24, background: 'rgba(0, 229, 255, 0.1)', border: '1px solid rgba(0, 229, 255, 0.28)', marginBottom: 18 }}>
            <span className="pulsing-dot" />
            <span style={{ fontSize: 12, fontWeight: 700, color: '#00E5FF', letterSpacing: '0.5px' }}>
              ALL-IN-ONE INTELLIGENT TRAVEL ECOSYSTEM
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
            <span style={{ fontSize: 42 }}>🐾</span>
            <h1 style={{
              fontSize: 38,
              fontWeight: 900,
              letterSpacing: '-0.5px',
              background: 'linear-gradient(90deg, #F8FAFC 0%, #00E5FF 60%, #8B5CF6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              PACK LEADER
            </h1>
          </div>

          <p style={{ fontSize: 15, color: '#CBD5E1', marginBottom: 24, maxWidth: 500, lineHeight: 1.6 }}>
            One platform. Every kind of journey. Select how you are travelling today to tailor your dashboard, SmartPath routes, and safety controls:
          </p>

          {/* Interactive Travel Mode Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {TRAVEL_PERSONAS.map((mode) => {
              const selected = travelPersona === mode.id;
              return (
                <motion.div
                  key={mode.id}
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setTravelPersona(mode.id)}
                  style={{
                    cursor: 'pointer',
                    padding: '16px 18px',
                    borderRadius: 14,
                    background: selected ? 'rgba(17, 24, 39, 0.95)' : 'rgba(15, 23, 42, 0.65)',
                    border: `1.5px solid ${selected ? mode.accent : 'rgba(148, 163, 184, 0.16)'}`,
                    boxShadow: selected ? `0 8px 25px ${mode.accent}22` : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 40,
                        height: 40,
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
                        <div style={{ fontSize: 15, fontWeight: 800, color: '#F8FAFC' }}>{mode.title}</div>
                        <div style={{ fontSize: 12, color: '#94A3B8' }}>{mode.subtitle}</div>
                      </div>
                    </div>
                    {selected && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: mode.accent, fontSize: 12, fontWeight: 700 }}>
                        <CheckCircle2 size={16} /> Selected
                      </div>
                    )}
                  </div>

                  {selected && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(148,163,184,0.12)' }}
                    >
                      {mode.perks.map((perk) => (
                        <span
                          key={perk}
                          style={{
                            fontSize: 11,
                            color: '#CBD5E1',
                            background: 'rgba(255,255,255,0.05)',
                            padding: '3px 9px',
                            borderRadius: 20,
                          }}
                        >
                          ✓ {perk}
                        </span>
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Mini Feature Strip */}
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: '#94A3B8' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Navigation size={14} color="#00E5FF" /> SmartPath Routing</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Compass size={14} color="#10B981" /> Offline Bike Maps</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={14} color="#EF4444" /> SOS & Alerts</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Wallet size={14} color="#F59E0B" /> Cost Breakdown</span>
          </div>
        </motion.div>

        {/* Right Column: Classic Online Login & Registration Card */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          style={{
            background: 'rgba(17, 24, 39, 0.92)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            borderRadius: 20,
            padding: 32,
            boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.75)',
          }}
        >
          {/* Active Mode Header Pill */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#0B1120',
            border: `1px solid ${activePersonaObj.accent}44`,
            borderRadius: 10,
            padding: '10px 14px',
            marginBottom: 20,
          }}>
            <div style={{ fontSize: 12, color: '#94A3B8' }}>Active Travel Mode</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, color: activePersonaObj.accent }}>
              {activePersonaObj.icon}
              <span>{activePersonaObj.title}</span>
            </div>
          </div>

          {/* Login / Register Toggle */}
          <div style={{
            display: 'flex',
            background: '#0B1120',
            borderRadius: 10,
            padding: 4,
            marginBottom: 22,
            border: '1px solid rgba(148, 163, 184, 0.14)',
          }}>
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(''); }}
              style={{
                flex: 1,
                padding: '9px 0',
                borderRadius: 7,
                border: 'none',
                background: isLogin ? '#1E293B' : 'transparent',
                color: isLogin ? '#00E5FF' : '#94A3B8',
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
                flex: 1,
                padding: '9px 0',
                borderRadius: 7,
                border: 'none',
                background: !isLogin ? '#1E293B' : 'transparent',
                color: !isLogin ? '#00E5FF' : '#94A3B8',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <UserPlus size={15} /> Register
            </button>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#FCA5A5',
                  padding: '10px 14px',
                  borderRadius: 10,
                  fontSize: 13,
                  marginBottom: 18,
                }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {!isLogin && (
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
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
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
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
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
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
                ? 'Entering Pack Leader...'
                : isLogin
                  ? `Sign In as ${activePersonaObj.title} →`
                  : `Create Account & Enter Dashboard →`}
            </button>
          </form>

          {/* Quick Demo Access for Invigilator / Presentation */}
          <div style={{
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid rgba(148, 163, 184, 0.14)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Sparkles size={14} color="#00E5FF" />
              <span style={{ fontSize: 11, fontWeight: 800, color: '#00E5FF', letterSpacing: '0.5px' }}>
                QUICK DEMO LOGIN (FOR PRESENTATION)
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
                <span>👑</span>
                <span>Captain Demo</span>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickDemoLogin('valkyrie@packleader.app', travelPersona)}
                className="btn btn-secondary"
                style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start' }}
              >
                <span>🛡️</span>
                <span>Member Demo</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
