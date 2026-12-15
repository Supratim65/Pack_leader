import React, { useState, useEffect, useCallback } from 'react';
import {
  ITrip,
  IExpense,
  IExpenseSummary,
  ExpenseCategory,
  EXPENSE_CATEGORY_LABELS,
} from '@packleader/shared';
import { fetchMyTrips } from '../services/trip.api';
import {
  fetchTripExpenses,
  fetchTripExpenseSummary,
  createExpense,
  deleteExpense,
} from '../services/expense.api';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus,
  Trash2,
  Receipt,
  Users,
  Fuel,
  Utensils,
  Bed,
  Car,
  Ticket,
  BarChart3,
  PieChart,
} from 'lucide-react';

interface ExpensesPageProps {
  selectedTripId: string | null;
}

const CATEGORY_ICONS: Record<ExpenseCategory, React.ReactNode> = {
  [ExpenseCategory.FUEL]: <Fuel size={14} color="#FF8A00" />,
  [ExpenseCategory.FOOD]: <Utensils size={14} color="#25C47A" />,
  [ExpenseCategory.ACCOMMODATION]: <Bed size={14} color="#3D83B9" />,
  [ExpenseCategory.TOLL]: <Car size={14} color="#FF9D24" />,
  [ExpenseCategory.PARKING]: <Car size={14} color="#6DB3E8" />,
  [ExpenseCategory.TICKETS]: <Ticket size={14} color="#A0AAB8" />,
  [ExpenseCategory.OTHER]: <Receipt size={14} color="#A0AAB8" />,
};

const CATEGORY_COLORS: Record<string, string> = {
  [ExpenseCategory.FUEL]: '#FF8A00',
  [ExpenseCategory.FOOD]: '#25C47A',
  [ExpenseCategory.ACCOMMODATION]: '#3D83B9',
  [ExpenseCategory.TOLL]: '#FF9D24',
  [ExpenseCategory.PARKING]: '#6DB3E8',
  [ExpenseCategory.TICKETS]: '#A0AAB8',
  [ExpenseCategory.OTHER]: '#707D8F',
};

