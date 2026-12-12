import { useEffect, useRef } from 'react';
import { getSocket } from '../socket';

// Calls `callback` when the server reports a change, every 60 seconds,
// and when the person comes back to this tab (helps on weak internet).
export default function useLiveRefresh(callback) {
  const ref = useRef(callback);
  ref.current = callback;

  useEffect(() => {
    const run = () => ref.current();
    const socket = getSocket();

    socket?.on('queue:changed', run);
    socket?.on('notification:new', run);

    const timer = setInterval(run, 60000);
    const onVisible = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      socket?.off('queue:changed', run);
      socket?.off('notification:new', run);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}