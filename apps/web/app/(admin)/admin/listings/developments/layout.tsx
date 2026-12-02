import { PropertyBaseProvider } from '../../../../../components/dashboard/PropertyBase';

/**
 * Developments e-resi lists for a developer. Same pages developers use; this
 * keeps every link inside the admin portal.
 */
export default function AdminDevelopmentsLayout({ children }: { children: React.ReactNode }) {
  return <PropertyBaseProvider base="/admin/listings/developments">{children}</PropertyBaseProvider>;
}