export function ExpensesPage({ selectedTripId }: ExpensesPageProps) {
  const { user } = useAuth();
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [summary, setSummary] = useState<IExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(ExpenseCategory.FUEL);
  const [selectedSplits, setSelectedSplits] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyTrips().then((list) => {
      setTrips(list);
      if (selectedTripId) {
        const found = list.find((t) => t.id === selectedTripId);
        if (found) setActiveTrip(found);
      } else if (list.length > 0) {
        setActiveTrip(list[0]);
      }
    });
  }, [selectedTripId]);

  const loadExpenses = useCallback(async () => {
    if (!activeTrip) return;
    setLoading(true);
    try {
      const [expList, expSummary] = await Promise.all([
        fetchTripExpenses(activeTrip.id),
        fetchTripExpenseSummary(activeTrip.id),
      ]);
      setExpenses(expList);
      setSummary(expSummary);
    } catch (err) {
      console.warn('Failed to load expenses:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTrip]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const currSymbol = summary?.currency === 'USD' && expenses[0]?.currency === 'USD' ? '$' : '₹';

  const memberCategoryMatrix = React.useMemo(() => {
    const map = new Map<string, { name: string; byCat: Record<string, number>; totalPaid: number }>();

    (activeTrip?.members || []).forEach((m) => {
      map.set(m.userId, { name: m.name, byCat: {}, totalPaid: 0 });
    });

    expenses.forEach((exp) => {
      const existing = map.get(exp.paidBy) || {
        name: exp.paidByName || 'Member',
        byCat: {},
        totalPaid: 0,
      };
      existing.byCat[exp.category] = (existing.byCat[exp.category] || 0) + exp.amount;
      existing.totalPaid += exp.amount;
      map.set(exp.paidBy, existing);
    });

    return Array.from(map.entries()).map(([userId, data]) => ({ userId, ...data }));
  }, [expenses, activeTrip]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || !user) return;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please provide a valid expense amount');
      return;
    }

    const participants = selectedSplits.length > 0 ? selectedSplits : [user.id];
    setError('');
    setSaving(true);
    try {
      await createExpense({
        tripId: activeTrip.id,
        description: description.trim(),
        amount: parsedAmount,
        currency: 'INR',
        category,
        date: new Date().toISOString(),
        participantIds: participants,
      });

      setShowAddModal(false);
      setDescription('');
      setAmount('');
      setSelectedSplits([]);
      await loadExpenses();
    } catch (err: any) {
      setError(err.message || 'Failed to record expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('Delete this expense from the ledger?')) return;
    try {
      await deleteExpense(expenseId);
      await loadExpenses();
    } catch (err: any) {
      alert(err.message || 'Failed to delete expense');
    }
  };

  const openModalWithAllMembers = () => {
    if (activeTrip && activeTrip.members) {
      setSelectedSplits(activeTrip.members.map((m) => m.userId));
    }
    setShowAddModal(true);
  };

  const toggleSplitMember = (id: string) => {
    if (selectedSplits.includes(id)) {
      if (selectedSplits.length > 1) {
        setSelectedSplits(selectedSplits.filter((mId) => mId !== id));
      }
    } else {
      setSelectedSplits([...selectedSplits, id]);
    }
  };

  const totalCost = summary?.totalTripCost || 0;
  const userBalance = summary?.memberBalances?.find((b) => b.userId === user?.id)?.netBalance || 0;
  const perPersonShare = summary?.memberBalances?.length
    ? Math.round(totalCost / summary.memberBalances.length)
    : 0;
  const maxPaid = Math.max(1, ...memberCategoryMatrix.map((m) => m.totalPaid));

  return (
    <div className="pl-page-wrap">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Trip Cost Breakdown & Settlements</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginTop: 3 }}>
            Member spending across categories, fair-share tracking, and minimal final settlements.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select
            className="input"
            style={{ width: 250, background: 'var(--bg-card)' }}
            value={activeTrip?.id || ''}
            onChange={(e) => {
              const t = trips.find((item) => item.id === e.target.value);
              if (t) setActiveTrip(t);
            }}
          >
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <button onClick={openModalWithAllMembers} disabled={!activeTrip} className="btn btn-primary">
            <Plus size={15} /> Add Expense
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="pl-four-col" style={{ marginBottom: 22 }}>
        <div className="card">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>TOTAL EXPENDITURE</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--orange-primary)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
            {currSymbol}{totalCost.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            {expenses.length} recorded transactions
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>YOUR NET BALANCE</div>
          <div style={{
            fontSize: 28, fontWeight: 800, marginTop: 6, fontFamily: 'var(--font-mono)',
            color: userBalance > 0 ? 'var(--success)' : userBalance < 0 ? 'var(--danger)' : 'var(--text-primary)',
          }}>
            {userBalance > 0 ? `+${currSymbol}${userBalance.toFixed(0)}` : userBalance < 0 ? `-${currSymbol}${Math.abs(userBalance).toFixed(0)}` : `${currSymbol}0`}
          </div>
          <div style={{ fontSize: 11.5, color: userBalance > 0 ? 'var(--success)' : userBalance < 0 ? 'var(--danger)' : 'var(--text-muted)', marginTop: 4, fontWeight: 600 }}>
            {userBalance > 0 ? 'Owed to you by group' : userBalance < 0 ? 'Outstanding balance owed' : 'Settled'}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>FAIR SHARE / PERSON</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: '#6DB3E8', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
            {currSymbol}{perPersonShare.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Across {summary?.memberBalances?.length || 1} participants
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>PENDING TRANSFERS</div>
          <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
            {summary?.settlements?.length || 0}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
            Minimum required settlements
          </div>
        </div>
      </div>

      {/* Visual Charts Row */}
      <div className="pl-two-col" style={{ marginBottom: 22 }}>
        {/* Category Distribution */}
        <div className="card">
          <h2 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <PieChart size={16} color="#FF8A00" />
            <span>Spending by Category</span>
          </h2>

          {summary?.categoryBreakdown && Object.keys(summary.categoryBreakdown).length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Object.entries(summary.categoryBreakdown)
                .sort((a, b) => Number(b[1]) - Number(a[1]))
                .map(([cat, val]) => {
                  const num = Number(val);
                  const pct = totalCost > 0 ? Math.round((num / totalCost) * 100) : 0;
                  const barColor = CATEGORY_COLORS[cat] || '#FF8A00';
                  return (
                    <div key={cat}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          {CATEGORY_ICONS[cat as ExpenseCategory] || <Receipt size={13} />}
                          {EXPENSE_CATEGORY_LABELS[cat as ExpenseCategory] || cat}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {currSymbol}{num.toLocaleString('en-IN')} <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>({pct}%)</span>
                        </span>
                      </div>
                      <div style={{ height: 7, borderRadius: 999, background: 'var(--bg-main)', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: 999 }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Add expenses to visualize category breakdown.</p>
          )}
        </div>

        {/* Member Contribution Bars */}
        <div className="card">
          <h2 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={16} color="#3D83B9" />
            <span>Member Contribution Comparison</span>
          </h2>

          {memberCategoryMatrix.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {memberCategoryMatrix.map((m) => {
                const pct = Math.round((m.totalPaid / maxPaid) * 100);
                const net = summary?.memberBalances?.find((b) => b.userId === m.userId)?.netBalance ?? 0;
                return (
                  <div key={m.userId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                      <span style={{ fontWeight: 600 }}>{m.name}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        {currSymbol}{m.totalPaid.toLocaleString('en-IN')}{' '}
                        <span style={{ color: net >= 0 ? 'var(--success)' : 'var(--danger)', fontSize: 11 }}>
                          ({net >= 0 ? `+${currSymbol}${net.toFixed(0)}` : `-${currSymbol}${Math.abs(net).toFixed(0)}`})
                        </span>
                      </span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: 'var(--bg-main)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: net >= 0 ? '#25C47A' : '#3D83B9', borderRadius: 999 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No participant contributions recorded yet.</p>
          )}
        </div>
      </div>

      {/* Member × Category Spending Matrix */}
      <div className="card" style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 4 }}>
          Member-Wise Category Matrix
        </h2>
        <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
          Detailed breakdown of how much each participant spent across every trip expense category.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: 11.5, fontWeight: 700 }}>
                <th style={{ padding: '11px 12px' }}>MEMBER</th>
                <th style={{ padding: '11px 12px' }}>FUEL</th>
                <th style={{ padding: '11px 12px' }}>FOOD</th>
                <th style={{ padding: '11px 12px' }}>STAY / HALT</th>
                <th style={{ padding: '11px 12px' }}>TOLLS</th>
                <th style={{ padding: '11px 12px' }}>OTHER</th>
                <th style={{ padding: '11px 12px' }}>TOTAL PAID</th>
                <th style={{ padding: '11px 12px' }}>NET BALANCE</th>
              </tr>
            </thead>
            <tbody>
              {memberCategoryMatrix.map((row) => {
                const net = summary?.memberBalances?.find((b) => b.userId === row.userId)?.netBalance ?? 0;
                const otherTotal =
                  (row.byCat[ExpenseCategory.OTHER] || 0) +
                  (row.byCat[ExpenseCategory.PARKING] || 0) +
                  (row.byCat[ExpenseCategory.TICKETS] || 0);
                return (
                  <tr key={row.userId} style={{ borderBottom: '1px solid rgba(40, 54, 71, 0.55)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{row.name}</td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: 'var(--orange-primary)' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.FUEL] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: 'var(--success)' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.FOOD] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: '#6DB3E8' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.ACCOMMODATION] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: 'var(--orange-secondary)' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.TOLL] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                      {currSymbol}{otherTotal.toFixed(0)}
                    </td>
                    <td style={{ padding: '12px', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {currSymbol}{row.totalPaid.toFixed(0)}
                    </td>
                    <td style={{
                      padding: '12px', fontFamily: 'var(--font-mono)', fontWeight: 700,
                      color: net >= 0 ? 'var(--success)' : 'var(--danger)'
                    }}>
                      {net >= 0 ? `+${currSymbol}${net.toFixed(0)}` : `-${currSymbol}${Math.abs(net).toFixed(0)}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Optimal Settlements */}
      {summary?.settlements && summary.settlements.length > 0 && (
        <div className="card" style={{ marginBottom: 22, borderColor: 'rgba(37, 196, 122, 0.35)' }}>
          <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={17} color="#25C47A" />
            <span>Final Settlement Plan (Who Pays Whom)</span>
          </h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
            Simplified to the minimum number of transfers to clear all group balances.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 12 }}>
            {summary.settlements.map((s, idx) => (
              <div
                key={idx}
                style={{
                  background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                  borderRadius: 10, padding: '14px 16px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 700 }}>{s.fromName || s.from}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>pays to</div>
                  <div style={{ fontSize: 13, color: 'var(--success)', fontWeight: 700 }}>{s.toName || s.to}</div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>
                  {currSymbol}{s.amount.toFixed(0)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Itemized Expenses Log */}
      <div className="card">
        <h2 style={{ fontSize: 16.5, fontWeight: 700, marginBottom: 14 }}>
          Recorded Expenses ({expenses.length})
        </h2>

        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Loading ledger...</p>
        ) : expenses.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
            No expenses logged for this trip yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', fontSize: 11.5, fontWeight: 700 }}>
                  <th style={{ padding: '11px 14px' }}>DESCRIPTION</th>
                  <th style={{ padding: '11px 14px' }}>CATEGORY</th>
                  <th style={{ padding: '11px 14px' }}>PAID BY</th>
                  <th style={{ padding: '11px 14px' }}>AMOUNT</th>
                  <th style={{ padding: '11px 14px' }}>DATE</th>
                  <th style={{ padding: '11px 14px', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid rgba(40, 54, 71, 0.55)' }}>
                    <td style={{ padding: '13px 14px', fontWeight: 600 }}>{item.description}</td>
                    <td style={{ padding: '13px 14px' }}>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '3px 9px', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                        borderRadius: 6, color: 'var(--text-secondary)', fontSize: 12,
                      }}>
                        {CATEGORY_ICONS[item.category]} {EXPENSE_CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </td>
                    <td style={{ padding: '13px 14px', color: 'var(--text-secondary)' }}>
                      {item.paidByName || (item.paidBy === user?.id ? 'You' : 'Member')}
                    </td>
                    <td style={{ padding: '13px 14px', fontWeight: 700, color: 'var(--orange-primary)', fontFamily: 'var(--font-mono)' }}>
                      {currSymbol}{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '13px 14px', color: 'var(--text-muted)', fontSize: 12 }}>
                      {new Date(item.createdAt || '').toLocaleDateString()}
                    </td>
                    <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleDeleteExpense(item.id)}
                        style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer', padding: 4 }}
                        title="Delete expense"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && activeTrip && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>Record Trip Expense</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Log a trip cost and select participants to split equally.
            </p>

            {error && (
              <div style={{ background: 'var(--danger-tint)', color: '#FCA5A5', padding: '10px 13px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
                  Description
                </label>
                <input
                  type="text" required className="input"
                  placeholder="e.g. Petrol Refill at Asansol NH19"
                  value={description} onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="pl-two-col" style={{ gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
                    Amount ({currSymbol})
                  </label>
                  <input
                    type="number" step="1" min="1" required className="input" placeholder="0"
                    value={amount} onChange={(e) => setAmount(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 5 }}>
                    Category
                  </label>
                  <select className="input" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
                    <option value={ExpenseCategory.FUEL}>Fuel</option>
                    <option value={ExpenseCategory.FOOD}>Food & Meals</option>
                    <option value={ExpenseCategory.ACCOMMODATION}>Night Halt / Stay</option>
                    <option value={ExpenseCategory.TOLL}>Tolls</option>
                    <option value={ExpenseCategory.PARKING}>Parking</option>
                    <option value={ExpenseCategory.TICKETS}>Entry / Tickets</option>
                    <option value={ExpenseCategory.OTHER}>Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 7 }}>
                  Split Among ({selectedSplits.length} selected)
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                  {activeTrip.members?.map((m) => {
                    const isSelected = selectedSplits.includes(m.userId);
                    return (
                      <button
                        type="button"
                        key={m.userId}
                        onClick={() => toggleSplitMember(m.userId)}
                        style={{
                          padding: '6px 11px', borderRadius: 999, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                          border: `1px solid ${isSelected ? 'var(--orange-primary)' : 'var(--border-color)'}`,
                          background: isSelected ? 'var(--orange-tint)' : 'var(--bg-secondary)',
                          color: isSelected ? 'var(--orange-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '} {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
