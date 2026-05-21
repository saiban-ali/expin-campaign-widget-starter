export type PostStatus = 'pending' | 'live' | 'completed';

export interface Creator {
  id: string;
  name: string;
  handle: string;
  postStatus: PostStatus;
  views: number;
  conversions: number;
  conversionRate: number;
  boosted: boolean;
}

export interface CreatorsResponse {
  campaignId: string;
  creators: Creator[];
}

export interface CreatorPatch {
  creatorId: string;
  views: number;
  conversions: number;
  conversionRate: number;
}

export async function fetchCreators(campaignId: string): Promise<CreatorsResponse> {
  const res = await fetch(`/api/creators?campaignId=${encodeURIComponent(campaignId)}`);
  if (!res.ok) throw new Error(`Failed to load creators (${res.status})`);
  return res.json();
}
