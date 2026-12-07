import { useCallback } from 'react';
import roomService from '../services/room.service.js';
import useListQuery from './useListQuery.js';

export function useRoomOptions(status) {
  const load = useCallback((_page, signal) => roomService.listOptions(status, signal), [status]);
  const { data, pending, error, refresh } = useListQuery(load);

  return {
    rooms: pending || error ? [] : data ?? [],
    loading: pending,
    error: error ? error.message || 'Could not load rooms.' : '',
    retry: refresh,
  };
}
