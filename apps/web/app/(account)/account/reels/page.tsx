'use client';

import { ReelsManager } from '../../../../components/reels/ReelsManager';
import { PageTitle } from '../../../../components/account/pieces';

/** A landlord's reels: free to post, each tagged to one of their live homes. */
export default function LandlordReelsPage() {
  return (
    <div>
      <PageTitle title="Reels" note="Short videos of your homes. Free to post. Each reel is tagged to one of your live listings, so tenants can open it in one tap." />
      <ReelsManager />
    </div>
  );
}
