import React, { useState } from 'react';
import { useFlightStore } from '../../store/useFlightStore';
import { Plane, LayoutDashboard, Network, BrainCircuit, Group, BarChart3, Route as RouteIcon, Building2, Sliders, BookOpenCheck, BadgeCheck, Menu, X, User } from 'lucide-react';
import type { ActiveMenu } from '../../types/flight';

interface NavbarProps {
  onReturnHero: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onReturnHero }) => {
  const { activeMenu, setActiveMenu } = useFlightStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveMenu; label: string; icon: React.ElementType }[] = [
    { id: 'OVERVIEW', label: 'Ringkasan Utama', icon: LayoutDashboard },
    { id: 'RELATIONSHIPS', label: 'Korelasi & Sebab-Akibat', icon: Network },
    { id: 'CLASSIFICATION', label: 'Classification Analysis', icon: BrainCircuit },
    { id: 'ROUTE_CLUSTERING', label: 'Route Clustering', icon: Group },
    { id: 'VERIFIED_ANALYSIS', label: 'Hasil Terverifikasi', icon: BadgeCheck },
    { id: 'AIRLINE', label: 'Performa Maskapai', icon: BarChart3 },
    { id: 'ROUTE', label: 'Analisis Rute', icon: RouteIcon },
    { id: 'AIRPORT', label: 'Aktivitas Bandara', icon: Building2 },
    { id: 'FACTORS', label: 'Faktor Keterlambatan', icon: Sliders },
    { id: 'METHODOLOGY', label: 'Data & Metodologi', icon: BookOpenCheck },
  ];

  return (
    <header className="relative sticky top-0 z-50 flex w-full items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-6 py-3">
      <button
        type="button"
        onClick={() => {
          setActiveMenu('OVERVIEW');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        aria-label="FlightInsight — kembali ke ringkasan utama"
        className="flex shrink-0 items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        <img
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt=""
          aria-hidden="true"
          className="h-12 w-12 object-contain"
        />
        <div>
          <h1 className="text-base font-semibold text-white">
            Flight<span className="text-cyan-400">Insight</span>
          </h1>
          <p className="text-[10px] text-slate-400">Analisis penerbangan nasional</p>
        </div>
      </button>

      <nav aria-label="Menu dashboard" className="hidden max-w-[68vw] items-center gap-1 overflow-x-auto md:flex">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveMenu(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                isActive
                  ? 'border-b-2 border-cyan-300 text-cyan-200'
                    : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => setMobileMenuOpen((open) => !open)}
        aria-label={mobileMenuOpen ? 'Tutup menu dashboard' : 'Buka menu dashboard'}
        aria-expanded={mobileMenuOpen}
        className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 md:hidden"
      >
        {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {mobileMenuOpen && (
        <nav
          aria-label="Menu dashboard mobile"
          className="absolute left-0 right-0 top-full max-h-[70vh] overflow-y-auto border-b border-slate-800 bg-slate-950 p-3 md:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveMenu(item.id);
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold ${
                    isActive
                      ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200'
                      : 'border-slate-800 text-slate-400'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onReturnHero}
          aria-label="Kembali ke halaman pembuka"
          className="flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
        >
          <span className="hidden sm:inline">Eksplorasi Data</span>
          <Plane className="h-4 w-4 sm:hidden" aria-hidden="true" />
        </button>
        <div aria-hidden="true" className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-cyan-400">
          <User className="h-4 w-4" />
        </div>
      </div>
    </header>
  );
};