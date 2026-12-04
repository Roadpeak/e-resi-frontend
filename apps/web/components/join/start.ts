/**
 * What an agent typed on the "For agents" pages, kept in this tab so the
 * sign-up form can start with it filled in. Never put in a web address.
 */
export interface AgentStart { name?: string; kind?: 'INDIVIDUAL' | 'COMPANY' }

const KEY = 'eresi:agent-start';

export function readAgentStart(): AgentStart {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    return {
      name: typeof v.name === 'string' ? v.name.slice(0, 60) : undefined,
      kind: v.kind === 'COMPANY' || v.kind === 'INDIVIDUAL' ? v.kind : undefined,
    };
  } catch { return {}; }
}

export function writeAgentStart(v: AgentStart) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...readAgentStart(), ...v })); } catch { /* private mode */ }
}

/** "Amina Homes" as the front of a web address. */
export const toAddress = (name: string, fallback: string) =>
  name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28).replace(/-+$/, '') || fallback;
