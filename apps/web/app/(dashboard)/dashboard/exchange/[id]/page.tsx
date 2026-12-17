'use client';
import { Suspense, use } from 'react';
import { CampaignDetail } from '../../../../../components/exchange/CampaignDetail';
export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); return <Suspense><CampaignDetail id={id} /></Suspense>; }
