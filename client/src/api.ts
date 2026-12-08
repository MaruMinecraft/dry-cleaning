export type Service = { id: string; name: string; price: number; durationMin: number };
export type Master = { id: string; name: string };
export type Slot = { id: string; masterId: string; start: string; busy: boolean };
export type Booking = {
  id: string; status: 'active' | 'cancelled';
  client: { name: string; phone: string }; service: Service; slot: Slot;
};

export async function api<T>(url: string, opts: RequestInit & { admin?: string } = {}): Promise<T> {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json',
      ...(opts.admin ? { 'x-admin-token': opts.admin } : {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error([data.error, ...(data.details ?? [])].filter(Boolean).join(': ') || 'Ошибка сети');
  return data as T;
}