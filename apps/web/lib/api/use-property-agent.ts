import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { agentsApi } from './agents';
import { propertiesApi } from './properties';
import { getReferral } from '../analytics/referral';

/**
 * The agent whose link brought this visitor, if they handle this property.
 *
 * A browser remembers an agent's link for a month. Without the check, that
 * agent would be presented as "your agent" on every other property too.
 */
export function usePropertyAgent(slug: string) {
  // Read after mount: localStorage does not exist for the server render.
  const [agentId, setAgentId] = useState<string | null>(null);
  useEffect(() => { setAgentId(getReferral()); }, [slug]);

  const { data } = useQuery({
    queryKey: ['property-agent', slug, agentId],
    queryFn: async () => {
      const { handles } = await propertiesApi.handledBy(slug, agentId as string);
      return handles ? agentsApi.get(agentId as string) : null;
    },
    enabled: !!agentId,
    retry: false,
    staleTime: 10 * 60 * 1000,
  });
  return data ?? null;
}
