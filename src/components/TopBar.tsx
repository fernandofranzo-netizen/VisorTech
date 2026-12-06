import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  History,
  Settings,
  ChevronDown,
  X,
  Plus,
  Download,
  LockOpen,
  LayoutGrid,
} from 'lucide-react';
import visortechEmblem from '../assets/images/visortech_emblem_icon_1796572533535.jpg';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  historyCount: number;
  activeSection: 'home' | 'catalog' | 'history' | 'categories';
  onSelectSection: (section: 'home' | 'catalog' | 'history' | 'categories') => void;
  onOpenSettings: () => void;
  onOpenAddDoc: () => void;
  onExportCsv: () => void;
  userName: string;
  userRole: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  historyCount,
  activeSection,
  onSelectSection,
  onOpenSettings,
  onOpenAddDoc,
  onExportCsv,
  userName,
  userRole,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-slate-800/80 bg-[#081221]/95 px-3.5 py-2.5 backdrop-blur-md md:h-16 md:flex-nowrap md:gap-6 md:px-5 md:py-0">
      {/* Zone 1: Brand Lockup */}
      <button
        type="button"
        onClick={() => onSelectSection('home')}
        className="order-1 flex shrink-0 items-center gap-2.5 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-blue-500 sm:gap-3"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-md shadow-blue-950/50 ring-1 ring-blue-400/30 sm:h-10 sm:w-10">
          <img
            src={visortechEmblem}
            alt="Emblema VisorTech"
            className="h-full w-full scale-115 object-contain"
          />
        </div>
        <div className="whitespace-nowrap">
          <div className="font-display text-[18px] font-bold leading-none tracking-tight text-white sm:text-[20px]">
            Visor<span className="text-[#5da3ff]">Tech</span>
          </div>
          <div className="mt-0.5 hidden text-[8.5px] font-medium tracking-[0.1em] text-slate-400 uppercase min-[390px]:block sm:mt-1 sm:text-[9.5px] sm:tracking-[0.12em]">
            Documentos e Desenhos Industriais
          </div>
        </div>
      </button>

      {/* Zone 2: Global Search Input (full-width second row on mobile, centered on md+) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
        className="relative order-3 w-full md:order-2 md:w-auto md:flex-1 md:max-w-2xl"
      >
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Pesquisar nome, código, equipamento, TAG..."
          aria-label="Pesquisar documentos técnicos"
          className="h-9 w-full rounded-lg border border-slate-700/70 bg-[#0d192b] pr-9 pl-10 text-sm text-slate-100 placeholder-slate-400 transition-colors focus:border-blue-500 focus:bg-[#102038] focus:outline-none md:h-10"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Limpar pesquisa"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {/* Zone 3: Quick Nav Actions + Settings + User */}
      <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-2 md:order-3">
        <button
          type="button"
          onClick={() => onSelectSection('history')}
          aria-label="Histórico de visualizações"
          className={`flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium whitespace-nowrap transition-colors sm:gap-2 sm:px-3 ${
            activeSection === 'history'
              ? 'bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/50'
              : 'text-slate-200 hover:bg-slate-800/70'
          }`}
        >
          <History className="h-4 w-4 text-slate-300" />
          <span className="hidden lg:inline">Histórico</span>
          <span className="tabular-nums rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white sm:px-2 sm:text-[11px]">
            {historyCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Configurações e Sincronização"
          aria-label="Configurações"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white"
        >
          <Settings className="h-4 w-4" />
        </button>

        <div className="relative ml-0.5 border-l border-slate-800 pl-1.5 sm:ml-1 sm:pl-2" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-lg py-1 pr-1 pl-1 text-left transition-colors hover:bg-slate-800/60 sm:gap-2.5 sm:pr-1.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white sm:h-9 sm:w-9">
              {initials}
            </div>
            <div className="hidden lg:block leading-tight whitespace-nowrap">
              <div className="text-sm font-semibold text-slate-100">{userName}</div>
              <div className="text-[11px] text-slate-400">{userRole}</div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-700/80 bg-[#0d192b] p-1.5 shadow-2xl">
              <div className="mb-1 flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                <LockOpen className="h-3.5 w-3.5 shrink-0" />
                <span>Acesso livre ativo (sem restrição)</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAddDoc();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
              >
                <Plus className="h-4 w-4 text-blue-400" />
                <span>Adicionar documento</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSelectSection('categories');
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
              >
                <LayoutGrid className="h-4 w-4 text-blue-400" />
                <span>Explorar 18 categorias</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onExportCsv();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-blue-400" />
                <span>Exportar catálogo CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
              >
                <Settings className="h-4 w-4 text-slate-400" />
                <span>Preferências do portal</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
