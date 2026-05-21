import { useQuery } from '@tanstack/react-query';
import { fetchCreators } from '@/api/creators';

export const creatorsKey = (campaignId: string) => ['creators', campaignId] as const;

export function useCreators(campaignId: string) {
  return useQuery({
    queryKey: creatorsKey(campaignId),
    queryFn: () => fetchCreators(campaignId),
    staleTime: 30_000,
  });
}
