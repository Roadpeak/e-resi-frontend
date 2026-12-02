import Link from 'next/link';
import { ChatInbox } from '../../../../../components/chat/ChatInbox';

export default function AdminListingMessagesPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/admin/listings" className="text-[14px] font-medium text-[#1a73e8] hover:text-[#1765cc]">Listings</Link>
      <h1 className="mt-2 text-[26px] font-normal text-[#202124]">Messages</h1>
      <p className="mb-6 text-[15px] text-[#5f6368]">
        Chats about listings you created. When a listing is handed over, its chats go with it.
      </p>
      <ChatInbox perspective="developer" />
    </div>
  );
}
