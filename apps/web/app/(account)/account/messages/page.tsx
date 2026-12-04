'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PageTitle } from '../../../../components/account/pieces';
import { ChatInbox } from '../../../../components/chat/ChatInbox';

function Messages() {
  const open = useSearchParams().get('c');
  return (
    <>
      <PageTitle title="Messages" />
      <ChatInbox perspective="customer" initialConversationId={open} />
    </>
  );
}

export default function MessagesPage() {
  return <Suspense><Messages /></Suspense>;
}
