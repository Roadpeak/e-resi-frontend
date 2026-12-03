import { OwnRental } from '../../../../../components/dashboard/OwnOnly';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <OwnRental>{children}</OwnRental>;
}
