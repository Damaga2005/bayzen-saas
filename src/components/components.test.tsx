// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CountUp } from './CountUp';
import { ErrorBoundary } from './ErrorBoundary';
import { BrandLogo } from './BrandLogo';
import { logoUrlFor } from '../data/brandLogos';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CountUp', () => {
  it('renders the final formatted value immediately under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<CountUp value={1234.5} format={(n) => `${n.toFixed(2)} €`} />);
    expect(screen.getByText('1234.50 €')).toBeTruthy();
    expect(screen.getByText('1234.50 €').getAttribute('aria-label')).toBe('1234.50 €');
  });

  it('renders the plain localized number when no format is given', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(<CountUp value={42} />);
    expect(screen.getByText('42')).toBeTruthy();
  });

  it('tweens from the current value instead of restarting at zero', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    let cbs: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cbs.push(cb);
      return cbs.length;
    });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const flush = (ts: number) => {
      const q = cbs;
      cbs = [];
      act(() => q.forEach((cb) => cb(ts)));
    };
    const fmt = (n: number) => `${Math.round(n)}`;
    const { rerender } = render(<CountUp value={100} format={fmt} durationMs={800} />);
    const t0 = performance.now() + 16;
    flush(t0);
    flush(t0 + 900);
    expect(screen.getByLabelText('100').textContent).toBe('100');
    rerender(<CountUp value={150} format={fmt} durationMs={800} />);
    flush(performance.now() + 32);
    const shown = Number(screen.getByLabelText('150').textContent);
    expect(shown).toBeGreaterThanOrEqual(100);
    expect(shown).toBeLessThan(150);
  });

  it('starts at zero without reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const raf = vi.fn(() => 1);
    vi.stubGlobal('requestAnimationFrame', raf);
    render(<CountUp value={100} durationMs={800} />);
    expect(screen.getByText('0')).toBeTruthy();
    expect(raf).toHaveBeenCalled();
  });
});

describe('ErrorBoundary', () => {
  const Boom = () => {
    throw new Error('boom');
  };

  it('shows the fallback with retry button when a child crashes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ErrorBoundary fallbackTitle="Vista rota">
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText('Vista rota')).toBeTruthy();
    expect(screen.getByRole('button', { name: /reintentar/i })).toBeTruthy();
  });

  it('renders children again when resetKey changes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(
      <ErrorBoundary resetKey="a">
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    rerender(
      <ErrorBoundary resetKey="b">
        <span>Vista recuperada</span>
      </ErrorBoundary>
    );
    expect(screen.getByText('Vista recuperada')).toBeTruthy();
  });

  it('renders healthy children untouched', () => {
    render(
      <ErrorBoundary>
        <span>Todo bien</span>
      </ErrorBoundary>
    );
    expect(screen.getByText('Todo bien')).toBeTruthy();
  });
});

describe('BrandLogo', () => {
  it('renders the official logo image for a known brand', () => {
    render(<BrandLogo packId="tesla" packName="Tesla" />);
    const img = screen.getByAltText('Logo de Tesla');
    expect(img.getAttribute('src')).toBe(logoUrlFor('tesla', 'Tesla'));
  });

  it('falls back to a monogram tile when the logo fails to load', () => {
    render(<BrandLogo packId="audi" packName="Audi Sport" />);
    fireEvent.error(screen.getByAltText('Logo de Audi Sport'));
    expect(screen.getByText('AS')).toBeTruthy();
  });

  it('fades in once the logo loads and resets when the brand changes', () => {
    const { rerender } = render(<BrandLogo packId="tesla" packName="Tesla" />);
    const img = screen.getByAltText('Logo de Tesla');
    expect(img.className).toContain('opacity-0');
    Object.defineProperty(img, 'naturalWidth', { value: 128, configurable: true });
    fireEvent.load(img);
    expect(img.className).toContain('opacity-100');
    rerender(<BrandLogo packId="audi" packName="Audi" />);
    expect(screen.getByAltText('Logo de Audi').className).toContain('opacity-0');
  });

  it('shows ? when the brand name has no letters for a monogram', () => {
    render(<BrandLogo packId="x123" packName="123" />);
    fireEvent.error(screen.getByAltText('Logo de 123'));
    expect(screen.getByText('?')).toBeTruthy();
  });
});
