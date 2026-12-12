import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ResourceManager from '../components/ResourceManager';

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
const yesNo = (v) => (v ? 'Yes' : 'No');

const TABS = {
  centers: {
    label: '🏢 Centers',
    props: {
      title: 'Center',
      endpoint: '/centers',
      fields: [
        { key: 'name', label: 'Center name', required: true },
        { key: 'district', label: 'District', required: true },
        { key: 'taluka', label: 'Taluka' },
        { key: 'address', label: 'Address' },
        { key: 'dailyCapacity', label: 'Daily capacity (farmers)', type: 'number', default: 100 },
        { key: 'active', label: 'Active', type: 'checkbox' },
      ],
      columns: [
        { label: 'Name', render: (r) => r.name },
        { label: 'District', render: (r) => r.district },
        { label: 'Taluka', render: (r) => r.taluka || '-' },
        { label: 'Capacity/day', render: (r) => r.dailyCapacity },
        { label: 'Active', render: (r) => yesNo(r.active) },
      ],
    },
  },

  crops: {
    label: '🌾 Crops',
    props: {
      title: 'Crop',
      endpoint: '/crops',
      fields: [
        { key: 'name', label: 'Crop name (English)', required: true },
        { key: 'nameMr', label: 'Name in Marathi' },
        { key: 'nameHi', label: 'Name in Hindi' },
        { key: 'msp', label: 'MSP (Rs per quintal)', type: 'number', required: true },
        { key: 'season', label: 'Season', choices: ['kharif', 'rabi', 'zaid'] },
        { key: 'active', label: 'Active', type: 'checkbox' },
      ],
      columns: [
        { label: 'Crop', render: (r) => r.name },
        { label: 'Marathi', render: (r) => r.nameMr || '-' },
        { label: 'Hindi', render: (r) => r.nameHi || '-' },
        { label: 'MSP (Rs/qtl)', render: (r) => r.msp },
        { label: 'Season', render: (r) => r.season || '-' },
        { label: 'Active', render: (r) => yesNo(r.active) },
      ],
    },
  },

  schedules: {
    label: '📅 Schedules',
    props: {
      title: 'Schedule',
      endpoint: '/schedules',
      fields: [
        { key: 'center', label: 'Center', source: '/centers', optionLabel: 'name', required: true },
        { key: 'crop', label: 'Crop', source: '/crops', optionLabel: 'name', required: true },
        { key: 'startDate', label: 'Start date', type: 'date', required: true },
        { key: 'endDate', label: 'End date', type: 'date', required: true },
        { key: 'dailyCapacity', label: 'Farmers per day', type: 'number', required: true },
        { key: 'note', label: 'Note for farmers' },
      ],
      columns: [
        { label: 'Center', render: (r) => r.center?.name || '-' },
        { label: 'Crop', render: (r) => r.crop?.name || '-' },
        { label: 'From', render: (r) => fmtDate(r.startDate) },
        { label: 'To', render: (r) => fmtDate(r.endDate) },
        { label: 'Per day', render: (r) => r.dailyCapacity },
        { label: 'Note', render: (r) => r.note || '-' },
      ],
    },
  },

  officers: {
    label: '👮 Officers',
    props: {
      title: 'Officer',
      endpoint: '/admin/officers',
      canEdit: false,
      fields: [
        { key: 'name', label: 'Officer name', required: true },
        { key: 'email', label: 'Email', type: 'email', required: true },
        { key: 'password', label: 'Password (min 6)', type: 'password', required: true, minLength: 6, createOnly: true },
        { key: 'center', label: 'Center', source: '/centers', optionLabel: 'name', required: true },
      ],
      columns: [
        { label: 'Name', render: (r) => r.name },
        { label: 'Email', render: (r) => r.email },
        { label: 'Center', render: (r) => r.center?.name || '-' },
      ],
    },
  },
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('centers');
  const current = TABS[tab];

  return (
    <div className="mx-auto min-h-screen max-w-5xl p-4">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-green-800">🌾 Admin: {user.name}</h1>
        <button onClick={logout} className="rounded-lg border-2 border-red-600 px-4 py-2 font-bold text-red-600">
          Logout
        </button>
      </header>

      <nav className="mb-6 flex flex-wrap gap-2">
        {Object.entries(TABS).map(([key, t]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`h-12 rounded-lg px-5 text-lg font-bold ${
              tab === key ? 'bg-green-700 text-white' : 'bg-white text-green-800 shadow'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* key forces a fresh form/list when switching tabs */}
      <ResourceManager key={tab} {...current.props} />
    </div>
  );
}