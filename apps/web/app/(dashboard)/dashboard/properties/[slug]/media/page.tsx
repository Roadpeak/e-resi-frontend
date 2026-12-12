'use client';

import { use } from 'react';
import { PropertySubpage } from '../../../../../../components/dashboard/PropertySubpage';
import { PropertyMediaManager } from '../../../../../../components/dashboard/PropertyMediaManager';
import { tr } from '../../../../../../lib/i18n';

export default function PropertyMediaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <PropertySubpage slug={slug} title={tr('Media')} description={tr('Gallery images, logo and the videos behind your tours.')}>
      {(p) => <PropertyMediaManager slug={p.slug} heroImageUrl={p.heroImageUrl} heroVideoUrl={p.heroVideoUrl} />}
    </PropertySubpage>
  );
}
