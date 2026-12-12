const STEPS = ['booked', 'arrived', 'quality_checked', 'weighed', 'payment_initiated', 'paid'];
const ICONS = ['📝', '🚚', '🔍', '⚖️', '💳', '✅'];

// Green = done, yellow = current, grey = pending
export default function StatusTracker({ status }) {
  const current = STEPS.indexOf(status);

  return (
    <div className="flex items-center">
      {STEPS.map((s, i) => {
        const done = i < current;
        const now = i === current;
        const color = done
          ? 'bg-green-600 text-white'
          : now
          ? 'bg-yellow-400 ring-4 ring-yellow-200'
          : 'bg-gray-200 text-gray-400';

        return (
          <div key={s} className="flex flex-1 items-center last:flex-none">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg ${color}`}>
              {done ? '✓' : ICONS[i]}
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-1 flex-1 ${done ? 'bg-green-600' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}