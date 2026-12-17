import { BriefcaseBusiness, CalendarDays, Clapperboard, Film, Heart, House, Inbox, KeyRound, LifeBuoy, MessageCircle, MessagesSquare, Settings, Signpost, UserRound, type LucideIcon } from 'lucide-react';
import type { UserRole } from '../../lib/types';

export interface MenuItem { key: string; label: string; href: string; icon: LucideIcon; tint: string }

const ITEMS: Record<string, MenuItem> = {
  profile: { key: 'profile', label: 'Profile', href: '/account', icon: UserRound, tint: '#e9e9ea' },
  saved: { key: 'saved', label: 'Saved homes', href: '/account/saved', icon: Heart, tint: '#ffc2d1' },
  viewings: { key: 'viewings', label: 'Viewings', href: '/account/viewings', icon: CalendarDays, tint: '#85e0e6' },
  messages: { key: 'messages', label: 'Messages', href: '/account/messages', icon: MessagesSquare, tint: '#c9ecb4' },
  enquiries: { key: 'enquiries', label: 'Enquiries', href: '/account/inquiries', icon: MessageCircle, tint: '#bfe3fb' },
  reservations: { key: 'reservations', label: 'Reservations', href: '/account/reservations', icon: KeyRound, tint: '#fdec4f' },
  homes: { key: 'homes', label: 'Homes I own', href: '/account/units', icon: House, tint: '#c9ecb4' },
  production: { key: 'production', label: 'Photo and video orders', href: '/account/service-requests', icon: Clapperboard, tint: '#e9e9ea' },
  listings: { key: 'listings', label: 'My listings', href: '/account/listings', icon: Signpost, tint: '#c9ecb4' },
  leads: { key: 'leads', label: 'Leads', href: '/account/leads', icon: Inbox, tint: '#bfe3fb' },
  reels: { key: 'reels', label: 'Reels', href: '/account/reels', icon: Film, tint: '#ffc2d1' },
  partner: { key: 'partner', label: 'Exchange partner', href: '/account/partner', icon: BriefcaseBusiness, tint: '#fdec4f' },
  help: { key: 'help', label: 'Help', href: '/account/support', icon: LifeBuoy, tint: '#e9e9ea' },
  settings: { key: 'settings', label: 'Settings', href: '/account/settings', icon: Settings, tint: '#e9e9ea' },
};

/** The same pages for everyone, with what matters most to them first. */
const ORDER: Partial<Record<UserRole, string[]>> = {
  INVESTOR: ['profile', 'homes', 'reservations', 'saved', 'viewings', 'messages', 'enquiries'],
  TENANT: ['profile', 'viewings', 'saved', 'messages', 'enquiries', 'reservations', 'homes'],
  LANDLORD: ['profile', 'listings', 'leads', 'reels', 'messages', 'saved', 'viewings'],
};
const USUAL = ['profile', 'saved', 'viewings', 'messages', 'enquiries', 'reservations', 'homes'];

export function menuFor(role?: UserRole): MenuItem[] {
  return [...(ORDER[role as UserRole] ?? USUAL), 'production', 'partner', 'help', 'settings'].map((k) => ITEMS[k]);
}

export const ROLE_LABEL: Partial<Record<UserRole, string>> = { INVESTOR: 'Investor', TENANT: 'Tenant', BUYER: 'Buyer', LANDLORD: 'Landlord' };
