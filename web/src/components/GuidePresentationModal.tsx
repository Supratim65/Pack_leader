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
  Code2,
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
        style={{
          maxWidth: 780,
          border: '1px solid #00E5FF',
          boxShadow: '0 0 35px rgba(0, 229, 255, 0.25)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              background: 'rgba(0, 229, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <GraduationCap size={24} color="#00E5FF" />
            </div>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 900, color: '#F8FAFC' }}>
                PACK LEADER — PROJECT & ARCHITECTURE OVERVIEW
              </h2>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Capstone & Academic Guide Presentation Brief
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Section Tabs */}
        <div style={{
          display: 'flex',
          gap: 6,
          background: '#0F172A',
          padding: 4,
          borderRadius: 8,
          marginBottom: 20,
          border: '1px solid #1E293B',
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
                flex: 1,
                padding: '8px 12px',
                borderRadius: 6,
                border: 'none',
                background: activeSection === tab.id ? '#1E293B' : 'transparent',
                color: activeSection === tab.id ? '#00E5FF' : '#94A3B8',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Section 1: Problem Statement */}
        {activeSection === 'problem' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, color: '#CBD5E1', lineHeight: 1.6 }}>
            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#00E5FF', marginBottom: 6 }}>
                The Problem
              </h3>
              <p>
                During group motorcycling, road trips, and hiking expeditions, riders face severe coordination challenges:
              </p>
              <ul style={{ paddingLeft: 20, marginTop: 8 }}>
                <li><strong>Fragmented Communication:</strong> Texting or phone calls during transit are hazardous or impossible with riding gear.</li>
                <li><strong>Convoy Separation Hazard:</strong> When riders are caught at traffic lights or fuel stops, the convoy stretches dangerously without awareness.</li>
                <li><strong>Emergency Distress Delays:</strong> When a rider crashes or encounters a road hazard, communicating exact GPS coordinates to the group takes critical minutes.</li>
                <li><strong>Complex Expense Reconciliation:</strong> Group travel expenses (fuel, tolls, food, permits) create an $O(N^2)$ web of pairwise debts that are tedious to settle.</li>
              </ul>
            </div>

            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#10B981', marginBottom: 6 }}>
                Project Objectives
              </h3>
              <p>
                Pack Leader provides a synchronized, real-time expedition platform that solves all four issues simultaneously:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
                <div style={{ padding: 10, background: '#111827', borderRadius: 6 }}>
                  <strong style={{ color: '#F8FAFC' }}>1. Live Pack Radar</strong>
                  <div style={{ fontSize: 12, color: '#94A3B8' }}>Sub-second GPS telemetry and formation spread calculations.</div>
                </div>
                <div style={{ padding: 10, background: '#111827', borderRadius: 6 }}>
                  <strong style={{ color: '#F8FAFC' }}>2. 1-Tap Tactical Alerts</strong>
                  <div style={{ fontSize: 12, color: '#94A3B8' }}>Instant broadcasts for Fuel, Road Obstacles, and Regrouping.</div>
                </div>
                <div style={{ padding: 10, background: '#111827', borderRadius: 6 }}>
                  <strong style={{ color: '#F8FAFC' }}>3. Fail-Safe SOS Beacon</strong>
                  <div style={{ fontSize: 12, color: '#94A3B8' }}>5-second cancelable distress beacon with live coordinates.</div>
                </div>
                <div style={{ padding: 10, background: '#111827', borderRadius: 6 }}>
                  <strong style={{ color: '#F8FAFC' }}>4. Algorithmic Ledger</strong>
                  <div style={{ fontSize: 12, color: '#94A3B8' }}>Greedy debt settlement minimizing group transactions.</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section 2: Architecture */}
        {activeSection === 'arch' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, color: '#CBD5E1', lineHeight: 1.6 }}>
            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#00E5FF', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={16} /> Monorepo Structure
              </h3>
              <pre style={{
                background: '#090D16',
                padding: 12,
                borderRadius: 6,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: '#38BDF8',
                overflowX: 'auto',
                lineHeight: 1.4
              }}>
{`Pack-Leader/
├── backend/    Node.js + Express + TypeScript API Server (Port 3000)
├── web/        React + Vite + TypeScript Web Cockpit (Port 5173)
├── shared/     Shared TypeScript Interfaces, Enums & Socket Events
├── mobile/     React Native Expo Foundation (Hybrid Architecture)
└── MongoDB     Distributed Document Database (Port 27017)`}
              </pre>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ background: '#0F172A', padding: 14, borderRadius: 8, border: '1px solid #1E293B' }}>
                <h4 style={{ fontWeight: 800, color: '#F8FAFC', marginBottom: 4 }}>Frontend Layer</h4>
                <p style={{ fontSize: 12, color: '#94A3B8' }}>
                  React 19 + Vite bundler with Leaflet GIS mapping, custom Dark Matter tile engine, and WebSocket streaming hooks.
                </p>
              </div>

              <div style={{ background: '#0F172A', padding: 14, borderRadius: 8, border: '1px solid #1E293B' }}>
                <h4 style={{ fontWeight: 800, color: '#F8FAFC', marginBottom: 4 }}>Backend & Realtime</h4>
                <p style={{ fontSize: 12, color: '#94A3B8' }}>
                  Express REST endpoints + Socket.IO rooms namespaced by trip ID for sub-second location sync and distress routing.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Section 3: Algorithms */}
        {activeSection === 'algorithms' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 13, color: '#CBD5E1', lineHeight: 1.6 }}>
            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#F59E0B', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wallet size={16} /> 1. Greedy Debt Simplification Algorithm
              </h3>
              <p>
                Transforms complex $O(N(N-1)/2)$ group expense debts into minimal net settlements:
              </p>
              <div style={{
                background: '#090D16',
                padding: 10,
                borderRadius: 6,
                marginTop: 8,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: '#10B981'
              }}>
                1. Calculate Net Balance: Net[i] = TotalPaid[i] - TotalShare[i]<br/>
                2. Partition riders into Debtors (Net &lt; 0) and Creditors (Net &gt; 0)<br/>
                3. Greedy Matching: Pair largest debtor with largest creditor<br/>
                4. Reduce: Settle min(|Debtor|, Creditor) in a single transaction<br/>
                5. Result: Guarantees at most (N - 1) transactions!
              </div>
            </div>

            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: '#00E5FF', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={16} /> 2. Convoy Telemetry & Formation Logic
              </h3>
              <p>
                Calculates leader-to-sweeper distance and pack spread using great-circle distances:
              </p>
              <ul style={{ paddingLeft: 20, marginTop: 6, fontSize: 12 }}>
                <li><strong>Tight Convoy:</strong> Spread &lt; 1,000m (Standard safety formation)</li>
                <li><strong>Stretched Formation:</strong> 1,000m &lt; Spread &lt; 3,000m</li>
                <li><strong>Separation Hazard Alert:</strong> Spread &gt; 3,000m triggers automatic warning to Leader and Sweeper.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Section 4: Module Highlights */}
        {activeSection === 'features' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 13, color: '#CBD5E1' }}>
            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#00E5FF', marginBottom: 6 }}>
                <MapIcon size={16} /> Live Radar & Map
              </div>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Full-screen dark GIS map with live custom rider pins, speed telemetry, heading indicator, and instant "Center on Rider" action.
              </p>
            </div>

            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#EF4444', marginBottom: 6 }}>
                <Shield size={16} /> Safety & SOS Beacon
              </div>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Emergency broadcast with 5s cancel timer to prevent false alarms, real-time alert feed, and 1-tap tactical convoy alerts.
              </p>
            </div>

            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#F59E0B', marginBottom: 6 }}>
                <Wallet size={16} /> Pack Ledger
              </div>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Full categorized accounting (Fuel, Meals, Campsites, Tolls) with visual who-owes-whom payment transfer cards.
              </p>
            </div>

            <div style={{ background: '#0F172A', padding: 16, borderRadius: 10, border: '1px solid #1E293B' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#10B981', marginBottom: 6 }}>
                <CheckCircle2 size={16} /> Role Architecture
              </div>
              <p style={{ fontSize: 12, color: '#94A3B8' }}>
                Pack Leader, Convoy Sweeper (rearguard safety), Navigator (waypoint guidance), and Pack Member role enforcement.
              </p>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24, borderTop: '1px solid #1E293B', paddingTop: 16 }}>
          <button onClick={onClose} className="btn btn-primary" style={{ padding: '8px 24px' }}>
            Close Guide Overview
          </button>
        </div>
      </div>
    </div>
  );
}
