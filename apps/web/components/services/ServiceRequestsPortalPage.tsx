'use client';

import Link from 'next/link';
import { ServiceRequestList } from './ServiceRequestList';
import { ServiceRequestTracker } from './ServiceRequestTracker';
import { tr } from '../../lib/i18n';

/** Production requests inside a portal: the list, or one request when `id` is given. */
export function ServiceRequestsPortalPage({ basePath, id, title }: { basePath: string; id?: string; title?: string }) {
  return (
    <div className="mx-auto max-w-[920px] font-google">
      {!id && (
        <header className="mb-6">
          <h1 className="text-[26px] font-normal text-[#202124]">{title ?? tr('Production requests')}</h1>
          <p className="mt-1 max-w-[70ch] text-[14px] text-[#5f6368]">
            {tr('Photography, drone, 3D, VR and tours you\'ve asked e-resi to produce — quotes, invoices and progress. {link}', { link: <Link href="/services" className="text-[#1a73e8] hover:underline">{tr('See all services')}</Link> })}
          </p>
        </header>
      )}
      <div>
        {id ? <ServiceRequestTracker id={id} basePath={basePath} /> : <ServiceRequestList basePath={basePath} />}
      </div>
    </div>
  );
}
