'use client';

import { Building2, House, KeyRound, UserRound } from 'lucide-react';
import { Tile } from './kit';
import { TINT } from './styles';

/** "And you are?": the page made for each kind of visitor. */
export function WhoTiles() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Tile href="/for-investors" tint={TINT.cyan} icon={<House />} title="Buying" line="Find one worth it" />
      <Tile href="/rent" tint={TINT.green} icon={<KeyRound />} title="Renting" line="Homes you can see now" />
      <Tile href="/for-agents" tint={TINT.pink} icon={<UserRound />} title="An agent" line="Your own page and clients" />
      <Tile href="/for-developers" tint={TINT.yellow} icon={<Building2 />} title="A developer" line="Show it before it’s built" />
    </div>
  );
}
