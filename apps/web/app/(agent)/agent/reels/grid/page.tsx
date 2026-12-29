'use client';

import { Suspense } from 'react';
import { StudioReels } from '../../../../../components/studio/StudioReels';

export default function AgentReelsGridPage() {
  return <Suspense fallback={null}><StudioReels side="agent" /></Suspense>;
}
