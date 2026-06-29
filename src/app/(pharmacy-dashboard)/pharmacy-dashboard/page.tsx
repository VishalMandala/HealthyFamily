import { getPharmacyDashboardStats } from '@/app/actions/pharmacyDashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Package, CheckCircle, Trophy, GraduationCap, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default async function PharmacyDashboardRoot() {
  const { success, stats, error } = await getPharmacyDashboardStats();

  if (!success || !stats) {
    return <div className="p-8 text-red-500">Error loading pharmacy stats: {error}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Welcome, {stats.pharmacyName}</h2>
        <p className="text-muted-foreground">
          Overview of your pharmacy's operations and performance.
        </p>
      </div>

      {stats.isTopRated && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-4 rounded-lg flex items-center gap-3">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <div>
            <h3 className="font-semibold text-yellow-900">Top Rated Pharmacy!</h3>
            <p className="text-sm">Keep up the excellent work providing fast and reliable service.</p>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <Package className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{stats.pendingOrders}</div>
            <p className="text-xs text-muted-foreground mt-1">Requires processing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ready for Pickup</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.readyOrders}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting patient pickup</p>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-primary">Academy Training</CardTitle>
            <GraduationCap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-primary">Grow your business</div>
            <p className="text-xs text-muted-foreground mt-1">Access training to boost efficiency.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mt-8">
        <Card className="hover:border-primary transition-colors">
          <CardHeader>
            <CardTitle>Manage Orders</CardTitle>
            <CardDescription>View, process, and fulfill patient prescriptions.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/pharmacy-dashboard/pharmacy/orders" className="text-sm font-medium text-primary flex items-center gap-2 hover:underline">
              Go to Orders <ArrowRight className="w-4 h-4" />
            </Link>
          </CardContent>
        </Card>

        <Card className="hover:border-primary transition-colors">
          <CardHeader>
            <CardTitle>Inventory Management</CardTitle>
            <CardDescription>Track stock levels and prevent shortages.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/pharmacy-dashboard/pharmacy/inventory" className="text-sm font-medium text-primary flex items-center gap-2 hover:underline">
              Go to Inventory <ArrowRight className="w-4 h-4" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
