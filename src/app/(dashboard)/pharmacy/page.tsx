import React from 'react';
import { getPharmacyDashboardStats, getPharmacyOrders } from '@/app/actions/pharmacyDashboard';
import OrderList from '@/components/pharmacy/OrderList';
import { Store, PackageSearch, CheckCircle2, Award } from 'lucide-react';
import Link from 'next/link';

export default async function PharmacyDashboardPage() {
  const statsRes = await getPharmacyDashboardStats();
  
  if (!statsRes.success) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Store className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-500 mb-6">{statsRes.error || "You are not authorized to view the pharmacy dashboard."}</p>
          <Link href="/dashboard" className="px-6 py-2 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition">
            Return to Main Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const { stats } = statsRes;
  const ordersRes = await getPharmacyOrders();
  const initialOrders = ordersRes.success ? ordersRes.orders : [];

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Pharmacy Operations</h1>
          <p className="text-gray-500 mt-1">Manage incoming prescriptions for <span className="font-medium text-gray-900">{stats?.pharmacyName}</span></p>
        </div>
        
        {stats?.isTopRated && (
          <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 text-white rounded-full font-medium text-sm shadow-md">
            <Award className="w-4 h-4 mr-2" /> Top Rated Pharmacy
          </div>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
            <PackageSearch className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Pending Orders</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.pendingOrders || 0}</p>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Ready for Pickup</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.readyOrders || 0}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Status</p>
            <p className="text-2xl font-bold text-gray-900">Active</p>
          </div>
        </div>
      </div>

      {/* Main Order List Section */}
      <div>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Incoming Prescriptions</h2>
          <p className="text-gray-500 text-sm">Process orders sent directly from doctors.</p>
        </div>
        
        <OrderList initialOrders={initialOrders || []} />
      </div>
    </div>
  );
}
