import { ServiceRequestsPortalPage } from '../../../../../components/services/ServiceRequestsPortalPage';

export const metadata = { title: 'Photo and video order' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Left like the other pages, with edges on cards that were made for a grey page.
  return <div className="[&>div]:!mx-0 [&_.bg-white]:border [&_.bg-white]:border-[var(--s-hair)]"><ServiceRequestsPortalPage basePath="/account/service-requests" id={id} /></div>;
}
