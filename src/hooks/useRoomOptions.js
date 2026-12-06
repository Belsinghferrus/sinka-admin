import { useEffect, useState } from 'react';
import roomService from '../services/room.service.js';

export function useRoomOptions(status) {
  const [result, setResult] = useState({ rooms: [], loading: true, error: '' });
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    async function load() {
      setResult({ rooms: [], loading: true, error: '' });
      try {
        const rooms = await roomService.listOptions(status, request.signal);
        if (!request.signal.aborted) setResult({ rooms, loading: false, error: '' });
      } catch (error) {
        if (!request.signal.aborted) setResult({ rooms: [], loading: false, error: error.message || 'Could not load rooms.' });
      }
    }
    load();
    return () => request.abort();
  }, [status, revision]);

  return { ...result, retry: () => setRevision((value) => value + 1) };
}
