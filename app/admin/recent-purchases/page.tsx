import type { Metadata } from 'next';
import RecentPurchaseAdmin from '@/components/admin/RecentPurchaseAdmin';

export const metadata: Metadata = { title: 'Purchase Notifications', robots: { index: false, follow: false } };
export default function Page() { return <RecentPurchaseAdmin />; }
