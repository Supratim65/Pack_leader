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
} from 'lucide-react';

interface ExpensesPageProps {
  selectedTripId: string | null;
}

const CATEGORY_ICONS: Record<ExpenseCategory, React.ReactNode> = {
  [ExpenseCategory.FUEL]: <Fuel size={15} color="#F59E0B" />,
  [ExpenseCategory.FOOD]: <Utensils size={15} color="#10B981" />,
  [ExpenseCategory.ACCOMMODATION]: <Bed size={15} color="#8B5CF6" />,
  [ExpenseCategory.TOLL]: <Car size={15} color="#00E5FF" />,
  [ExpenseCategory.PARKING]: <Car size={15} color="#38BDF8" />,
  [ExpenseCategory.TICKETS]: <Ticket size={15} color="#EC4899" />,
  [ExpenseCategory.OTHER]: <Receipt size={15} color="#94A3B8" />,
};

export function ExpensesPage({ selectedTripId }: ExpensesPageProps) {
  const { user } = useAuth();
  const [trips, setTrips] = useState<ITrip[]>([]);
  const [activeTrip, setActiveTrip] = useState<ITrip | null>(null);
  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [summary, setSummary] = useState<IExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Add Expense Modal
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

  // Compute Member × Category Spending Matrix
  const memberCategoryMatrix = React.useMemo(() => {
    const map = new Map<
      string,
      { name: string; byCat: Record<string, number>; totalPaid: number }
    >();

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

    return Array.from(map.entries()).map(([userId, data]) => ({
      userId,
      ...data,
    }));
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

  const userBalance = summary?.memberBalances?.find((b) => b.userId === user?.id)?.netBalance || 0;

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', padding: '28px 24px 48px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#F8FAFC' }}>Trip Cost Breakdown & Pack Ledger</h1>
          <p style={{ color: '#94A3B8', fontSize: 14, marginTop: 4 }}>
            Track how much was spent by every member across Fuel, Food, Night Halts & Tolls, and settle balances effortlessly.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <select
            className="input"
            style={{ width: 260, background: '#111827' }}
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

          <button
            onClick={openModalWithAllMembers}
            disabled={!activeTrip}
            className="btn btn-primary"
          >
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, marginBottom: 26 }}>
        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8' }}>TOTAL TRIP COST</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#00E5FF', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
            {currSymbol}{summary?.totalTripCost?.toLocaleString('en-IN') || '0'}
          </div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 6 }}>
            {expenses.length} Total Recorded Bills
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8' }}>YOUR NET BALANCE</div>
          <div style={{
            fontSize: 32,
            fontWeight: 900,
            marginTop: 4,
            fontFamily: 'var(--font-mono)',
            color: userBalance > 0 ? '#10B981' : userBalance < 0 ? '#EF4444' : '#F8FAFC'
          }}>
            {userBalance > 0 ? `+${currSymbol}${userBalance.toFixed(0)}` : userBalance < 0 ? `-${currSymbol}${Math.abs(userBalance).toFixed(0)}` : `${currSymbol}0`}
          </div>
          <div style={{ fontSize: 12, color: userBalance > 0 ? '#10B981' : userBalance < 0 ? '#EF4444' : '#64748B', marginTop: 6, fontWeight: 600 }}>
            {userBalance > 0 ? 'You are owed by the group' : userBalance < 0 ? 'You owe to the group' : 'All settled'}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: 12, fontWeight: 700, color: '#94A3B8' }}>PER-PERSON FAIR SHARE</div>
          <div style={{ fontSize: 32, fontWeight: 900, color: '#F59E0B', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
            {currSymbol}
            {summary?.memberBalances?.length
              ? Math.round((summary.totalTripCost || 0) / summary.memberBalances.length).toLocaleString('en-IN')
              : '0'}
          </div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 6 }}>
            Average cost per traveler
          </div>
        </div>
      </div>

      {/* Member × Category Spending Matrix */}
      <div className="card" style={{ marginBottom: 26 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginBottom: 6 }}>
          Member-Wise Spending Breakdown (Who Spent How Much in Each Category)
        </h2>
        <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 16 }}>
          Clear itemized overview of every participant&apos;s contribution across categories before final settlement.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1E293B', color: '#64748B', fontWeight: 700 }}>
                <th style={{ padding: '12px 14px' }}>MEMBER</th>
                <th style={{ padding: '12px 14px' }}>⛽ FUEL</th>
                <th style={{ padding: '12px 14px' }}>🍽️ FOOD</th>
                <th style={{ padding: '12px 14px' }}>🌙 STAY / HALT</th>
                <th style={{ padding: '12px 14px' }}>🛣️ TOLLS</th>
                <th style={{ padding: '12px 14px' }}>🧾 OTHER</th>
                <th style={{ padding: '12px 14px' }}>TOTAL SPENT</th>
                <th style={{ padding: '12px 14px' }}>NET BALANCE</th>
              </tr>
            </thead>
            <tbody>
              {memberCategoryMatrix.map((row) => {
                const net = summary?.memberBalances?.find((b) => b.userId === row.userId)?.netBalance ?? 0;
                const otherTotal = (row.byCat[ExpenseCategory.OTHER] || 0) + (row.byCat[ExpenseCategory.PARKING] || 0) + (row.byCat[ExpenseCategory.TICKETS] || 0);
                return (
                  <tr key={row.userId} style={{ borderBottom: '1px solid #172033' }}>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#F8FAFC' }}>{row.name}</td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#F59E0B' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.FUEL] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#10B981' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.FOOD] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#A78BFA' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.ACCOMMODATION] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#38BDF8' }}>
                      {currSymbol}{(row.byCat[ExpenseCategory.TOLL] || 0).toFixed(0)}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', color: '#94A3B8' }}>
                      {currSymbol}{otherTotal.toFixed(0)}
                    </td>
                    <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#00E5FF' }}>
                      {currSymbol}{row.totalPaid.toFixed(0)}
                    </td>
                    <td style={{
                      padding: '12px 14px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 800,
                      color: net >= 0 ? '#10B981' : '#EF4444'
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

      {/* Optimal Settlements ("Who Owes Whom") */}
      {summary?.settlements && summary.settlements.length > 0 && (
        <div className="card" style={{ marginBottom: 26, borderColor: 'rgba(0, 229, 255, 0.3)' }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#00E5FF" />
            <span>Final Optimal Settlements (Who Pays Whom)</span>
          </h2>
          <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 16 }}>
            Greedy algorithm simplifies all expenses into the minimum number of transfers.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {summary.settlements.map((s, idx) => (
              <div
                key={idx}
                style={{
                  background: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: 10,
                  padding: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: '#EF4444', fontWeight: 700 }}>{s.fromName || s.from}</div>
                  <div style={{ fontSize: 11, color: '#64748B' }}>pays to</div>
                  <div style={{ fontSize: 13, color: '#10B981', fontWeight: 700 }}>{s.toName || s.to}</div>
                </div>

                <div style={{ fontSize: 22, fontWeight: 900, color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>
                  {currSymbol}{s.amount.toFixed(0)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expenses Itemized Log */}
      <div className="card">
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#F8FAFC', marginBottom: 16 }}>
          All Recorded Expenses ({expenses.length})
        </h2>

        {loading ? (
          <p style={{ color: '#94A3B8' }}>Loading ledger...</p>
        ) : expenses.length === 0 ? (
          <div style={{ padding: 36, textAlign: 'center', color: '#64748B' }}>
            No expenses logged for this trip yet. Click &quot;Add Expense&quot; to record a bill.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1E293B', color: '#64748B', fontWeight: 600 }}>
                  <th style={{ padding: '12px 16px' }}>DESCRIPTION</th>
                  <th style={{ padding: '12px 16px' }}>CATEGORY</th>
                  <th style={{ padding: '12px 16px' }}>PAID BY</th>
                  <th style={{ padding: '12px 16px' }}>AMOUNT</th>
                  <th style={{ padding: '12px 16px' }}>DATE</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #172033' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: '#F8FAFC' }}>
                      {item.description}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '3px 8px',
                        background: '#0F172A',
                        borderRadius: 6,
                        color: '#CBD5E1',
                        fontSize: 12
                      }}>
                        {CATEGORY_ICONS[item.category]} {EXPENSE_CATEGORY_LABELS[item.category] || item.category}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#94A3B8' }}>
                      {item.paidByName || (item.paidBy === user?.id ? 'You' : 'Pack Member')}
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 800, color: '#00E5FF', fontFamily: 'var(--font-mono)' }}>
                      {currSymbol}{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '14px 16px', color: '#64748B', fontSize: 12 }}>
                      {new Date(item.createdAt || '').toLocaleDateString()}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleDeleteExpense(item.id)}
                        style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 4 }}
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
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#F8FAFC', marginBottom: 6 }}>Record Trip Expense</h2>
            <p style={{ fontSize: 13, color: '#94A3B8', marginBottom: 20 }}>
              Add a cost to the trip ledger and choose who shares it.
            </p>

            {error && (
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleAddExpense} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Description
                </label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="e.g. Petrol Refill at Asansol NH19"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Amount ({currSymbol})
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    className="input"
                    placeholder="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                    Category
                  </label>
                  <select
                    className="input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  >
                    <option value={ExpenseCategory.FUEL}>⛽ Fuel</option>
                    <option value={ExpenseCategory.FOOD}>🍽️ Food & Meals</option>
                    <option value={ExpenseCategory.ACCOMMODATION}>🌙 Night Halt / Stay</option>
                    <option value={ExpenseCategory.TOLL}>🛣️ Tolls</option>
                    <option value={ExpenseCategory.PARKING}>🅿️ Parking</option>
                    <option value={ExpenseCategory.TICKETS}>🎟️ Entry / Tickets</option>
                    <option value={ExpenseCategory.OTHER}>🧾 Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 8 }}>
                  Split Equally Among ({selectedSplits.length} selected):
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {activeTrip.members?.map((m) => {
                    const isSelected = selectedSplits.includes(m.userId);
                    return (
                      <button
                        type="button"
                        key={m.userId}
                        onClick={() => toggleSplitMember(m.userId)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                          border: '1px solid',
                          borderColor: isSelected ? '#00E5FF' : '#334155',
                          background: isSelected ? 'rgba(0, 229, 255, 0.15)' : '#0F172A',
                          color: isSelected ? '#00E5FF' : '#94A3B8',
                          cursor: 'pointer'
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '} {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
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
