import '../../../components/social/social.css';

/** Agents wear the same social look as the rent pages. */
export default function AgentsLayout({ children }: { children: React.ReactNode }) {
  return <div className="social">{children}</div>;
}
