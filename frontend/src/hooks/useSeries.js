import useSWR from 'swr';
import { api } from '../utils/api';

export function useSeries(page = 1, limit = 20, search = '', type = '') {
  const url = `/admin/series?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}&type=${encodeURIComponent(type)}`;
  
  const { data, error, isLoading, mutate } = useSWR(url, () => api.get(url));

  return {
    series: data?.data || [],
    pagination: data?.pagination || {},
    isLoading,
    error,
    mutate
  };
}
