'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChatInbox } from '../../../../components/chat/ChatInbox';
import { tr } from '../../../../lib/i18n';

function Messages() {
  // "Continue in chat" on an inquiry opens its own thread.
  const conversationId = useSearchParams().get('c');
  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-3 sm:mb-6">
        <h2 className="text-[26px] sm:text-[28px] font-normal text-[#202124]">{tr('Messages')}</h2>
        <p className="text-base text-[#5f6368] max-sm:hidden">
          {tr('Live conversations with buyers, investors and tenants — replies land on their screen instantly.')}
        </p>
      </div>
      <ChatInbox perspective="developer" initialConversationId={conversationId} />
    </div>
  );
}

export default function DashboardMessagesPage() {
  return <Suspense fallback={null}><Messages /></Suspense>;
}
