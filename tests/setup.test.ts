import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '..');

describe('Project Scaffolding', () => {
  describe('Directory Structure', () => {
    const requiredDirs = [
      'src/app',
      'src/lib',
      'src/components',
      'src/types',
      'tests',
    ];

    for (const dir of requiredDirs) {
      it(`should have ${dir}/ directory`, () => {
        expect(fs.existsSync(path.join(ROOT, dir))).toBe(true);
        expect(fs.statSync(path.join(ROOT, dir)).isDirectory()).toBe(true);
      });
    }
  });

  describe('Core Files', () => {
    const requiredFiles = [
      'package.json',
      'tsconfig.json',
      'next.config.ts',
      'tailwind.config.ts',
      'src/app/layout.tsx',
      'src/app/page.tsx',
      'src/app/globals.css',
    ];

    for (const file of requiredFiles) {
      it(`should have ${file}`, () => {
        expect(fs.existsSync(path.join(ROOT, file))).toBe(true);
      });
    }
  });

  describe('package.json', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8')
    );

    it('should have required scripts', () => {
      expect(pkg.scripts.dev).toBeDefined();
      expect(pkg.scripts.build).toBeDefined();
      expect(pkg.scripts.test).toBeDefined();
    });

    it('should have Next.js as dependency', () => {
      expect(pkg.dependencies.next).toBeDefined();
    });

    it('should have React as dependency', () => {
      expect(pkg.dependencies.react).toBeDefined();
      expect(pkg.dependencies['react-dom']).toBeDefined();
    });

    it('should have better-sqlite3 as dependency', () => {
      expect(pkg.dependencies['better-sqlite3']).toBeDefined();
    });

    it('should have TypeScript as devDependency', () => {
      expect(pkg.devDependencies.typescript).toBeDefined();
    });

    it('should have Tailwind CSS as devDependency', () => {
      expect(pkg.devDependencies.tailwindcss).toBeDefined();
    });

    it('should have test framework as devDependency', () => {
      expect(pkg.devDependencies.vitest).toBeDefined();
    });
  });

  describe('tsconfig.json', () => {
    const tsconfig = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'tsconfig.json'), 'utf-8')
    );

    it('should have strict mode enabled', () => {
      expect(tsconfig.compilerOptions.strict).toBe(true);
    });

    it('should have path alias @/* configured', () => {
      expect(tsconfig.compilerOptions.paths['@/*']).toBeDefined();
    });
  });

  describe('Tailwind CSS', () => {
    it('should have globals.css with tailwind directives', () => {
      const css = fs.readFileSync(
        path.join(ROOT, 'src/app/globals.css'),
        'utf-8'
      );
      expect(css).toContain('@tailwind base');
      expect(css).toContain('@tailwind components');
      expect(css).toContain('@tailwind utilities');
    });
  });

  describe('App Router', () => {
    it('layout.tsx should export default function', () => {
      const content = fs.readFileSync(
        path.join(ROOT, 'src/app/layout.tsx'),
        'utf-8'
      );
      expect(content).toContain('export default function');
      expect(content).toContain('RootLayout');
    });

    it('page.tsx should export default function', () => {
      const content = fs.readFileSync(
        path.join(ROOT, 'src/app/page.tsx'),
        'utf-8'
      );
      expect(content).toContain('export default function');
    });
  });

  describe('Dependencies installed', () => {
    it('should have node_modules directory', () => {
      expect(fs.existsSync(path.join(ROOT, 'node_modules'))).toBe(true);
    });

    it('should have next in node_modules', () => {
      expect(fs.existsSync(path.join(ROOT, 'node_modules/next'))).toBe(true);
    });

    it('should have better-sqlite3 in node_modules', () => {
      expect(
        fs.existsSync(path.join(ROOT, 'node_modules/better-sqlite3'))
      ).toBe(true);
    });
  });
});
