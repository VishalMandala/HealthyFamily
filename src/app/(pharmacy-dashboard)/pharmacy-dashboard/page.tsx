import { redirect } from 'next/navigation';

export default function PharmacyDashboardRoot() {
  redirect('/pharmacy-dashboard/pharmacy/orders');
}
