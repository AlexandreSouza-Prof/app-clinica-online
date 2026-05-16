import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, getDocs, query, orderBy, where, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { deleteClinicaCompleta } from '../services/db';
import { Building2, Plus, ShieldAlert, Users, Edit2, X, Save, Trash2, Lock, Gem, RotateCcw, Calendar, CreditCard } from 'lucide-react';
import { addDoc, setDoc } from 'firebase/firestore';

const MASTER_EMAIL = 'alexandre.a.souza@gmail.com';

export default function SuperAdminDashboard() {
  const { userRole, logout, registerClinica, registerSuperAdmin } = useAuth();
  const [clinicas, setClinicas] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Estados do formulário de nova clínica
  const [showNovaClinica, setShowNovaClinica] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formClinica, setFormClinica] = useState({
    email: '', senha: '', nomeClinica: '', nomeAdmin: '',
    contato: '', telefone: '', endereco: '', documento: ''
  });

  // Estados do formulário de novo Super Admin
  const [showNovoSuperAdmin, setShowNovoSuperAdmin] = useState(false);
  const [saEmail, setSaEmail] = useState('');
  const [saSenha, setSaSenha] = useState('');
  const [resettingDate, setResettingDate] = useState(new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]);
  const [showResetModal, setShowResetModal] = useState(null); // ID da clínica para reset
  const [saNome, setSaNome] = useState('');
  const [superAdmins, setSuperAdmins] = useState([]);
  const [planos, setPlanos] = useState([]);
  const [activeTab, setActiveTab] = useState('clinicas'); // 'clinicas' | 'planos' | 'admins'

  // Estados do formulário de plano
  const [showNovoPlano, setShowNovoPlano] = useState(false);
  const [editingPlano, setEditingPlano] = useState(null);
  const [formPlano, setFormPlano] = useState({ 
    nome: '', valor: 0, 
    limites: { pacientes: 0, sessoes: 0, marketing: 0 }, 
    ativo: true 
  });

  // Estado de edição de clínica
  const [editingClinica, setEditingClinica] = useState(null);
  const [editForm, setEditForm] = useState({});
  // Estado de confirmação de exclusão
  const [deletingClinica, setDeletingClinica] = useState(null);
  const [deletingSA, setDeletingSA] = useState(null);
  const [isResetting, setIsResetting] = useState(null); // ID da clínica sendo resetada
  const [showPlanoModal, setShowPlanoModal] = useState(null); // Clínica sendo alterada o plano
  const [newPlanoId, setNewPlanoId] = useState('');

  useEffect(() => {
    if (userRole !== 'superadmin') return;
    fetchData();
  }, [userRole]);

  async function fetchData() {
    try {
      const qClinicas = query(collection(db, 'clinicas'), orderBy('criadoEm', 'desc'));
      const snapClinicas = await getDocs(qClinicas);
      setClinicas(snapClinicas.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const qSAs = query(collection(db, 'usuarios'), where('role', '==', 'superadmin'));
      const snapSAs = await getDocs(qSAs);
      setSuperAdmins(snapSAs.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const qPlanos = query(collection(db, 'planos'));
      const snapPlanos = await getDocs(qPlanos);
      const planosData = snapPlanos.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPlanos(planosData);

      // Seed inicial se não houver planos
      if (planosData.length === 0) {
        const seed = [
          { id: 'bronze', nome: 'Plano Bronze', valor: 0, limites: { pacientes: 5, sessoes: 10, marketing: 5 }, ativo: true },
          { id: 'prata', nome: 'Plano Prata', valor: 99.90, limites: { pacientes: 50, sessoes: 200, marketing: 30 }, ativo: true },
          { id: 'ouro', nome: 'Plano Ouro', valor: 199.90, limites: { pacientes: 200, sessoes: 500, marketing: 80 }, ativo: true }
        ];
        for (const p of seed) {
          await setDoc(doc(db, 'planos', p.id), p);
        }
        setPlanos(seed);
      }
    } catch (error) {
      console.error("Erro ao buscar dados:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleResetCotas = async () => {
    if (!showResetModal) return;
    const clinicaId = showResetModal;
    setIsResetting(clinicaId);
    try {
      const agora = new Date();
      const expira = new Date(resettingDate);
      
      await updateDoc(doc(db, 'clinicas', clinicaId), {
        contadores: { pacientes: 0, sessoes: 0, marketing: 0 },
        dataUltimaRenovacao: agora.toISOString(),
        dataExpiracao: expira.toISOString()
      });
      
      setClinicas(prev => prev.map(c => c.id === clinicaId ? { 
        ...c, 
        contadores: { pacientes: 0, sessoes: 0, marketing: 0 },
        dataUltimaRenovacao: agora.toISOString(),
        dataExpiracao: expira.toISOString()
      } : c));
      
      alert("✅ Cotas resetadas e datas atualizadas!");
      setShowResetModal(null);
    } catch (error) {
      alert("Erro ao resetar: " + error.message);
    } finally {
      setIsResetting(null);
    }
  };

  const handleSavePlano = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingPlano) {
        await updateDoc(doc(db, 'planos', editingPlano), formPlano);
        alert("✅ Plano atualizado!");
      } else {
        const newId = formPlano.nome.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(db, 'planos', newId), formPlano);
        alert("✅ Novo plano criado!");
      }
      setFormPlano({ nome: '', valor: 0, limites: { pacientes: 0, sessoes: 0, marketing: 0 }, ativo: true });
      setShowNovoPlano(false);
      setEditingPlano(null);
      fetchData();
    } catch (error) {
      alert("Erro ao salvar plano: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNovaClinica = async (e) => {
    e.preventDefault();
    const { email, senha, nomeClinica, nomeAdmin, contato, telefone, endereco, documento } = formClinica;
    if (senha.length < 6) return alert("A senha deve ter ao menos 6 caracteres.");
    
    setIsSubmitting(true);
    try {
      await registerClinica(email, senha, nomeClinica, nomeAdmin, { contato, telefone, endereco, documento });
      alert("✅ Clínica cadastrada com sucesso!");
      setFormClinica({ email: '', senha: '', nomeClinica: '', nomeAdmin: '', contato: '', telefone: '', endereco: '', documento: '' });
      setShowNovaClinica(false);
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Erro ao registrar clínica: " + error.message);
      setIsSubmitting(false);
    }
  };

  const handleNovoSuperAdmin = async (e) => {
    e.preventDefault();
    if (saSenha.length < 6) return alert("A senha deve ter ao menos 6 caracteres.");
    setIsSubmitting(true);
    try {
      await registerSuperAdmin(saEmail, saSenha, saNome);
      alert("✅ Super Admin registrado com sucesso!");
      setSaEmail(''); setSaSenha(''); setSaNome('');
      setShowNovoSuperAdmin(false);
      fetchData();
    } catch (error) {
      console.error(error);
      alert("Erro ao registrar super admin: " + error.message);
      setIsSubmitting(false);
    }
  };

  const handleEditClinica = (clinica) => {
    setEditingClinica(clinica.id);
    setEditForm({
      nome: clinica.nome || '',
      contato: clinica.contato || '',
      telefone: clinica.telefone || '',
      endereco: clinica.endereco || '',
      documento: clinica.documento || '',
      email: clinica.email || '',
      planoId: clinica.planoId || 'bronze',
      statusAssinatura: clinica.statusAssinatura || 'ativa',
    });
  };

  const handleSaveEdit = async () => {
    try {
      await updateDoc(doc(db, 'clinicas', editingClinica), editForm);
      setClinicas(prev => prev.map(c => c.id === editingClinica ? { ...c, ...editForm } : c));
      setEditingClinica(null);
      alert("✅ Clínica atualizada com sucesso!");
    } catch (error) {
      alert("Erro ao atualizar: " + error.message);
    }
  };

  const handleUpdatePlano = async () => {
    if (!showPlanoModal || !newPlanoId) return;
    try {
      await updateDoc(doc(db, 'clinicas', showPlanoModal), { planoId: newPlanoId });
      setClinicas(prev => prev.map(c => c.id === showPlanoModal ? { ...c, planoId: newPlanoId } : c));
      setShowPlanoModal(null);
      alert("✅ Plano atualizado com sucesso!");
    } catch (error) {
      alert("Erro ao atualizar plano: " + error.message);
    }
  };

  const handleDeleteClinica = (clinica) => {
    setDeletingClinica(clinica);
    setEditingClinica(null);
  };

  const confirmDelete = async () => {
    const clinica = deletingClinica;
    setDeletingClinica(null);
    try {
      await deleteClinicaCompleta(clinica.id, clinica.adminId);
      setClinicas(prev => prev.filter(c => c.id !== clinica.id));
      alert(`✅ Clínica "${clinica.nome}" e todos os seus registros foram excluídos com sucesso.`);
    } catch (error) {
      console.error('Erro ao excluir clínica e seus registros:', error);
      alert('Erro ao excluir: ' + error.message);
    }
  };

  const handleDeleteSA = (sa) => {
    if (sa.email === MASTER_EMAIL) return; // proteção — nunca pode excluir o master
    setDeletingSA(sa);
  };

  const confirmDeleteSA = async () => {
    const sa = deletingSA;
    setDeletingSA(null);
    try {
      await deleteDoc(doc(db, 'usuarios', sa.id));
      setSuperAdmins(prev => prev.filter(s => s.id !== sa.id));
      alert(`✅ Super Admin "${sa.nome}" removido.`);
    } catch (error) {
      console.error('Erro ao remover SA:', error);
      alert('Erro: ' + error.message);
    }
  };

  if (userRole !== 'superadmin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <ShieldAlert size={64} className="mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-gray-800">Acesso Negado</h1>
          <p className="text-gray-600 mb-4">Você não tem permissão de Super Administrador.</p>
          <button onClick={logout} className="px-4 py-2 bg-red-600 text-white rounded-md">Sair</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 pb-24">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Cabeçalho */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Painel de Administração</h1>
            <p className="text-slate-500">Gestão global de clínicas e administradores.</p>
          </div>
          <button onClick={logout} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors">
            Sair
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white p-1 rounded-xl shadow-sm border border-slate-200 w-fit">
          <button 
            onClick={() => setActiveTab('clinicas')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'clinicas' ? 'bg-violet-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Clínicas
          </button>
          <button 
            onClick={() => setActiveTab('planos')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'planos' ? 'bg-violet-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Planos SaaS
          </button>
          <button 
            onClick={() => setActiveTab('admins')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'admins' ? 'bg-violet-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            Super Admins
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8">
          
          <div className="space-y-6">

            {/* Modal de Confirmação de Exclusão */}
            {deletingClinica && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border-2 border-red-200">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                    <Trash2 size={22} className="text-red-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-800">Excluir Clínica</h3>
                    <p className="text-slate-600 mt-1">
                      Tem certeza que deseja excluir a clínica <strong>"{deletingClinica.nome}"</strong>?
                    </p>
                    <p className="text-sm text-red-600 mt-1">
                      ⚠️ Esta ação remove os dados da clínica e o acesso de login permanentemente.
                    </p>
                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={confirmDelete}
                        className="px-5 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors flex items-center gap-2"
                      >
                        <Trash2 size={16} /> Sim, excluir
                      </button>
                      <button
                        onClick={() => setDeletingClinica(null)}
                        className="px-5 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Modal de Edição */}
            {editingClinica && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-violet-200 animate-in fade-in slide-in-from-top-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Edit2 size={18} className="text-violet-600" /> Editar Clínica
                  </h2>
                  <button onClick={() => setEditingClinica(null)} className="p-1 text-slate-400 hover:text-slate-700">
                    <X size={20} />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'Nome da Clínica', key: 'nome' },
                    { label: 'E-mail de Acesso', key: 'email' },
                    { label: 'Pessoa de Contato', key: 'contato' },
                    { label: 'Telefone', key: 'telefone' },
                    { label: 'Endereço', key: 'endereco' },
                    { label: 'CPF / CNPJ', key: 'documento' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="block text-sm font-medium text-slate-700">{f.label}</label>
                      <input
                        type="text"
                        value={editForm[f.key] || ''}
                        onChange={e => setEditForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                        className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                  ))}
                  <div className="md:col-span-2 mt-4 pt-4 border-t border-slate-100">
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <ShieldAlert size={16} className="text-violet-600" /> Status da Assinatura
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Status Atual</label>
                        <select 
                          value={editForm.statusAssinatura}
                          onChange={e => setEditForm(prev => ({ ...prev, statusAssinatura: e.target.value }))}
                          className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="ativa">Ativa</option>
                          <option value="cancelada">Cancelada</option>
                          <option value="bloqueada">Bloqueada</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Data de Expiração (Cota)</label>
                        <input 
                          type="date"
                          value={editForm.dataExpiracao ? editForm.dataExpiracao.split('T')[0] : ''}
                          onChange={e => setEditForm(prev => ({ ...prev, dataExpiracao: new Date(e.target.value).toISOString() }))}
                          className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <button onClick={() => setEditingClinica(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                  <button onClick={handleSaveEdit} className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 flex items-center gap-2">
                    <Save size={16} /> Salvar Alterações
                  </button>
                </div>
              </div>
            )}

            {/* Formulário de Nova Clínica */}
            {showNovaClinica && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 animate-in fade-in slide-in-from-top-4">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Cadastrar Nova Clínica</h2>
                <form onSubmit={handleNovaClinica} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { label: 'Nome da Clínica *', key: 'nomeClinica', required: true },
                    { label: 'Nome do Administrador *', key: 'nomeAdmin', required: true },
                    { label: 'E-mail de Acesso *', key: 'email', type: 'email', required: true },
                    { label: 'Senha Inicial *', key: 'senha', type: 'password', required: true },
                    { label: 'Pessoa de Contato', key: 'contato' },
                    { label: 'Telefone / WhatsApp', key: 'telefone', type: 'tel' },
                    { label: 'Endereço', key: 'endereco' },
                    { label: 'CPF / CNPJ', key: 'documento' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="block text-sm font-medium text-slate-700">{f.label}</label>
                      <input
                        required={f.required}
                        type={f.type || 'text'}
                        value={formClinica[f.key]}
                        onChange={e => setFormClinica(prev => ({ ...prev, [f.key]: e.target.value }))}
                        className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-medium text-slate-700">Plano Inicial *</label>
                    <select 
                      required
                      value={formClinica.planoId || 'bronze'}
                      onChange={e => setFormClinica(prev => ({ ...prev, planoId: e.target.value }))}
                      className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      {planos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2 flex justify-end gap-2 mt-2">
                    <button type="button" onClick={() => setShowNovaClinica(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                    <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50">
                      {isSubmitting ? 'Registrando...' : 'Criar Clínica'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Lista de Clínicas (Tab 1) */}
            {activeTab === 'clinicas' && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Building2 className="text-violet-600" /> Clínicas Ativas ({clinicas.length})
                  </h2>
                  <button
                    onClick={() => { setShowNovaClinica(!showNovaClinica); setShowNovoSuperAdmin(false); setEditingClinica(null); }}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors"
                  >
                    <Plus size={18} /> Nova Clínica
                  </button>
                </div>

                {loading ? (
                  <p className="text-center text-slate-500 py-8 animate-pulse">Carregando...</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 text-sm">
                          <th className="pb-3 font-medium">Clínica / Plano</th>
                          <th className="pb-3 font-medium">Uso Atual</th>
                          <th className="pb-3 font-medium">Cronograma de Cotas</th>
                          <th className="pb-3 font-medium text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {clinicas.map(c => {
                          const plano = planos.find(p => p.id === c.planoId);
                          return (
                            <tr key={c.id} className="hover:bg-slate-50">
                              <td className="py-3">
                                <p className="font-bold text-slate-800">{c.nome}</p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5" title="ID da Clínica (Tenant ID)">ID: {c.id}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    c.planoId === 'ouro' ? 'bg-amber-100 text-amber-700' : 
                                    c.planoId === 'prata' ? 'bg-slate-100 text-slate-700' : 'bg-orange-50 text-orange-700'
                                  }`}>
                                    {plano?.nome || 'Sem Plano'}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    c.statusAssinatura === 'ativa' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                  }`}>
                                    {c.statusAssinatura || 'Inativa'}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3">
                                <div className="space-y-1">
                                  <p className="text-[10px] text-slate-500">Pacientes: <strong>{c.contadores?.pacientes || 0}</strong> / {plano?.limites?.pacientes || '?'}</p>
                                  <p className="text-[10px] text-slate-500">Sessões: <strong>{c.contadores?.sessoes || 0}</strong> / {plano?.limites?.sessoes || '?'}</p>
                                  <p className="text-[10px] text-slate-500">Marketing: <strong>{c.contadores?.marketing || 0}</strong> / {plano?.limites?.marketing || '?'}</p>
                                </div>
                              </td>
                              <td className="py-3 text-xs text-slate-500">
                                <div className="space-y-1">
                                  <p title="Data de Contratação Inicial">🆕 <strong>Contrato:</strong> {c.dataContratacao ? new Date(c.dataContratacao).toLocaleDateString('pt-BR') : '—'}</p>
                                  <p title="Última Renovação/Reset">🔄 <strong>Renovado:</strong> {c.dataUltimaRenovacao ? new Date(c.dataUltimaRenovacao).toLocaleDateString('pt-BR') : '—'}</p>
                                  <p title="Expiração da Cota Atual" className="text-violet-600 font-bold">⏳ <strong>Expira:</strong> { (c.dataExpiracao || c.proximaRenovacao) ? new Date(c.dataExpiracao || c.proximaRenovacao).toLocaleDateString('pt-BR') : '—'}</p>
                                </div>
                              </td>
                              <td className="py-3 text-right">
                                <div className="flex items-center justify-end gap-3">
                                  <button
                                    onClick={() => { 
                                      setShowPlanoModal(c.id); 
                                      setNewPlanoId(c.planoId || 'bronze'); 
                                    }}
                                    title="Alterar Plano"
                                    className="p-2 text-violet-600 hover:bg-violet-50 rounded-lg transition-colors"
                                  >
                                    <Gem size={16} />
                                  </button>
                                  <button
                                    onClick={() => setShowResetModal(c.id)}
                                    disabled={isResetting === c.id}
                                    title="Resetar Contadores & Datas"
                                    className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                                  >
                                    <RotateCcw size={16} className={isResetting === c.id ? 'animate-spin' : ''} />
                                  </button>
                                  <button
                                    onClick={() => handleEditClinica(c)}
                                    className="p-2 text-violet-600 hover:bg-violet-50 rounded-lg transition-colors"
                                  >
                                    <Edit2 size={16} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteClinica(c)}
                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Gestão de Planos (Tab 2) */}
            {activeTab === 'planos' && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Gem className="text-violet-600" /> Planos SaaS
                  </h2>
                  <button
                    onClick={() => { setShowNovoPlano(!showNovoPlano); setEditingPlano(null); setFormPlano({ nome: '', valor: 0, limites: { pacientes: 0, sessoes: 0, marketing: 0 }, ativo: true }); }}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors"
                  >
                    <Plus size={18} /> Novo Plano
                  </button>
                </div>

                {showNovoPlano && (
                  <form onSubmit={handleSavePlano} className="mb-8 p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                    <h3 className="font-bold text-slate-800">{editingPlano ? 'Editar Plano' : 'Criar Novo Plano'}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Nome do Plano</label>
                        <input required type="text" value={formPlano.nome} onChange={e => setFormPlano(p => ({...p, nome: e.target.value}))} className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Valor Mensal (R$)</label>
                        <input required type="number" step="0.01" value={formPlano.valor} onChange={e => setFormPlano(p => ({...p, valor: parseFloat(e.target.value)}))} className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Limite de Pacientes</label>
                        <input required type="number" value={formPlano.limites.pacientes} onChange={e => setFormPlano(p => ({...p, limites: {...p.limites, pacientes: parseInt(e.target.value)}}))} className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Limite de Sessões</label>
                        <input required type="number" value={formPlano.limites.sessoes} onChange={e => setFormPlano(p => ({...p, limites: {...p.limites, sessoes: parseInt(e.target.value)}}))} className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700">Cota Marketing Studio</label>
                        <input required type="number" value={formPlano.limites.marketing} onChange={e => setFormPlano(p => ({...p, limites: {...p.limites, marketing: parseInt(e.target.value)}}))} className="mt-1 w-full p-2 border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-violet-500" />
                      </div>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" checked={formPlano.ativo} onChange={e => setFormPlano(p => ({...p, ativo: e.target.checked}))} id="planoAtivo" />
                        <label htmlFor="planoAtivo" className="text-sm font-medium text-slate-700">Plano Ativo</label>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setShowNovoPlano(false)} className="px-4 py-2 text-slate-600">Cancelar</button>
                      <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-violet-600 text-white rounded-lg font-bold disabled:opacity-50">
                        {isSubmitting ? 'Salvando...' : 'Salvar Plano'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {planos.map(p => (
                    <div key={p.id} className="p-5 border border-slate-200 rounded-2xl bg-white shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                      <div className={`absolute top-0 left-0 w-full h-1 ${p.ativo ? 'bg-violet-600' : 'bg-slate-300'}`} />
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-bold text-slate-800">{p.nome}</h3>
                          <p className="text-lg font-black text-violet-600">R$ {p.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}<span className="text-[10px] font-normal text-slate-400">/mês</span></p>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => { setEditingPlano(p.id); setFormPlano(p); setShowNovoPlano(true); }} className="p-1.5 text-slate-400 hover:text-violet-600"><Edit2 size={14} /></button>
                          <button onClick={async () => { if(window.confirm('Excluir plano?')) { await deleteDoc(doc(db, 'planos', p.id)); fetchData(); } }} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={14} /></button>
                        </div>
                      </div>
                      <div className="space-y-2 text-xs text-slate-600">
                        <div className="flex justify-between"><span>Pacientes:</span> <strong>{p.limites.pacientes}</strong></div>
                        <div className="flex justify-between"><span>Sessões:</span> <strong>{p.limites.sessoes}</strong></div>
                        <div className="flex justify-between"><span>Marketing:</span> <strong>{p.limites.marketing}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Painel de Super Admins (Tab 3) */}
            {activeTab === 'admins' && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Users className="text-violet-600" /> Super Admins
                  </h2>
                  <button
                    onClick={() => { setShowNovoSuperAdmin(!showNovoSuperAdmin); setShowNovaClinica(false); }}
                    className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                </div>

                {showNovoSuperAdmin && (
                  <form onSubmit={handleNovoSuperAdmin} className="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3 animate-in fade-in zoom-in-95">
                    <input required type="text" placeholder="Nome" value={saNome} onChange={e => setSaNome(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500" />
                    <input required type="email" placeholder="E-mail" value={saEmail} onChange={e => setSaEmail(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500" />
                    <input required type="password" placeholder="Senha (min. 6 caracteres)" value={saSenha} onChange={e => setSaSenha(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-violet-500" />
                    <button type="submit" disabled={isSubmitting} className="w-full py-2 bg-violet-600 text-white rounded-lg text-sm font-bold disabled:opacity-50">
                      {isSubmitting ? 'Registrando...' : 'Registrar Super Admin'}
                    </button>
                  </form>
                )}

                {/* Modal confirmação exclusão de SA */}
                {deletingSA && (
                  <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-sm font-bold text-red-700">Remover Super Admin?</p>
                    <p className="text-xs text-red-600 mt-1">{deletingSA.nome} ({deletingSA.email})</p>
                    <div className="flex gap-2 mt-3">
                      <button onClick={confirmDeleteSA} className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700">
                        Sim, remover
                      </button>
                      <button onClick={() => setDeletingSA(null)} className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs hover:bg-slate-50">
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {superAdmins.map(sa => {
                    const isMaster = sa.email === MASTER_EMAIL;
                    return (
                      <div key={sa.id} className={`flex items-center gap-3 p-3 border rounded-xl ${isMaster ? 'border-amber-200 bg-amber-50' : 'border-slate-100'}`}>
                        <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold shrink-0">
                          {sa.nome?.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <p className="text-sm font-bold text-slate-800 truncate">{sa.nome}</p>
                            {isMaster && <Lock size={12} className="text-amber-500 shrink-0" />}
                          </div>
                          <p className="text-xs text-slate-500 truncate">{sa.email}</p>
                          {isMaster && <p className="text-[10px] text-amber-600 font-medium mt-0.5">Administrador Master — protegido</p>}
                        </div>
                        {!isMaster && (
                          <button
                            onClick={() => handleDeleteSA(sa)}
                            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                            title="Remover Super Admin"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Reset de Cotas (Global Overlay) */}
      {showResetModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 fade-in">
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 mb-6 mx-auto">
              <RotateCcw size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 text-center mb-2">Reset de Cotas</h3>
            <p className="text-slate-500 text-center mb-8">Isso zerará todos os contadores e atualizará a data de renovação da clínica.</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Nova Data de Expiração</label>
                <input 
                  type="date" 
                  value={resettingDate}
                  onChange={e => setResettingDate(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-700"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowResetModal(null)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
                Cancelar
              </button>
              <button onClick={handleResetCotas} disabled={isResetting} className="flex-1 py-3 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-all shadow-lg shadow-amber-600/20 disabled:opacity-50">
                {isResetting ? 'Resetando...' : 'Confirmar Reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Alteração de Plano */}
      {showPlanoModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 fade-in">
            <div className="w-16 h-16 bg-violet-100 rounded-full flex items-center justify-center text-violet-600 mb-6 mx-auto">
              <Gem size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 text-center mb-2">Alterar Plano</h3>
            <p className="text-slate-500 text-center mb-8">Selecione o novo plano para esta clínica.</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Selecione o Plano</label>
                <select 
                  value={newPlanoId}
                  onChange={e => setNewPlanoId(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-violet-500 font-bold text-slate-700"
                >
                  {planos.map(p => (
                    <option key={p.id} value={p.id}>{p.nome}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowPlanoModal(null)} className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
                Cancelar
              </button>
              <button onClick={handleUpdatePlano} className="flex-1 py-3 bg-violet-600 text-white rounded-xl font-bold hover:bg-violet-700 transition-all shadow-lg shadow-violet-600/20">
                Atualizar Plano
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
