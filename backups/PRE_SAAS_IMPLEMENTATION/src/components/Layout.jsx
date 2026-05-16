import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Users, Settings, PlusCircle, Calendar as CalendarIcon, LogOut, Sparkles } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { clinicName, logoUrl } = useTheme();
  const { logout } = useAuth();

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 font-sans text-slate-800">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200 z-20">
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
        
        <nav className="flex-1 px-4 space-y-1 mt-2">
          <NavLink to="/" end className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <Users size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Pacientes</span>
          </NavLink>
          <NavLink to="/agenda" className={({ isActive }) => `group flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${isActive ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20' : 'text-slate-500 hover:bg-primary-50 hover:text-primary-600'}`}>
            <CalendarIcon size={20} className="group-hover:scale-110 transition-transform" /> 
            <span>Agenda</span>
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
      <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 h-screen overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          <Outlet />
        </div>
      </main>

      {/* Bottom Navigation for Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--color-primary-900)] border-t border-white/10 pb-safe shadow-2xl z-50">
        <div className="flex justify-around items-center h-16">
          <NavLink to="/" end className={({ isActive }) => `flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Users size={24} />
            <span className="text-[10px] font-semibold">Pacientes</span>
          </NavLink>
          <NavLink to="/agenda" className={({ isActive }) => `flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <CalendarIcon size={24} />
            <span className="text-[10px] font-semibold">Agenda</span>
          </NavLink>
          <div className="relative -top-5 flex flex-col items-center justify-center">
            <button onClick={() => window.location.href='/agenda/new'} className="bg-[var(--color-primary-600)] text-white p-3 rounded-full shadow-lg shadow-primary-500/40 active:scale-95 transition-transform">
              <PlusCircle size={28} />
            </button>
          </div>
          <NavLink to="/marketing" className={({ isActive }) => `flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Sparkles size={22} />
            <span className="text-[10px] font-semibold">Marketing</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-white' : 'text-white/40'}`}>
            <Settings size={24} />
            <span className="text-[10px] font-semibold">Configurações</span>
          </NavLink>
        </div>
      </nav>
      
    </div>
  );
}
