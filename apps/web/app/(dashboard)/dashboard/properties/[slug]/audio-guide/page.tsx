'use client';

import { use } from 'react';
import { PropertySubpage } from '../../../../../../components/dashboard/PropertySubpage';
import { AudioGuideManager } from '../../../../../../components/audio-guide/AudioGuideManager';
import { tr } from '../../../../../../lib/i18n';

export default function PropertyAudioGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <PropertySubpage slug={slug} title={tr('Smart audio guide')} description={tr('A spoken guide that walks visitors through your listing.')}>
      {(p) => <AudioGuideManager slug={p.slug} />}
    </PropertySubpage>
  );
}
