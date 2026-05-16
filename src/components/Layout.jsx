import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Users, Settings, Calendar as CalendarIcon, LogOut, Sparkles, DollarSign, Plus, UserPlus, ClipboardPlus, X } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { clinicName, logoUrl } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [fabOpen, setFabOpen] = useState(false);

  const fabActions = [
    {
      label: 'Novo Agendamento',
      icon: ClipboardPlus,
      color: 'bg-blue-500 shadow-blue-500/40',
      onClick: () => { navigate('/agenda/new'); setFabOpen(false); }
    },
    {
      label: 'Nova Paciente',
      icon: UserPlus,
      color: 'bg-emerald-500 shadow-emerald-500/40',
      onClick: () => { navigate('/patient/new'); setFabOpen(false); }
    },
  ];

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] bg-slate-50 font-sans text-slate-800">
      
      {/* Mobile Top Header */}
      <header className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200 z-30 shrink-0">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center overflow-hidden shrink-0">
              <img src={logoUrl} alt={clinicName} className="max-w-full max-h-full object-contain" />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-sm">
              {clinicName.charAt(0)}
            </div>
          )}
          <h1 className="text-lg font-black text-slate-800 tracking-tight truncate max-w-[180px] sm:max-w-[250px] uppercase">{clinicName}</h1>
        </div>
        <button onClick={logout} className="p-2 text-slate-500 hover:text-red-600 transition-colors bg-slate-50 hover:bg-red-50 rounded-lg shrink-0">
          <LogOut size={20} />
        </button>
      </header>

      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 z-20 shrink-0">
        <div className="p-8 flex flex-col items-center gap-4">
          <div className="relative">
            {logoUrl ? (
              <div className="w-24 h-24 rounded-3xl bg-white p-2 shadow-sm border border-slate-100 overflow-hidden flex items-center justify-center">
                <img src={logoUrl} alt={clinicName} className="max-w-full max-h-full object-contain" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white font-bold text-3xl shadow-lg shadow-primary-500/30">
                {clinicName.charAt(0)}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
          </div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight text-center uppercase">{clinicName}</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1 mt-2 overflow-y-auto custom-scrollbar">
          <NavLink to="/" end className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <Users size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Pacientes</span>
          </NavLink>
          <NavLink to="/agenda" className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <CalendarIcon size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Agenda</span>
          </NavLink>
          <NavLink to="/financeiro" className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <DollarSign size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Financeiro</span>
          </NavLink>
          <NavLink to="/marketing" className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <Sparkles size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Marketing</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <Settings size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Configurações</span>
          </NavLink>
          
          <div className="pt-10 pb-6 px-4">
            <div className="h-px bg-slate-100 w-full"></div>
          </div>

          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all hover:pl-6"
          >
            <LogOut size={20} /> Sair
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 pb-32 md:pb-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>

      {/* === MOBILE: Bottom Tab Bar (5 tabs iguais) === */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--color-primary-900)] border-t border-white/10 pb-safe shadow-2xl z-50">
        <div className="flex justify-around items-center h-16">
          <NavLink to="/" end className={({ isActive }) => `flex flex-col items-center justify-center flex-1 h-full gap-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Users size={22} />
            <span className="text-[10px] font-semibold">Pacientes</span>
          </NavLink>
          <NavLink to="/agenda" className={({ isActive }) => `flex flex-col items-center justify-center flex-1 h-full gap-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <CalendarIcon size={22} />
            <span className="text-[10px] font-semibold">Agenda</span>
          </NavLink>
          <NavLink to="/financeiro" className={({ isActive }) => `flex flex-col items-center justify-center flex-1 h-full gap-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <DollarSign size={22} />
            <span className="text-[10px] font-semibold">Financeiro</span>
          </NavLink>
          <NavLink to="/marketing" className={({ isActive }) => `flex flex-col items-center justify-center flex-1 h-full gap-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Sparkles size={22} />
            <span className="text-[10px] font-semibold">Marketing</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `flex flex-col items-center justify-center flex-1 h-full gap-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Settings size={22} />
            <span className="text-[10px] font-semibold">Config.</span>
          </NavLink>
        </div>
      </nav>

      {/* === MOBILE: FAB - Floating Action Button === */}
      <div className="md:hidden fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-3">
        {/* Mini-menu de ações (aparece quando FAB está aberto) */}
        {fabOpen && (
          <>
            {/* Overlay escurecido para fechar ao clicar fora */}
            <div
              className="fixed inset-0 z-[-1]"
              onClick={() => setFabOpen(false)}
            />
            {fabActions.map((action, i) => (
              <div
                key={i}
                className="flex items-center gap-3 animate-in slide-in-from-bottom-4 fade-in"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span className="bg-white text-slate-800 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg whitespace-nowrap">
                  {action.label}
                </span>
                <button
                  onClick={action.onClick}
                  className={`${action.color} text-white p-3.5 rounded-full shadow-xl active:scale-95 transition-transform`}
                >
                  <action.icon size={20} />
                </button>
              </div>
            ))}
          </>
        )}

        {/* Botão principal FAB */}
        <button
          onClick={() => setFabOpen(!fabOpen)}
          className={`bg-[var(--color-primary-600)] text-white p-4 rounded-full shadow-xl shadow-primary-500/50 transition-all active:scale-95 ${fabOpen ? 'rotate-45' : 'rotate-0'}`}
          style={{ transition: 'transform 0.2s ease' }}
        >
          <Plus size={26} />
        </button>
      </div>

    </div>
  );
}

