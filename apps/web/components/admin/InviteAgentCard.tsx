'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { agentsApi, type AdminAgent } from '../../lib/api/agents';
import { ApiError } from '../../lib/api/client';

const inputCls = 'mt-1 w-full rounded-xl border border-[#dadce0] px-3 py-2 text-[14px] text-[#202124] focus:border-[#1a73e8] focus:outline-none';

/** The starting text. It only asks for what verification really requires. */
function draft(agent: AdminAgent) {
  const name = agent.user?.firstName?.trim();
  const needs = agent.kind === 'COMPANY'
    ? ['Your certificate of incorporation', 'Your company registration number', 'Your physical office address']
    : ['Your national ID', 'A passport-style photo of you'];
  return {
    subject: `Finish setting up ${agent.displayName} on e-resi`,
    message: [
      `Hello${name ? ` ${name}` : ''},`,
      `Thank you for joining e-resi. ${agent.displayName} is almost ready: the last step is verification, so buyers and tenants know they are dealing with a genuine agent.`,
      `You will need:\n${needs.map((n) => `• ${n}`).join('\n')}`,
      'Once we approve your documents, your profile goes live in our agent directory, where people looking for homes can find and contact you.',
      'Sign in with the email address this was sent to. If anything is unclear, contact us at info@e-resi.com and we will help.',
      'The e-resi team',
    ].join('\n\n'),
  };
}

/** Invites an agent who signed up but never sent documents. Nothing goes out until Send is pressed. */
export function InviteAgentCard({ agent }: { agent: AdminAgent }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(() => draft(agent));
  const send = useMutation({
    mutationFn: () => agentsApi.adminInvite(agent.id, text.subject.trim(), text.message.trim()),
    onSuccess: () => {
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['admin-agent', agent.id] });
    },
  });
  const last = agent.lastInvitedAt ? new Date(agent.lastInvitedAt) : null;
  const recent = !!last && Date.now() - last.getTime() < 24 * 60 * 60 * 1000;

  return (
    <section className="rounded-3xl border border-[#dadce0] bg-white p-5">
      <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Invite to finish setup</h2>
      <p className="mt-1 text-[13px] text-[#5f6368]">
        {last
          ? `Last invited ${last.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}.${recent ? ' You can send another after 24 hours.' : ''}`
          : 'Email this agent about the documents they still need to send.'}
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => { send.reset(); setOpen(true); }}
          disabled={recent || !agent.user}
          className="mt-3 w-full cursor-pointer rounded-full bg-[#1a73e8] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:cursor-default disabled:opacity-40"
        >
          Write invitation
        </button>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="break-words text-[13px] text-[#5f6368]">To <span className="text-[#202124]">{agent.user?.email}</span></p>
          <label className="block text-[13px] text-[#5f6368]">
            Subject
            <input value={text.subject} maxLength={150} onChange={(e) => setText({ ...text, subject: e.target.value })} className={inputCls} />
          </label>
          <label className="block text-[13px] text-[#5f6368]">
            Message
            <textarea value={text.message} maxLength={3000} rows={16} onChange={(e) => setText({ ...text, message: e.target.value })} className={`${inputCls} leading-relaxed`} />
          </label>
          <p className="text-[12px] text-[#5f6368]">A “Finish setting up” button to their verification page is added below the message.</p>
          {send.isError && (
            <p className="rounded-xl bg-[#fce8e6] px-3 py-2 text-[13px] text-[#c5221f]">
              {send.error instanceof ApiError ? send.error.message : 'The email could not be sent'}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => send.mutate()}
              disabled={send.isPending || !text.subject.trim() || !text.message.trim()}
              className="flex-1 cursor-pointer rounded-full bg-[#1a73e8] px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-40"
            >
              {send.isPending ? 'Sending…' : 'Send email'}
            </button>
            <button type="button" onClick={() => setOpen(false)} disabled={send.isPending} className="cursor-pointer rounded-full border border-[#dadce0] px-4 py-2 text-[14px] text-[#202124] hover:bg-[#f1f3f4]">
              Cancel
            </button>
          </div>
        </div>
      )}
      {send.isSuccess && <p className="mt-3 text-[13px] text-[#188038]">Sent to {send.data.sentTo}</p>}
    </section>
  );
}
