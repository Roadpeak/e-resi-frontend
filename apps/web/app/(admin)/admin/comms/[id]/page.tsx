'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { commsApi } from '../../../../../lib/api/comms';
import { Composer } from '../../../../../components/admin/comms/Composer';
import { Report } from '../../../../../components/admin/comms/Report';
import { Empty, Loading } from '../../../../../components/admin/ui';

export default function AdminEmail() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ['comms', 'campaign', id], queryFn: () => commsApi.campaign(id),
    refetchInterval: (q) => (q.state.data?.status === 'SENDING' ? 3000 : 30_000),
  });
  if (isLoading) return <Loading />;
  if (!data) return <Empty>This email could not be found.</Empty>;
  return data.status === 'DRAFT' || data.status === 'SCHEDULED' ? <Composer key={data.id} campaign={data} /> : <Report c={data} />;
}
