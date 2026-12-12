import { SPECIALTY_LABELS, type Agent } from '../../lib/api/agents';
import { PersonCard } from '../social/PersonCard';
import { roleOf } from './agent-contact';

/** An agent in a list. */
export function AgentPost({ agent: a }: { agent: Agent }) {
  const show = a.showcase;
  const facts = [
    [show?.forSale, 'for sale'], [show?.forRent, 'to rent'], [show?.reels, show?.reels === 1 ? 'reel' : 'reels'],
    [a.dealsCompleted, a.dealsCompleted === 1 ? 'home closed' : 'homes closed'],
  ].filter(([n]) => !!n).slice(0, 3) as [number, string][];
  return (
    <PersonCard href={`/agents/${a.id}`} name={a.displayName} image={a.logoUrl ?? a.photoUrl} verified={!a.badgeRemovedAt} facts={facts} reels={!!show?.reels}
      meta={[roleOf(a), a.serviceAreas.slice(0, 2).join(', ') || a.location].filter(Boolean).join(' · ')}
      about={a.bio?.trim() || a.specialties.map((s) => SPECIALTY_LABELS[s]).join(', ')}
      rating={{ average: a.ratingAverage, count: a.ratingCount }} />
  );
}
