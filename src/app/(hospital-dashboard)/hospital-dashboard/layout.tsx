import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { 
  Building2, 
  Users, 
  Calendar,
  Settings,
  Activity,
  LogOut,
  Stethoscope
} from 'lucide-react';
import Link from 'next/link';

export default async function HospitalDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Check if user is a hospital admin
  const { data: adminData } = await supabase
    .from('hospital_admins')
    .select('*, hospital:hospitals(*)')
    .eq('auth_user_id', user.id)
    .single();

  if (!adminData) {
    redirect('/dashboard'); // Not a hospital admin, redirect to normal dashboard
  }

  const hospital = adminData.hospital;

  const navigation = [
    { name: 'Dashboard', href: '/hospital-dashboard/dashboard', icon: Activity },
    { name: 'Doctors Roster', href: '/hospital-dashboard/doctors', icon: Stethoscope },
    { name: 'Departments', href: '/hospital-dashboard/departments', icon: Users },
    { name: 'Master Schedule', href: '/hospital-dashboard/schedule', icon: Calendar },
    { name: 'Hospital Settings', href: '/hospital-dashboard/settings', icon: Settings },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden md:flex">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 dark:text-white leading-tight truncate max-w-[150px]">
              {hospital?.name || 'Hospital Admin'}
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
              {adminData.role} Portal
            </p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-4 px-3">
            Management
          </div>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white transition-colors"
              >
                <Icon className="w-4 h-4 text-gray-500" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <form action="/auth/signout" method="post">
            <button className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
