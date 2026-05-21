import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { boostCreator, BoostError } from '@/api/boost';
import type { CreatorsResponse } from '@/api/creators';
import { creatorsKey } from './useCreators';
import { useT } from './useT';

export function useBoost(campaignId: string) {
  const qc = useQueryClient();
  const key = creatorsKey(campaignId);
  const t = useT();

  return useMutation({
    mutationFn: (id: string) => boostCreator(id),
    onMutate: async (id: string) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<CreatorsResponse>(key);
      qc.setQueryData<CreatorsResponse>(key, (cur) =>
        cur
          ? {
              ...cur,
              creators: cur.creators.map((c) =>
                c.id === id ? { ...c, boosted: true } : c,
              ),
            }
          : cur,
      );
      return { prev };
    },
    onError: (err, _id, ctx) => {
      const is409 = err instanceof BoostError && err.status === 409;
      if (is409) {
        // Server says it IS boosted — optimistic state matches reality.
        toast.info(t('boost.alreadyBoosted'));
        qc.invalidateQueries({ queryKey: key });
        return;
      }
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      toast.error(t('boost.error'));
    },
    onSuccess: () => {
      toast.success(t('boost.success'));
    },
  });
}
