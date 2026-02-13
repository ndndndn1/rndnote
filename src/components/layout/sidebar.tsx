'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
  label: string;
  href: string;
  icon: string;
}

const navItems: NavItem[] = [
  { label: 'Home', href: '/', icon: 'H' },
  { label: 'Notes', href: '/notes', icon: 'N' },
  { label: 'Search', href: '/search', icon: 'S' },
  { label: 'Agent', href: '/agent', icon: 'A' },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-56 border-r bg-gray-50 md:block">
      <nav className="flex flex-col gap-1 p-3">
        {navItems.map((item) => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-gray-200 text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-gray-300 text-xs font-bold">
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
