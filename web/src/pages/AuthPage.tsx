import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { TravelMode } from '@packleader/shared';
import { LogIn, UserPlus, Sparkles, Shield, User } from 'lucide-react';

export function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [preferredMode, setPreferredMode] = useState<TravelMode>(TravelMode.MOTORCYCLE);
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
          preferredTravelMode: preferredMode,
        });
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setError('');
    setLoading(true);
    try {
      await signIn({ email: demoEmail, password: 'password123' });
    } catch (err: any) {
      setError(err.message || 'Quick login failed. Ensure database is seeded.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      background: 'radial-gradient(circle at 50% 15%, #1e293b 0%, #0a0e17 75%)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 480,
        background: '#111827',
        border: '1px solid #1E293B',
        borderRadius: 20,
        padding: 36,
        boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.8)',
      }}>
        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 44, marginBottom: 6 }}>🐾</div>
          <h1 style={{
            fontSize: 26,
            fontWeight: 900,
            background: 'linear-gradient(90deg, #00E5FF, #38BDF8)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '1px'
          }}>
            PACK LEADER
          </h1>
          <p style={{ color: '#94A3B8', fontSize: 13, marginTop: 4 }}>
            Trip Planning • Real-Time Convoy Radar • Safety & SOS
          </p>
        </div>

        {/* Guide / Demo Showcase Box */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(0, 229, 255, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)',
          border: '1px solid rgba(0, 229, 255, 0.3)',
          borderRadius: 12,
          padding: 16,
          marginBottom: 24,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} color="#00E5FF" />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#00E5FF', letterSpacing: '0.5px' }}>
              GUIDE PRESENTATION DEMO MODE
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#CBD5E1', marginBottom: 12 }}>
            Instant 1-click login with pre-populated active expedition, live convoy telemetry & expenses:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('maverick@packleader.app')}
              className="btn btn-secondary"
              style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start', background: '#0F172A' }}
            >
              <span>👑</span>
              <span style={{ fontWeight: 700, color: '#00E5FF' }}>Alex (Leader)</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('valkyrie@packleader.app')}
              className="btn btn-secondary"
              style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start', background: '#0F172A' }}
            >
              <span>🛡️</span>
              <span style={{ fontWeight: 700, color: '#F59E0B' }}>Elena (Sweeper)</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('ghost@packleader.app')}
              className="btn btn-secondary"
              style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start', background: '#0F172A' }}
            >
              <span>🧭</span>
              <span style={{ fontWeight: 700, color: '#10B981' }}>Marcus (Nav)</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleQuickDemoLogin('spark@packleader.app')}
              className="btn btn-secondary"
              style={{ padding: '8px 10px', fontSize: 12, justifyContent: 'flex-start', background: '#0F172A' }}
            >
              <span>🏍️</span>
              <span style={{ fontWeight: 700, color: '#CBD5E1' }}>Sarah (Member)</span>
            </button>
          </div>
        </div>

        {/* Tab switch */}
        <div style={{
          display: 'flex',
          background: '#0F172A',
          borderRadius: 8,
          padding: 4,
          marginBottom: 20,
          border: '1px solid #1E293B',
        }}>
          <button
            type="button"
            onClick={() => { setIsLogin(true); setError(''); }}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 6,
              border: 'none',
              background: isLogin ? '#1E293B' : 'transparent',
              color: isLogin ? '#00E5FF' : '#94A3B8',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <LogIn size={15} /> Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsLogin(false); setError(''); }}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 6,
              border: 'none',
              background: !isLogin ? '#1E293B' : 'transparent',
              color: !isLogin ? '#00E5FF' : '#94A3B8',
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6
            }}
          >
            <UserPlus size={15} /> Create Account
          </button>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#EF4444',
            padding: '10px 14px',
            borderRadius: 8,
            fontSize: 13,
            marginBottom: 20
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!isLogin && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Full Name / Rider Call-sign
                </label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Maverick"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Preferred Travel Mode
                </label>
                <select
                  className="input"
                  value={preferredMode}
                  onChange={(e) => setPreferredMode(e.target.value as TravelMode)}
                >
                  <option value={TravelMode.MOTORCYCLE}>🏍️ Motorcycle Touring</option>
                  <option value={TravelMode.ROAD_TRIP}>🚗 Road Trip</option>
                  <option value={TravelMode.HIKING}>🥾 Hiking / Trail</option>
                  <option value={TravelMode.FAMILY}>👨‍👩‍👦 Family Travel</option>
                  <option value={TravelMode.SOLO}>🎒 Solo Exploration</option>
                </select>
              </div>
            </>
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
            style={{ width: '100%', padding: '12px', marginTop: 6 }}
          >
            {loading ? 'Please wait...' : isLogin ? 'Sign In to Cockpit' : 'Join Pack Leader'}
          </button>
        </form>
      </div>
    </div>
  );
}
