import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Rocket, ShieldCheck, Zap, Heart, MessageSquare } from 'lucide-react';

export default function Upgrade() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 pb-20">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-500">
        
        {/* Header Decorativo */}
        <div className="h-32 bg-gradient-to-r from-primary-600 to-primary-800 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent scale-150"></div>
          </div>
          <Rocket size={48} className="text-white animate-bounce" />
        </div>

        <div className="p-8 md:p-12 text-center">
          <button 
            onClick={() => navigate(-1)} 
            className="mb-8 flex items-center gap-2 text-slate-400 hover:text-primary-600 font-bold transition-colors mx-auto"
          >
            <ArrowLeft size={18} /> Voltar
          </button>

          <h1 className="text-3xl md:text-4xl font-black text-slate-800 mb-4 tracking-tight">
            Algo Incrível está Sendo Preparado! 🚀
          </h1>
          
          <p className="text-lg text-slate-500 mb-10 leading-relaxed">
            Estamos finalizando a integração do nosso <strong>Módulo Financeiro Automatizado</strong> para que você possa gerenciar seus planos com total autonomia e segurança.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 text-left">
            <div className="flex gap-4 p-4 rounded-2xl bg-primary-50 border border-primary-100">
              <ShieldCheck className="text-primary-600 shrink-0" size={24} />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Pagamento Seguro</h4>
                <p className="text-xs text-slate-500">Integração com as maiores adquirentes do mercado.</p>
              </div>
            </div>
            <div className="flex gap-4 p-4 rounded-2xl bg-amber-50 border border-amber-100">
              <Zap className="text-amber-600 shrink-0" size={24} />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Liberação Instantânea</h4>
                <p className="text-xs text-slate-500">Upgrade de cotas em tempo real após a confirmação.</p>
              </div>
            </div>
            <div className="flex gap-4 p-4 rounded-2xl bg-green-50 border border-green-100">
              <Heart className="text-green-600 shrink-0" size={24} />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Planos Flexíveis</h4>
                <p className="text-xs text-slate-500">Escolha o que melhor se adapta ao tamanho da sua clínica.</p>
              </div>
            </div>
            <div className="flex gap-4 p-4 rounded-2xl bg-violet-50 border border-violet-100">
              <MessageSquare className="text-violet-600 shrink-0" size={24} />
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Suporte Prioritário</h4>
                <p className="text-xs text-slate-500">Atendimento especializado para clientes premium.</p>
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
            <p className="text-slate-600 font-medium italic">
              "Enquanto isso, se você precisar de um upgrade imediato de cota, entre em contato com nosso suporte direto."
            </p>
            <button className="mt-4 px-8 py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-900 transition-all active:scale-95 shadow-lg shadow-slate-200">
              Falar com Consultor no WhatsApp
            </button>
          </div>
        </div>
      </div>

      <p className="mt-8 text-slate-400 text-sm font-medium">© 2026 Antigravity SaaS • Tecnologia de Alto Padrão</p>
    </div>
  );
}
