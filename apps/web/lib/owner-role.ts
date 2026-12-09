/**
 * What to call a listing's owner. A listing e-resi runs for an agency, agent
 * or landlord arrives in the developer slot, with `ownerKind` saying which,
 * so pages say "Agency" rather than wrongly calling them the developer.
 */
export type OwnerKind = 'DEVELOPER' | 'AGENCY' | 'AGENT' | 'LANDLORD';

export function ownerLabel(d: { ownerKind?: string | null } | null | undefined) {
  switch (d?.ownerKind) {
    case 'AGENCY': return { title: 'Agency', by: 'Marketed by', seller: 'Agency selling this property', chat: 'Chat with the agency', agentSide: true };
    case 'AGENT': return { title: 'Agent', by: 'Marketed by', seller: 'Agent selling this property', chat: 'Chat with agent', agentSide: true };
    case 'LANDLORD': return { title: 'Owner', by: 'Owned by', seller: 'Owner', chat: 'Chat with the owner', agentSide: false };
    default: return { title: 'Developer', by: 'Developed by', seller: 'Developer', chat: 'Chat with developer', agentSide: false };
  }
}
