'use client';
import { Head } from '../../../../components/exchange/ui';
import { Opportunities } from '../../../../components/exchange/Opportunities';
export default function Page() {
  return <div><Head title="Sales opportunities" sub="Sell homes from developers on e-resi for a set commission, or earn for each buyer enquiry you send." /><Opportunities who="agent" base="/agent/opportunities" /></div>;
}
