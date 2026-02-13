import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => '/notes',
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

describe('UI Layout Shell', () => {
  describe('Header', () => {
    it('should render app title', () => {
      render(<Header />);
      expect(screen.getByText('RndNote')).toBeTruthy();
    });

    it('should have semantic header element', () => {
      const { container } = render(<Header />);
      expect(container.querySelector('header')).toBeTruthy();
    });
  });

  describe('Sidebar', () => {
    it('should render navigation links', () => {
      render(<Sidebar />);
      expect(screen.getByText('Notes')).toBeTruthy();
      expect(screen.getByText('Search')).toBeTruthy();
      expect(screen.getByText('Agent')).toBeTruthy();
    });

    it('should have semantic nav element', () => {
      const { container } = render(<Sidebar />);
      expect(container.querySelector('nav')).toBeTruthy();
    });

    it('should highlight current page (Notes)', () => {
      const { container } = render(<Sidebar />);
      const links = container.querySelectorAll('a');
      const notesLink = Array.from(links).find(
        (l) => l.textContent?.includes('Notes')
      );
      expect(notesLink?.className).toContain('bg-');
    });

    it('should have correct href attributes', () => {
      const { container } = render(<Sidebar />);
      const links = container.querySelectorAll('a');
      const hrefs = Array.from(links).map((l) => l.getAttribute('href'));
      expect(hrefs).toContain('/notes');
      expect(hrefs).toContain('/search');
      expect(hrefs).toContain('/agent');
    });

    it('should include Home link', () => {
      const { container } = render(<Sidebar />);
      const links = container.querySelectorAll('a');
      const hrefs = Array.from(links).map((l) => l.getAttribute('href'));
      expect(hrefs).toContain('/');
    });
  });
});
