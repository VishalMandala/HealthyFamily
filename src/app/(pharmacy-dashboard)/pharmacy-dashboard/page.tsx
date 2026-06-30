import { getPharmacyDashboardStats } from '@/app/actions/pharmacyDashboard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Package, CheckCircle, Trophy, GraduationCap, ArrowRight, Activity, Clock, ShieldCheck, Box } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import * as motion from 'framer-motion/client';

export default async function PharmacyDashboardRoot() {
  const { success, stats, error } = await getPharmacyDashboardStats();

  if (!success || !stats) {
    return <div className="p-8 text-red-500">Error loading pharmacy stats: {error}</div>;
  }

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 border border-emerald-700/50 shadow-xl"
      >
        <div className="absolute inset-0 z-0 opacity-40 mix-blend-overlay">
          <Image
            src="/api/placeholder/1200/400"
            alt="Pharmacy Operations Background"
            fill
            className="object-cover"
            priority
          />
          {/* Use the generated hero banner as background (or just display a stylized graphic) */}
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/90 to-transparent" />
        </div>
        
        <div className="relative z-10 p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-white max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 backdrop-blur-md mb-4 text-emerald-200 text-sm font-medium tracking-wide">
              <ShieldCheck className="w-4 h-4" /> B2B Partner Portal
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2 text-white">
              Welcome back, <span className="text-emerald-300">{stats.pharmacyName}</span>
            </h1>
            <p className="text-emerald-100/80 text-lg">
              Manage incoming prescriptions, track your inventory stock levels, and fulfill orders with speed and precision.
            </p>
          </div>
          
          {stats.isTopRated && (
            <div className="hidden md:flex flex-col items-center justify-center bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl shrink-0">
              <div className="bg-yellow-400/20 p-3 rounded-full mb-2">
                <Trophy className="w-8 h-8 text-yellow-300" />
              </div>
              <h3 className="font-bold text-white tracking-wide">Top Rated</h3>
              <p className="text-xs text-emerald-100">Excellent Service</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-4 md:grid-cols-3"
      >
        <motion.div variants={item}>
          <Card className="border-amber-200 bg-amber-50/30 dark:border-amber-900/50 dark:bg-amber-950/20 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-amber-800 dark:text-amber-300">Pending Orders</CardTitle>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-lg">
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-amber-700 dark:text-amber-400">{stats.pendingOrders}</div>
              <p className="text-xs text-amber-600/70 dark:text-amber-400/70 mt-1 font-medium">Orders require processing</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/50 dark:bg-emerald-950/20 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-emerald-800 dark:text-emerald-300">Ready for Pickup</CardTitle>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/40 rounded-lg">
                <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-3xl font-bold text-emerald-700 dark:text-emerald-400">{stats.readyOrders}</div>
              <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70 mt-1 font-medium">Awaiting patient collection</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="bg-primary/5 border-primary/20 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
              <CardTitle className="text-sm font-medium text-primary">Academy Training</CardTitle>
              <div className="p-2 bg-primary/10 rounded-lg">
                <GraduationCap className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="relative z-10">
              <div className="text-xl font-bold text-primary mt-1">Grow Business</div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">Access training & certificates</p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid md:grid-cols-2 gap-6 mt-8"
      >
        <motion.div variants={item} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Link href="/pharmacy-dashboard/pharmacy/orders" className="block">
            <Card className="h-full border-border/50 hover:border-primary/50 transition-all hover:shadow-lg bg-gradient-to-br from-background to-muted/20 group cursor-pointer">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-xl">Manage Orders</CardTitle>
                <CardDescription className="text-base mt-2">
                  View, process, and fulfill incoming digital prescriptions from network doctors.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm font-medium text-primary flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                  Process Prescriptions <ArrowRight className="w-4 h-4" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>

        <motion.div variants={item} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Link href="/pharmacy-dashboard/pharmacy/inventory" className="block">
            <Card className="h-full border-border/50 hover:border-primary/50 transition-all hover:shadow-lg bg-gradient-to-br from-background to-muted/20 group cursor-pointer">
              <CardHeader>
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Box className="w-6 h-6 text-primary" />
                </div>
                <CardTitle className="text-xl">Inventory Management</CardTitle>
                <CardDescription className="text-base mt-2">
                  Track stock levels, set automated reorder points, and prevent medication shortages.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm font-medium text-primary flex items-center gap-2 group-hover:translate-x-1 transition-transform">
                  Update Stock <ArrowRight className="w-4 h-4" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
