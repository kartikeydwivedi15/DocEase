import { useEffect, useState } from 'react';
const BASE = import.meta.env.VITE_API_URL || '';
export const session = () => JSON.parse(localStorage.getItem('docease') || 'null');

export async function api(path, method = 'GET', body) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session()?.token || ''}` },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && session()) { localStorage.removeItem('docease'); location.href = '/login'; }
  if (!res.ok) throw new Error(data.message || 'Cannot reach the server');
  return data;
}

export function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const reload = () => api(path).then(d => { setData(d); setError(''); }).catch(e => setError(e.message));
  useEffect(() => { reload(); }, [path]);
  return { data, error, reload };
}
