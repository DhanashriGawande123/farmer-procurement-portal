import { useEffect, useState } from 'react';
import api from '../api/axios';

const input = 'h-12 w-full rounded-lg border-2 border-green-700 bg-white px-3 text-lg';

const emptyForm = (fields) =>
  Object.fromEntries(fields.map((f) => [f.key, f.type === 'checkbox' ? true : f.default ?? '']));

export default function ResourceManager({ title, endpoint, fields, columns, canEdit = true }) {
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({});
  const [form, setForm] = useState(emptyForm(fields));
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await api.get(endpoint);
    setItems(data.items);
  };

  useEffect(() => {
    load().catch(() => setError('Could not load data'));
    fields
      .filter((f) => f.source)
      .forEach(async (f) => {
        const { data } = await api.get(f.source);
        setOptions((o) => ({ ...o, [f.key]: data.items }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const reset = () => {
    setForm(emptyForm(fields));
    setEditingId(null);
    setError('');
  };

  const startEdit = (item) => {
    const f = {};
    fields.forEach((fd) => {
      let v = item[fd.key];
      if (v && typeof v === 'object' && v._id) v = v._id;
      if (fd.type === 'date' && v) v = String(v).slice(0, 10);
      f[fd.key] = v ?? (fd.type === 'checkbox' ? true : '');
    });
    setForm(f);
    setEditingId(item._id);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');

    const payload = {};
    fields.forEach((f) => {
      if (editingId && f.createOnly) return;
      const v = form[f.key];
      if (f.type === 'number') payload[f.key] = v === '' ? undefined : Number(v);
      else payload[f.key] = v;
    });

    try {
      if (editingId) await api.put(`${endpoint}/${editingId}`, payload);
      else await api.post(endpoint, payload);
      await load();
      reset();
    } catch (err) {
      setError(err.response?.data?.message || 'Network error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm('Delete this item?')) return;
    try {
      await api.delete(`${endpoint}/${item._id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete');
    }
  };

  const renderField = (f) => {
    const value = form[f.key];
    const set = (v) => setForm({ ...form, [f.key]: v });

    if (f.type === 'checkbox') {
      return (
        <label className="flex h-12 items-center gap-3 text-lg">
          <input
            type="checkbox"
            className="h-6 w-6"
            checked={!!value}
            onChange={(e) => set(e.target.checked)}
          />
          {f.label}
        </label>
      );
    }

    return (
      <div>
        <label className="mb-1 block text-sm font-semibold">{f.label}</label>
        {f.source || f.choices ? (
          <select className={input} value={value} onChange={(e) => set(e.target.value)} required={f.required}>
            <option value="">Select...</option>
            {f.choices
              ? f.choices.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))
              : (options[f.key] || []).map((o) => (
                  <option key={o._id} value={o._id}>{o[f.optionLabel || 'name']}</option>
                ))}
          </select>
        ) : (
          <input
            className={input}
            type={f.type || 'text'}
            value={value}
            required={f.required}
            minLength={f.minLength}
            onChange={(e) => set(e.target.value)}
          />
        )}
      </div>
    );
  };

  return (
    <div>
      <form onSubmit={submit} className="mb-6 rounded-xl bg-white p-4 shadow">
        <h2 className="mb-3 text-xl font-bold text-green-800">
          {editingId ? `Edit ${title}` : `Add ${title}`}
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {fields
            .filter((f) => !(editingId && f.createOnly))
            .map((f) => (
              <div key={f.key}>{renderField(f)}</div>
            ))}
        </div>

        {error && <p className="mt-3 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}

        <div className="mt-4 flex gap-3">
          <button
            disabled={busy}
            className="h-12 rounded-lg bg-green-700 px-6 text-lg font-bold text-white disabled:opacity-60"
          >
            {busy ? 'Saving...' : editingId ? 'Update' : 'Add'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="h-12 rounded-lg border-2 border-gray-400 px-6 text-lg font-bold text-gray-600"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl bg-white shadow">
        <table className="w-full text-left">
          <thead className="bg-green-100 text-green-900">
            <tr>
              {columns.map((c) => (
                <th key={c.label} className="whitespace-nowrap px-4 py-3">{c.label}</th>
              ))}
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-6 text-center text-gray-500">
                  Nothing added yet
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item._id} className="border-t">
                {columns.map((c) => (
                  <td key={c.label} className="whitespace-nowrap px-4 py-3">{c.render(item)}</td>
                ))}
                <td className="whitespace-nowrap px-4 py-3">
                  {canEdit && (
                    <button onClick={() => startEdit(item)} className="mr-4 font-semibold text-green-800 underline">
                      Edit
                    </button>
                  )}
                  <button onClick={() => remove(item)} className="font-semibold text-red-600 underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}