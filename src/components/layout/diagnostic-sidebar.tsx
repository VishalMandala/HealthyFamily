'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  TestTube,
  FileText,
  Settings,
  Users,
  Truck
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/diagnostic-dashboard', icon: LayoutDashboard },
  { name: 'Appointments', href: '/diagnostic-dashboard/appointments', icon: Users },
  { name: 'Lab Tests', href: '/diagnostic-dashboard/tests', icon: TestTube },
  { name: 'Phlebotomist Route', href: '/diagnostic-dashboard/phlebotomy', icon: Truck },
  { name: 'Reports', href: '/diagnostic-dashboard/reports', icon: FileText },
  { name: 'Settings', href: '/diagnostic-dashboard/settings', icon: Settings },
];

export function DiagnosticSidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
      <div className="flex flex-grow flex-col overflow-y-auto bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800">
        <div className="flex h-16 shrink-0 items-center px-6 border-b border-gray-200 dark:border-gray-800">
          <TestTube className="h-8 w-8 text-indigo-600" />
          <span className="ml-3 text-xl font-bold text-gray-900 dark:text-white">Diagnostic Center</span>
        </div>
        
        <nav className="flex-1 space-y-1 px-4 py-4">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors
                  ${isActive 
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-200' 
                    : 'text-gray-700 hover:bg-gray-50 hover:text-indigo-600 dark:text-gray-300 dark:hover:bg-gray-800'
                  }
                `}
              >
                <item.icon
                  className={`
                    mr-3 h-5 w-5 flex-shrink-0 transition-colors
                    ${isActive 
                      ? 'text-indigo-700 dark:text-indigo-200' 
                      : 'text-gray-400 group-hover:text-indigo-600 dark:text-gray-500'
                    }
                  `}
                  aria-hidden="true"
                />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
