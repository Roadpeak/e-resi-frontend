import { OwnDevelopment } from '../../../../../components/dashboard/OwnOnly';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OwnDevelopment>{children}</OwnDevelopment>;
}
