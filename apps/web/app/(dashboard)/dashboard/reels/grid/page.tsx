'use client';

import { Suspense } from 'react';
import { StudioReels } from '../../../../../components/studio/StudioReels';

export default function DeveloperReelsGridPage() {
  return <Suspense fallback={null}><StudioReels side="developer" /></Suspense>;
}
