'use client';

import Link from 'next/link';

export function Header() {
  return (
    <header className="flex h-14 items-center border-b bg-white px-6">
      <Link href="/" className="text-xl font-bold text-gray-900">
        RndNote
      </Link>
      <span className="ml-3 text-sm text-gray-500">
        Interactive Research Note
      </span>
    </header>
  );
}
