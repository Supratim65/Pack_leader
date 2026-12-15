import React, { useState } from 'react';
import {
  GraduationCap,
  X,
  Layers,
  Cpu,
  Shield,
  Wallet,
  Map as MapIcon,
  CheckCircle2,
} from 'lucide-react';

interface GuidePresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GuidePresentationModal({ isOpen, onClose }: GuidePresentationModalProps) {
  const [activeSection, setActiveSection] = useState<'problem' | 'arch' | 'algorithms' | 'features'>('problem');

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 780, borderColor: 'var(--orange-border)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10, background: 'var(--orange-tint)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <GraduationCap size={22} color="#FF8A00" />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>PACK LEADER — ARCHITECTURE BRIEF</h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Plan. Navigate. Travel Together.
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{
          display: 'flex', gap: 6, background: 'var(--bg-main)', padding: 4,
          borderRadius: 10, marginBottom: 18, border: '1px solid var(--border-color)', overflowX: 'auto',
        }}>
          {[
            { id: 'problem', label: '1. Problem & Objectives' },
            { id: 'arch', label: '2. System Architecture' },
            { id: 'algorithms', label: '3. Key Algorithms' },
            { id: 'features', label: '4. Module Highlights' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              style={{
                flex: 1, padding: '8px 12px', borderRadius: 7, border: 'none', whiteSpace: 'nowrap',
                background: activeSection === tab.id ? 'var(--bg-elevated)' : 'transparent',
                color: activeSection === tab.id ? 'var(--orange-primary)' : 'var(--text-secondary)',
                fontWeight: 700, fontSize: 12, cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeSection === 'problem' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--orange-primary)', marginBottom: 6 }}>
                The Problem
              </h3>
              <ul style={{ paddingLeft: 18 }}>
                <li><strong>Fragmented Travel Tools:</strong> Riders rely on disconnected apps for maps, chat, safety, and expense splitting.</li>
                <li><strong>Convoy Separation Hazard:</strong> Traffic splits and mountain terrain cause groups to lose visibility.</li>
                <li><strong>Emergency Response Delays:</strong> Sharing exact GPS coordinates in low-signal areas takes critical time.</li>
                <li><strong>Complex Expense Webs:</strong> Multi-party fuel, meal, and night-halt bills create tedious pairwise debts.</li>
              </ul>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--success)', marginBottom: 8 }}>
                Core Objectives
              </h3>
              <div className="pl-two-col" style={{ gap: 10 }}>
                <div style={{ padding: 10, background: 'var(--bg-card)', borderRadius: 8 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>1. SmartPath Routing</strong>
                  <div style={{ fontSize: 12 }}>Compare fastest, cheapest & scenic routes with fuel & halt planning.</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-card)', borderRadius: 8 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>2. Live Group Radar</strong>
                  <div style={{ fontSize: 12 }}>Real-time Socket.IO participant pins & Geoapify geolocation.</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-card)', borderRadius: 8 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>3. Safety & SOS</strong>
                  <div style={{ fontSize: 12 }}>5s countdown SOS beacon & 1-tap tactical convoy advisories.</div>
                </div>
                <div style={{ padding: 10, background: 'var(--bg-card)', borderRadius: 8 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>4. Travel Finance</strong>
                  <div style={{ fontSize: 12 }}>Greedy debt settlement minimizing transfers to at most N-1.</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'arch' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--orange-primary)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={15} /> Monorepo Architecture
              </h3>
              <pre style={{
                background: 'var(--bg-main)', padding: 12, borderRadius: 8, fontFamily: 'var(--font-mono)',
                fontSize: 11.5, color: '#6DB3E8', overflowX: 'auto', lineHeight: 1.5,
              }}>
{`Pack-Leader/
├── backend/    Node.js + Express + Socket.IO + TypeScript (Port 3000)
├── web/        React + Vite + Leaflet + Geoapify API (Port 5173)
├── shared/     Shared TypeScript Models, Enums & Socket Events
├── mobile/     React Native Expo Companion
└── MongoDB     Users, Trips, Halts, Expenses & SOS Alerts (Port 27017)`}
              </pre>
            </div>
          </div>
        )}

        {activeSection === 'algorithms' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--orange-primary)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={15} /> Greedy Debt Simplification
              </h3>
              <p>Computes net balance per traveler and pairs largest debtor with largest creditor, guaranteeing at most N-1 settlements.</p>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#6DB3E8', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={15} /> Pack Spread & Formation Radar
              </h3>
              <p>Evaluates great-circle spread across active riders: Tight (&lt;1 km), Stretched (1–3 km), and Separation Alert (&gt;3 km).</p>
            </div>
          </div>
        )}

        {activeSection === 'features' && (
          <div className="pl-two-col" style={{ gap: 12, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, color: 'var(--orange-primary)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <MapIcon size={15} /> Geoapify & Offline Maps
              </div>
              Live motorcycle/drive routing, city autocomplete, and cached offline bike corridors.
            </div>
            <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, color: 'var(--danger)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Shield size={15} /> Emergency SOS
              </div>
              Cancelable countdown distress broadcast with live coordinates and alert resolution.
            </div>
            <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, color: 'var(--success)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Wallet size={15} /> Cost Breakdown
              </div>
              Category bars, member contribution matrix, and simplified settlements.
            </div>
            <div style={{ background: 'var(--bg-secondary)', padding: 14, borderRadius: 10, border: '1px solid var(--border-color)' }}>
              <div style={{ fontWeight: 700, color: '#6DB3E8', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={15} /> Adaptive Travel Modes
              </div>
              Tailored workflows for Solo, Friends/Family, and Group Convoy travel.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--border-color)' }}>
          <button onClick={onClose} className="btn btn-primary">Close Brief</button>
        </div>
      </div>
    </div>
  );
}
