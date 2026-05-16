import React, { useState, useEffect, useMemo } from 'react';
import { DollarSign, Tag, List as ListIcon, Plus, Trash2, TrendingUp, Edit2, CreditCard, Calendar, ChevronDown, ChevronUp, CheckCircle, Clock, AlertCircle, X } from 'lucide-react';
import { getServices, addService, updateService, deleteService, getFinancialTransactions, getPaymentMethods, addPaymentMethod, deletePaymentMethod } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

const STATUS_CONFIG = {
  pago:    { label: 'Pago',    icon: CheckCircle,    color: 'text-emerald-600', bg: 'bg-emerald-100' },
  pendente:{ label: 'Pendente',icon: Clock,          color: 'text-amber-600',   bg: 'bg-amber-100'   },
  cancelado:{ label: 'Cancelado',icon: AlertCircle,  color: 'text-red-600',     bg: 'bg-red-100'     },
};

function getDateRange(filter) {
  const now = new Date();
  const start = new Date();
  if (filter === 'hoje') {
    start.setHours(0, 0, 0, 0);
  } else if (filter === 'semana') {
    const day = start.getDay();
    start.setDate(start.getDate() - day);
    start.setHours(0, 0, 0, 0);
  } else if (filter === 'mes') {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else if (filter === 'ano') {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  } else {
    return null;
  }
  return { start, end: now };
}

export default function FinancialDashboard() {
  const { tenantId } = useAuth();
  const [activeTab, setActiveTab] = useState('catalogo');
  const [loading, setLoading] = useState(true);

  const [services, setServices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);

  // Catálogo state
  const [showNewService, setShowNewService] = useState(false); // formulario de NOVO serviço inline
  const [newService, setNewService] = useState({ name: '', price: '', totalSessions: '1', description: '' });
  const [editModal, setEditModal] = useState(null); // { id, name, price, totalSessions, description } ou null

  // Formas de Pagamento state
  const [newPmName, setNewPmName] = useState('');
  const [pmLoading, setPmLoading] = useState(false);

  // Filtro de receita
  const [quickFilter, setQuickFilter] = useState('mes');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  useEffect(() => {
    if (tenantId) loadData();
  }, [tenantId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [svc, txn, pm] = await Promise.all([
        getServices(tenantId),
        getFinancialTransactions(tenantId),
        getPaymentMethods(tenantId)
      ]);
      setServices(svc);
      setTransactions(txn);
      setPaymentMethods(pm);
    } catch (error) {
      console.error(error);
      alert('Erro ao carregar dados financeiros.');
    } finally {
      setLoading(false);
    }
  };

  // --- Receita filtrada ---
  const filteredRevenue = useMemo(() => {
    let range = null;
    if (useCustom && customStart && customEnd) {
      range = { start: new Date(customStart + 'T00:00:00'), end: new Date(customEnd + 'T23:59:59') };
    } else {
      range = getDateRange(quickFilter);
    }

    const filtered = range
      ? transactions.filter(t => {
          const d = new Date(t.createdAt);
          return d >= range.start && d <= range.end;
        })
      : transactions;

    return {
      total: filtered.reduce((acc, t) => acc + (t.valuePaid || 0), 0),
      count: filtered.length
    };
  }, [transactions, quickFilter, useCustom, customStart, customEnd]);

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newService.name || !newService.price) return alert("Preencha o nome e valor.");
    try {
      await addService(tenantId, {
        name: newService.name,
        price: Number(newService.price),
        totalSessions: Number(newService.totalSessions) || 1,
        description: newService.description || ''
      });
      setShowNewService(false);
      setNewService({ name: '', price: '', totalSessions: '1', description: '' });
      loadData();
    } catch (error) {
      alert("Erro ao salvar serviço: " + error.message);
    }
  };

  const handleEditClick = (svc) => {
    // Abre o modal de edição com os dados do serviço
    setEditModal({ id: svc.id, name: svc.name, price: svc.price, totalSessions: svc.totalSessions, description: svc.description || '' });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editModal?.name || !editModal?.price) return alert("Preencha o nome e valor.");
    try {
      await updateService(editModal.id, tenantId, {
        name: editModal.name,
        price: Number(editModal.price),
        totalSessions: Number(editModal.totalSessions) || 1,
        description: editModal.description || ''
      });
      setEditModal(null);
      loadData();
    } catch (error) {
      alert("Erro ao salvar: " + error.message);
    }
  };

  const handleDeleteService = async (id) => {
    if (window.confirm("Deseja excluir este serviço? Vendas e pacotes existentes não serão afetados.")) {
      try { await deleteService(id, tenantId); loadData(); }
      catch (error) { alert("Erro ao excluir: " + error.message); }
    }
  };

  // --- Formas de Pagamento ---
  const handleAddPm = async (e) => {
    e.preventDefault();
    if (!newPmName.trim()) return;
    setPmLoading(true);
    try {
      await addPaymentMethod(tenantId, newPmName.trim());
      setNewPmName('');
      loadData();
    } catch (error) {
      alert("Erro: " + error.message);
    } finally {
      setPmLoading(false);
    }
  };

  const handleDeletePm = async (id) => {
    if (window.confirm("Remover esta forma de pagamento?")) {
      try { await deletePaymentMethod(id); loadData(); }
      catch (error) { alert("Erro: " + error.message); }
    }
  };

  if (loading) return <div className="p-8 text-center animate-pulse text-slate-500">Carregando painel financeiro...</div>;

  const QUICK_FILTERS = [
    { key: 'hoje', label: 'Hoje' },
    { key: 'semana', label: 'Esta Semana' },
    { key: 'mes', label: 'Este Mês' },
    { key: 'ano', label: 'Este Ano' },
    { key: 'tudo', label: 'Tudo' },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">

      {/* Cabeçalho + Receita */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <DollarSign className="text-emerald-600" /> Gestão Financeira
          </h2>
          <p className="text-slate-500">Catálogo de serviços, vendas e formas de pagamento</p>
        </div>

        {/* Card de Receita com Filtros */}
        <div className="bg-white border border-emerald-100 rounded-2xl shadow-sm p-4 w-full md:w-auto min-w-[320px]">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-emerald-100 p-2 rounded-full text-emerald-600"><TrendingUp size={20} /></div>
            <div>
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Receita no Período</p>
              <p className="text-2xl font-black text-slate-800">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(filteredRevenue.total)}
              </p>
              <p className="text-[11px] text-slate-400">{filteredRevenue.count} venda(s) no período</p>
            </div>
          </div>

          {/* Filtros rápidos */}
          <div className="flex flex-wrap gap-1 mb-2">
            {QUICK_FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => { setQuickFilter(f.key); setUseCustom(false); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  !useCustom && quickFilter === f.key
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >{f.label}</button>
            ))}
            <button
              onClick={() => setUseCustom(!useCustom)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                useCustom ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Calendar size={11} /> Período
            </button>
          </div>

          {/* Seleção de período personalizado */}
          {useCustom && (
            <div className="flex gap-2 mt-2 animate-in fade-in">
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">De</label>
                <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                  className="w-full p-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Até</label>
                <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                  className="w-full p-1.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto">
        {[
          { key: 'catalogo', icon: Tag, label: 'Catálogo de Serviços' },
          { key: 'extrato', icon: ListIcon, label: 'Extrato de Vendas' },
          { key: 'pagamentos', icon: CreditCard, label: 'Formas de Pagamento' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-4 font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'border-primary-600 text-primary-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* === ABA: CATÁLOGO === */}
      {activeTab === 'catalogo' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-700">Serviços e Pacotes Oferecidos ({services.length})</h3>
            <button
              onClick={() => {
                if (showNewService) {
                  setShowNewService(false);
                  setNewService({ name: '', price: '', totalSessions: '1', description: '' });
                } else {
                  setNewService({ name: '', price: '', totalSessions: '1', description: '' });
                  setShowNewService(true);
                }
              }}
              className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all active:scale-95 text-sm"
            >
              {showNewService ? 'Cancelar' : <><Plus size={16}/> Novo Serviço</>}
            </button>
          </div>

          {showNewService && (
            <form onSubmit={handleAddService} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in slide-in-from-top-4">
              <h4 className="font-bold text-slate-800 mb-4">Adicionar ao Catálogo</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome do Serviço/Pacote</label>
                  <input type="text" required placeholder="Ex: Botox 50U" value={newService.name} onChange={e => setNewService({...newService, name: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor (R$)</label>
                  <input type="number" required min="0" step="0.01" placeholder="Ex: 800.00" value={newService.price} onChange={e => setNewService({...newService, price: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Qtd de Sessões</label>
                  <input type="number" required min="1" value={newService.totalSessions} onChange={e => setNewService({...newService, totalSessions: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descrição Opcional</label>
                  <input type="text" placeholder="Ex: Aplicação terço superior..." value={newService.description} onChange={e => setNewService({...newService, description: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none"/>
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="bg-primary-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-primary-700">
                  Salvar Serviço
                </button>
              </div>
            </form>
          )}

          {services.length === 0 ? (
            <div className="text-center p-12 bg-slate-50 rounded-2xl border border-slate-200 border-dashed text-slate-500">
              Seu catálogo está vazio. Adicione procedimentos para vender aos pacientes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map(s => (
                <div key={s.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-slate-800">{s.name}</h4>
                      <div className="flex items-center gap-1">
                        <button onClick={() => handleEditClick(s)} className="text-slate-400 hover:text-blue-500 transition-colors p-1 bg-slate-50 rounded-md"><Edit2 size={15} /></button>
                        <button onClick={() => handleDeleteService(s.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1 bg-slate-50 rounded-md"><Trash2 size={15} /></button>
                      </div>
                    </div>
                    {s.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2">{s.description}</p>}
                    <span className="inline-block bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded font-medium mb-4">
                      {s.totalSessions} {s.totalSessions > 1 ? 'Sessões' : 'Sessão'}
                    </span>
                  </div>
                  <div className="text-xl font-black text-emerald-600 border-t border-slate-100 pt-3">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(s.price)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === ABA: EXTRATO === */}
      {activeTab === 'extrato' && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {transactions.length === 0 ? (
              <div className="p-12 text-center text-slate-500">Nenhuma venda registrada ainda.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-4">Data</th>
                      <th className="px-4 py-4">Paciente</th>
                      <th className="px-4 py-4">Serviço/Pacote</th>
                      <th className="px-4 py-4">Pagamento</th>
                      <th className="px-4 py-4">Status</th>
                      <th className="px-4 py-4 text-emerald-600">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transactions.map(t => {
                      const statusCfg = STATUS_CONFIG[t.paymentStatus] || STATUS_CONFIG['pago'];
                      const StatusIcon = statusCfg.icon;
                      return (
                        <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-medium text-slate-600 whitespace-nowrap">
                            {new Date(t.createdAt).toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">{t.patientName || '—'}</p>
                            {t.patientPhone && <p className="text-xs text-slate-400">{t.patientPhone}</p>}
                          </td>
                          <td className="px-4 py-3 text-slate-700 font-medium">{t.serviceName}</td>
                          <td className="px-4 py-3 text-slate-500">
                            {t.paymentMethod || '—'}
                            {t.installments > 1 && <span className="text-xs ml-1">({t.installments}x)</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${statusCfg.bg} ${statusCfg.color}`}>
                              <StatusIcon size={11} /> {statusCfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-emerald-600 whitespace-nowrap">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(t.valuePaid)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* === ABA: FORMAS DE PAGAMENTO === */}
      {activeTab === 'pagamentos' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div>
            <h3 className="font-bold text-slate-700 mb-1">Formas de Pagamento Aceitas</h3>
            <p className="text-sm text-slate-500">Configure quais métodos de pagamento a clínica aceita. Eles aparecerão como opções ao registrar uma venda.</p>
          </div>

          {/* Form de cadastro */}
          <form onSubmit={handleAddPm} className="flex gap-3">
            <input
              type="text"
              value={newPmName}
              onChange={e => setNewPmName(e.target.value)}
              placeholder="Ex: Cartão de Crédito, Pix, Dinheiro..."
              className="flex-1 p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none text-sm"
            />
            <button type="submit" disabled={pmLoading || !newPmName.trim()}
              className="bg-primary-600 text-white px-5 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-primary-700 transition-all disabled:opacity-50">
              <Plus size={18} /> Adicionar
            </button>
          </form>

          {/* Lista */}
          {paymentMethods.length === 0 ? (
            <div className="text-center p-12 bg-slate-50 rounded-2xl border border-slate-200 border-dashed text-slate-500">
              Nenhuma forma de pagamento cadastrada. Adicione acima.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {paymentMethods.map(pm => (
                <div key={pm.id} className="bg-white border border-slate-200 rounded-xl p-4 flex justify-between items-center shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary-50 p-2 rounded-full text-primary-600"><CreditCard size={18} /></div>
                    <span className="font-semibold text-slate-800">{pm.name}</span>
                  </div>
                  <button onClick={() => handleDeletePm(pm.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1.5 rounded-lg hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          MODAL DE EDIÇÃO DE SERVIÇO — sempre visível, sobre o conteúdo
      ============================================================ */}
      {editModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
          {/* Overlay escuro */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setEditModal(null)}
          />

          {/* Painel do modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md animate-in slide-in-from-bottom-6 duration-300">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit2 size={18} className="text-primary-600" />
                <h3 className="font-bold text-slate-800">Editar Serviço</h3>
              </div>
              <button
                onClick={() => setEditModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome do Serviço/Pacote</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={editModal.name}
                  onChange={e => setEditModal({ ...editModal, name: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor (R$)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={editModal.price}
                    onChange={e => setEditModal({ ...editModal, price: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Sessões</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={editModal.totalSessions}
                    onChange={e => setEditModal({ ...editModal, totalSessions: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descrição (opcional)</label>
                <input
                  type="text"
                  value={editModal.description}
                  onChange={e => setEditModal({ ...editModal, description: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
                />
              </div>

              {/* Ações */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold transition-colors shadow-md shadow-primary-500/30"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
