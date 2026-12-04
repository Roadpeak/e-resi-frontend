'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MessagesSquare } from 'lucide-react';
import { avatarImage } from '../../lib/media/cdn';
import { PosterAvatar } from '../social/actions';
import {
  chatApi, getChatSocket, type ChatMessage, type Conversation,
} from '../../lib/api/chat';
import { cn } from '../../lib/utils';
import { ChatThread } from './ChatThread';
import { tr } from '../../lib/i18n';

function timeAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

const pictureOf = (c: Conversation) =>
  c.otherParty.agentProfile?.logoUrl ?? c.otherParty.agentProfile?.photoUrl ?? c.otherParty.developerProfile?.logoUrl ?? null;

/**
 * Conversation list + active thread. `perspective` controls how the other
 * side is labelled (developer sees customers; customers see companies).
 */
export function ChatInbox({
  perspective,
  initialConversationId,
}: {
  perspective: 'developer' | 'customer';
  initialConversationId?: string | null;
}) {
  // The viewer's own identity is no longer needed here: the API resolves
  // which party is "the other one" and returns it as otherParty.
  const queryClient = useQueryClient();
  const { data: conversations, isLoading } = useQuery({
    queryKey: ['chat', 'conversations'],
    queryFn: () => chatApi.list(),
    refetchInterval: 30_000,
  });

  const [activeId, setActiveId] = useState<string | null>(initialConversationId ?? null);
  const active = useMemo(
    () => (conversations ?? []).find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  );

  // Default to the first conversation where the list and thread sit side by
  // side. On phones that would reopen it every time someone went back.
  useEffect(() => {
    if (!activeId && window.matchMedia('(min-width: 1024px)').matches && (conversations ?? []).length > 0) {
      setActiveId(conversations![0].id);
    }
  }, [conversations, activeId]);

  // refresh the list when any new message lands
  useEffect(() => {
    const socket = getChatSocket();
    const onNew = (_msg: ChatMessage) => {
      queryClient.invalidateQueries({ queryKey: ['chat'] });
    };
    socket?.on('message:new', onNew);
    return () => {
      socket?.off('message:new', onNew);
    };
  }, [queryClient]);

  /**
   * Who the thread is with, from the signed-in user's side.
   *
   * The API resolves which party that is, so this no longer infers it from
   * the viewer's role — with agents in the mix, "the other one is the
   * developer" stopped being true. A company or trading name wins over a
   * personal one where there is one.
   */
  function labelFor(c: Conversation): { name: string; sub: string } {
    const other = c.otherParty;
    const name =
      other.agentProfile?.displayName
      ?? other.developerProfile?.companyName
      ?? `${other.firstName} ${other.lastName}`;
    return {
      name,
      sub: [other.role?.toLowerCase(), c.subject].filter(Boolean).join(' · '),
    };
  }

  if (isLoading) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 size={24} className="animate-spin text-[#80868b]" />
      </div>
    );
  }

  if ((conversations ?? []).length === 0) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-3xl border border-[#dadce0] bg-white p-8 text-center">
        <MessagesSquare size={24} className="text-[#dadce0]" />
        <p className="max-w-sm text-[15px] leading-relaxed text-[#5f6368]">
          {perspective === 'developer'
            ? tr('No conversations yet — buyers and tenants can message you from any of your listings.')
            : tr('No conversations yet — open any property or rental and tap “Chat with developer”.')}
        </p>
      </div>
    );
  }

  return (
    <div className={cn('grid min-h-[360px] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-3xl border border-[#dadce0] bg-white lg:grid-cols-[320px_1fr]', perspective === 'customer' ? 'h-[calc(100dvh-19.5rem)] lg:h-[calc(100dvh-12.5rem)]' : 'h-[calc(100dvh-12.75rem)] lg:h-[calc(100dvh-14rem)]')}>
      {/* list */}
      <div className={cn('min-h-0 overflow-y-auto border-r border-[#f1f3f4]', active && 'hidden lg:block')}>
        {(conversations ?? []).map((c) => {
          const { name, sub } = labelFor(c);
          const unread = c.unreadCount ?? 0;
          return (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={cn(
                'flex w-full items-center gap-3 border-b border-[#f1f3f4] px-4 py-3.5 text-left transition-colors cursor-pointer',
                c.id === activeId ? 'bg-[#e8f0fe]' : 'hover:bg-[#f8f9fa]',
              )}
            >
              <PosterAvatar name={name} imageUrl={avatarImage(pictureOf(c), 44)} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn('truncate text-[15px] text-[#202124]', unread > 0 && 'font-semibold')}>{name}</span>
                  <span className="shrink-0 text-[11px] text-[#80868b]">{timeAgo(c.lastMessageAt)}</span>
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className={cn('truncate text-[13px]', unread > 0 ? 'font-medium text-[#202124]' : 'text-[#5f6368]')}>
                    {c.lastMessage?.body ?? tr(sub)}
                  </span>
                  {unread > 0 && (
                    <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#1a73e8] px-1.5 text-[11px] font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* thread */}
      <div className={cn('flex min-h-0 flex-col', !active && 'hidden lg:flex')}>
        {active ? (
          <>
            <div className="flex items-center gap-3 border-b border-[#f1f3f4] px-5 py-3">
              <button
                onClick={() => setActiveId(null)}
                className="lg:hidden text-[13px] font-medium text-[#1a73e8] cursor-pointer"
              >
                {tr('← Back')}
              </button>
              <PosterAvatar name={labelFor(active).name} imageUrl={avatarImage(pictureOf(active), 40)} size={40} />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium text-[#202124]">{labelFor(active).name}</p>
                <p className="truncate text-[13px] text-[#5f6368]">{tr(labelFor(active).sub)}</p>
              </div>
            </div>
            <ChatThread conversation={active} />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-[15px] text-[#5f6368]">
            {tr('Select a conversation')}
          </div>
        )}
      </div>
    </div>
  );
}
