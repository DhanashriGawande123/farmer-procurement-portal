import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DobInput, { dobToIso } from '../components/DobInput';
import useLiveRefresh from '../hooks/useLiveRefresh';

const input = 'h-12 w-full rounded-lg border-2 border-green-700 bg-white px-3 text-lg';

const LABEL = {
  booked: 'Booked',
  arrived: 'Arrived',
  quality_checked: 'Quality checked',
  weighed: 'Weighed',
  payment_initiated: 'Payment started',
  paid: 'Paid',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

const BADGE = {
  booked: 'bg-blue-100 text-blue-800',
  arrived: 'bg-yellow-100 text-yellow-800',
  quality_checked: 'bg-yellow-100 text-yellow-800',
  weighed: 'bg-orange-100 text-orange-800',
  payment_initiated: 'bg-purple-100 text-purple-800',
  paid: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-200 text-gray-600',
};

const money = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

function WalkIn({ onDone }) {
  const [schedules, setSchedules] = useState([]);
  const [form, setForm] = useState({ email: '', name: '', village: '', schedule: '', quantity: '' });
  const [dob, setDob] = useState({ d: '', m: '', y: '' });
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/officer/schedules')
      .then(({ data }) => setSchedules(data.items))
      .catch(() => setError('Could not load schedules'));
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/officer/walkin', {
        ...form,
        quantity: Number(form.quantity),
        dob: dobToIso(dob) || undefined,
      });
      setResult(data);
      onDone();
    } catch (err) {
      setError(err.response?.data?.message || 'Network error');
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <div className="mb-6 rounded-xl bg-green-50 p-4 text-center shadow">
        <p className="text-lg">{result.farmerName} - turn number</p>
        <p className="text-7xl font-extrabold text-green-700">{result.booking.tokenNumber}</p>
        <button
          onClick={() => {
            setResult(null);
            setForm({ email: '', name: '', village: '', schedule: '', quantity: '' });
            setDob({ d: '', m: '', y: '' });
          }}
          className="mt-3 h-12 rounded-lg bg-green-700 px-6 text-lg font-bold text-white"
        >
          Add another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mb-6 rounded-xl bg-white p-4 shadow">
      <h2 className="mb-1 text-xl font-bold text-green-800">Walk-in farmer (books today)</h2>
      <p className="mb-3 text-sm text-gray-600">
        If the farmer is already registered, only the email, crop and quantity are needed.
      </p>

      {schedules.length === 0 && (
        <p className="mb-3 rounded-lg bg-yellow-100 p-3">No procurement schedule is running today at your center.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold">Farmer email</label>
          <input className={input} type="email" required value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold">Crop / schedule</label>
          <select className={input} required value={form.schedule} onChange={set('schedule')}>
            <option value="">Select...</option>
            {schedules.map((s) => (
              <option key={s._id} value={s._id}>{s.crop?.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold">Quantity (quintals)</label>
          <input
            className={input}
            type="number"
            min="0"
            required
            value={form.quantity}
            onChange={set('quantity')}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold">Name (new farmer only)</label>
          <input className={input} value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold">Village (new farmer only)</label>
          <input className={input} value={form.village} onChange={set('village')} />
        </div>
      </div>

      <div className="mt-3">
        <DobInput value={dob} onChange={setDob} />
        <p className="mt-1 text-xs text-gray-500">Date of birth is needed only for a new farmer.</p>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}

      <button
        disabled={busy}
        className="mt-4 h-12 rounded-lg bg-green-700 px-6 text-lg font-bold text-white disabled:opacity-60"
      >
        {busy ? 'Booking...' : 'Book today'}
      </button>
    </form>
  );
}

export default function OfficerDashboard() {
  const { user, logout } = useAuth();
  const [date, setDate] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showWalkin, setShowWalkin] = useState(false);
  const [panel, setPanel] = useState(null); // { id, type: 'reject' | 'weigh', value }
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (d) => {
    try {
      const { data } = await api.get('/officer/queue', { params: d ? { date: d } : {} });
      setItems(data.items);
      setDate((cur) => cur || data.date);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load the queue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  // Refreshes the queue when the server reports a change, every 60 seconds,
  // and when the officer returns to this tab
  useLiveRefresh(() => load(date));

  const update = async (b, body) => {
    setBusyId(b._id);
    setError('');
    try {
      await api.patch(`/officer/bookings/${b._id}/status`, body);
      setPanel(null);
      await load(date);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update');
    } finally {
      setBusyId(null);
    }
  };

  const count = (fn) => items.filter(fn).length;
  const summary = [
    { label: 'Total', value: items.filter((b) => b.status !== 'cancelled').length },
    { label: 'Waiting', value: count((b) => b.status === 'booked') },
    {
      label: 'In progress',
      value: count((b) => ['arrived', 'quality_checked', 'weighed', 'payment_initiated'].includes(b.status)),
    },
    { label: 'Paid', value: count((b) => b.status === 'paid') },
    { label: 'Rejected', value: count((b) => b.status === 'rejected') },
  ];

  const btn = 'h-12 flex-1 rounded-lg text-lg font-bold text-white disabled:opacity-60';

  const actions = (b) => {
    const busy = busyId === b._id;

    if (panel?.id === b._id && panel.type === 'reject') {
      return (
        <div className="mt-3">
          <input
            className={input}
            placeholder="Reason (for example: moisture too high)"
            value={panel.value}
            onChange={(e) => setPanel({ ...panel, value: e.target.value })}
          />
          <div className="mt-2 flex gap-2">
            <button
              disabled={busy}
              className={`${btn} bg-red-600`}
              onClick={() => update(b, { status: 'rejected', rejectionReason: panel.value })}
            >
              Confirm reject
            </button>
            <button onClick={() => setPanel(null)} className="h-12 rounded-lg border-2 border-gray-400 px-4 font-bold text-gray-600">
              Cancel
            </button>
          </div>
        </div>
      );
    }

    if (panel?.id === b._id && panel.type === 'weigh') {
      const w = Number(panel.value);
      return (
        <div className="mt-3">
          <input
            className={input}
            type="number"
            min="0"
            placeholder="Final weight (quintals)"
            value={panel.value}
            onChange={(e) => setPanel({ ...panel, value: e.target.value })}
          />
          {w > 0 && (
            <p className="mt-1 font-semibold text-green-800">
              Amount: {money(Math.round(w * b.crop.msp * 100) / 100)} (MSP ₹{b.crop.msp})
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <button
              disabled={busy}
              className={`${btn} bg-green-700`}
              onClick={() => update(b, { status: 'weighed', finalWeight: panel.value })}
            >
              Save weight
            </button>
            <button onClick={() => setPanel(null)} className="h-12 rounded-lg border-2 border-gray-400 px-4 font-bold text-gray-600">
              Cancel
            </button>
          </div>
        </div>
      );
    }

    switch (b.status) {
      case 'booked':
        return (
          <button disabled={busy} className={`${btn} mt-3 w-full bg-green-700`} onClick={() => update(b, { status: 'arrived' })}>
            🚚 Mark arrived
          </button>
        );
      case 'arrived':
        return (
          <div className="mt-3 flex gap-2">
            <button disabled={busy} className={`${btn} bg-green-700`} onClick={() => update(b, { status: 'quality_checked' })}>
              ✅ Quality OK
            </button>
            <button disabled={busy} className={`${btn} bg-red-600`} onClick={() => setPanel({ id: b._id, type: 'reject', value: '' })}>
              ❌ Reject
            </button>
          </div>
        );
      case 'quality_checked':
        return (
          <button className={`${btn} mt-3 w-full bg-green-700`} onClick={() => setPanel({ id: b._id, type: 'weigh', value: '' })}>
            ⚖️ Enter weight
          </button>
        );
      case 'weighed':
        return (
          <button disabled={busy} className={`${btn} mt-3 w-full bg-purple-700`} onClick={() => update(b, { status: 'payment_initiated' })}>
            💳 Start payment {b.amount ? `(${money(b.amount)})` : ''}
          </button>
        );
      case 'payment_initiated':
        return (
          <button disabled={busy} className={`${btn} mt-3 w-full bg-green-700`} onClick={() => update(b, { status: 'paid' })}>
            ✅ Mark paid
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-green-800">👮 Officer: {user.name}</h1>
        <button onClick={logout} className="rounded-lg border-2 border-red-600 px-4 py-2 font-bold text-red-600">
          Logout
        </button>
      </header>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm font-semibold">Date</label>
          <input className={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <button onClick={() => load(date)} className="h-12 rounded-lg border-2 border-green-700 px-5 text-lg font-bold text-green-800">
          🔄 Refresh
        </button>
        <button
          onClick={() => setShowWalkin((v) => !v)}
          className="h-12 rounded-lg bg-green-700 px-5 text-lg font-bold text-white"
        >
          {showWalkin ? 'Close' : '➕ Walk-in farmer'}
        </button>
      </div>

      {showWalkin && <WalkIn onDone={() => load(date)} />}

      <div className="mb-4 grid grid-cols-5 gap-2 text-center">
        {summary.map((s) => (
          <div key={s.label} className="rounded-lg bg-white p-2 shadow">
            <p className="text-2xl font-extrabold text-green-700">{s.value}</p>
            <p className="text-xs text-gray-600">{s.label}</p>
          </div>
        ))}
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}
      {loading && <p className="text-lg">Loading...</p>}
      {!loading && items.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-lg shadow">No bookings for this date.</p>
      )}

      <div className="flex flex-col gap-3">
        {items.map((b) => (
          <div key={b._id} className="rounded-xl bg-white p-4 shadow">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xl font-bold">{b.farmer?.name || '-'}</p>
                <p className="text-gray-600">
                  🏡 {b.farmer?.village || '-'} · ✉️ {b.farmer?.email}
                </p>
                <p className="mt-1">
                  🌾 {b.crop?.name} · ⚖️ {b.quantity} qtl (est.)
                </p>
                {b.finalWeight && (
                  <p className="font-semibold">
                    Final: {b.finalWeight} qtl · {money(b.amount)}
                  </p>
                )}
                {b.status === 'rejected' && b.rejectionReason && (
                  <p className="text-red-700">Reason: {b.rejectionReason}</p>
                )}
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">Token</p>
                <p className="text-4xl font-extrabold text-green-700">{b.tokenNumber}</p>
              </div>
            </div>

            <span className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-bold ${BADGE[b.status]}`}>
              {LABEL[b.status]}
            </span>

            {actions(b)}
          </div>
        ))}
      </div>
    </div>
  );
}