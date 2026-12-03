import '../../../components/social/social.css';

/** Rent wears the social look: TikTok Sans, loaded as --font-tiktok by the root layout. */
export default function RentLayout({ children }: { children: React.ReactNode }) {
  return <div className="social">{children}</div>;
}
