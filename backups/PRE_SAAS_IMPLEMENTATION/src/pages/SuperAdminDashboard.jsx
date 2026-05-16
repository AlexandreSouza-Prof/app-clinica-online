import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, getDocs, query, orderBy, where, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Building2, Plus, ShieldAlert, Users, Edit2, X, Save, Trash2, Lock } from 'lucide-react';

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
  const [saNome, setSaNome] = useState('');
  const [superAdmins, setSuperAdmins] = useState([]);

  // Estado de edição de clínica
  const [editingClinica, setEditingClinica] = useState(null);
  const [editForm, setEditForm] = useState({});
  // Estado de confirmação de exclusão
  const [deletingClinica, setDeletingClinica] = useState(null);
  const [deletingSA, setDeletingSA] = useState(null);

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
    } catch (error) {
      console.error("Erro ao buscar dados:", error);
    } finally {
      setLoading(false);
    }
  }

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

  const handleDeleteClinica = (clinica) => {
    setDeletingClinica(clinica);
    setEditingClinica(null);
  };

  const confirmDelete = async () => {
    const clinica = deletingClinica;
    setDeletingClinica(null);
    try {
      await deleteDoc(doc(db, 'clinicas', clinica.id));
      if (clinica.adminId) {
        await deleteDoc(doc(db, 'usuarios', clinica.adminId));
      }
      setClinicas(prev => prev.filter(c => c.id !== clinica.id));
      alert(`✅ Clínica "${clinica.nome}" excluída com sucesso.`);
    } catch (error) {
      console.error('Erro ao excluir clínica:', error);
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
            <h1 className="text-3xl font-bold text-slate-800">Painel do Dono</h1>
            <p className="text-slate-500">Gestão global de clínicas e administradores.</p>
          </div>
          <button onClick={logout} className="px-4 py-2 border border-red-200 text-red-600 rounded-xl hover:bg-red-50 transition-colors">
            Sair
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 space-y-6">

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
                  <div className="md:col-span-2 flex justify-end gap-2 mt-2">
                    <button type="button" onClick={() => setShowNovaClinica(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                    <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50">
                      {isSubmitting ? 'Registrando...' : 'Criar Clínica'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Lista de Clínicas */}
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
                        <th className="pb-3 font-medium">Clínica</th>
                        <th className="pb-3 font-medium">E-mail / Login</th>
                        <th className="pb-3 font-medium">Cadastro</th>
                        <th className="pb-3 font-medium text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {clinicas.map(c => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3">
                            <p className="font-medium text-slate-800">{c.nome}</p>
                            <p className="text-[10px] text-slate-400 font-mono">{c.id}</p>
                          </td>
                          <td className="py-3 text-sm text-slate-600">{c.email || '—'}</td>
                          <td className="py-3 text-sm text-slate-500">
                            {c.criadoEm ? new Date(c.criadoEm).toLocaleDateString('pt-BR') : '—'}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditClinica(c)}
                                className="text-violet-600 text-sm font-medium hover:text-violet-800 flex items-center gap-1"
                              >
                                <Edit2 size={14} /> Editar
                              </button>
                              <button
                                onClick={() => handleDeleteClinica(c)}
                                className="text-red-500 text-sm font-medium hover:text-red-700 flex items-center gap-1"
                              >
                                <Trash2 size={14} /> Excluir
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {clinicas.length === 0 && (
                        <tr>
                          <td colSpan="4" className="py-8 text-center text-slate-500">Nenhuma clínica cadastrada ainda.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Painel de Super Admins */}
          <div>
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
          </div>
        </div>

      </div>
    </div>
  );
}
