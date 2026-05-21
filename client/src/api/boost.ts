import type { Creator } from './creators';

export class BoostError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'BoostError';
  }
}

interface BoostSuccess {
  ok: true;
  creator: Creator;
}

export async function boostCreator(id: string): Promise<BoostSuccess> {
  const res = await fetch(`/api/creators/${encodeURIComponent(id)}/boost`, {
    method: 'POST',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({} as { error?: string }));
    throw new BoostError(res.status, body.error ?? 'Boost failed');
  }
  return res.json();
}
