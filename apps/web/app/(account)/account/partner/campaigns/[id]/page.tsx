'use client';
import { use } from 'react';
import { OpportunityDetail } from '../../../../../../components/exchange/OpportunityDetail';
export default function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <OpportunityDetail who="partner" id={id} back="/account/partner" />; }
