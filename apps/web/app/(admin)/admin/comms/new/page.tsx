'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { commsApi, type Campaign } from '../../../../../lib/api/comms';
import { Composer } from '../../../../../components/admin/comms/Composer';
import { Loading } from '../../../../../components/admin/ui';

/** A fresh email: blank, from ?template=, or a copy of an earlier one (?copy=). */
export default function NewEmail() {
  const [p, setP] = useState<{ template: string | null; copy: string | null } | null>(null);
  useEffect(() => { const s = new URLSearchParams(window.location.search); setP({ template: s.get('template'), copy: s.get('copy') }); }, []);
  const { data: copy, isLoading } = useQuery({ queryKey: ['comms', 'campaign', p?.copy], queryFn: () => commsApi.campaign(p!.copy!), enabled: !!p?.copy });
  if (!p || (p.copy && isLoading)) return <Loading />;
  const base: Campaign | undefined = copy ? { ...copy, id: '', status: 'DRAFT', name: `${copy.name} (again)`, scheduledAt: null } : undefined;
  return <Composer key={p.template ?? p.copy ?? 'blank'} templateId={p.template} seed={base} />;
}
