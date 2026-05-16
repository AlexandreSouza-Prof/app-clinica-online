import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, Camera, Calendar, FileText, CheckCircle2, X, LayoutGrid, List, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, DollarSign, Tag, Check } from 'lucide-react';
import { getPatient, deletePatient, getSessionsByPatient, getAllPackages, getServices, sellPackage, getPaymentMethods } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

const SessionMediaCarousel = ({ urls, onImageClick }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!urls || urls.length === 0) return null;

  const currentUrl = urls[currentIndex];
  const isVideo = currentUrl.match(/\.(mp4|webm|mov|avi)($|\?)/i);

  const next = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % urls.length);
  };

  const prev = (e) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + urls.length) % urls.length);
  };

  return (
    <div className="relative w-36 h-36 rounded-lg border border-slate-200 overflow-hidden group shrink-0">
      {isVideo ? (
        <div 
          className="w-full h-full cursor-pointer relative"
          onClick={() => onImageClick(currentUrl)}
        >
          <video src={currentUrl} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
            <Camera size={24} className="text-white opacity-80" />
          </div>
          <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] px-1 rounded uppercase font-bold">Vídeo</span>
        </div>
      ) : (
        <img 
          src={currentUrl} 
          alt={`Mídia ${currentIndex + 1}`} 
          onClick={() => onImageClick(currentUrl)}
          className="w-full h-full object-cover cursor-zoom-in hover:opacity-80 transition-opacity" 
        />
      )}

      {urls.length > 1 && (
        <>
          <button 
            onClick={prev}
            className="absolute left-1 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 md:p-1 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            onClick={next}
            className="absolute right-1 top-1/2 -translate-y-1/2 bg-black/50 text-white p-1.5 md:p-1 rounded-full opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute top-2 right-2 bg-black/60 text-white text-[9px] px-2 py-0.5 rounded-full font-medium shadow-sm">
            {currentIndex + 1} / {urls.length}
          </div>
        </>
      )}
    </div>
  );
};

const PackageCard = ({ p, finished = false }) => (
  <div className={`rounded-xl p-5 shadow-sm border ${finished ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200'}`}>
    <div className="flex justify-between items-start mb-3">
      <div>
        <h4 className={`font-bold ${finished ? 'text-slate-500' : 'text-slate-800'}`}>{p.serviceName}</h4>
        <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded font-medium mt-1 inline-block">
          Comprado em: {new Date(p.createdAt).toLocaleDateString('pt-BR')}
        </span>
      </div>
      {finished && (
        <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-200 text-slate-500 uppercase tracking-wide">Concluído</span>
      )}
    </div>

    <div className={`rounded-lg p-4 border flex items-center justify-between mb-3 ${finished ? 'bg-slate-100 border-slate-200' : 'bg-emerald-50 border-emerald-100'}`}>
      <div>
        <p className={`text-xs font-bold uppercase mb-1 ${finished ? 'text-slate-500' : 'text-emerald-800'}`}>Sessões Utilizadas</p>
        <p className={`text-2xl font-black ${finished ? 'text-slate-600' : 'text-emerald-600'}`}>
          {p.totalSessions - p.remainingSessions}
          <span className={`text-sm font-medium ml-1 ${finished ? 'text-slate-400' : 'text-emerald-700/60'}`}>/ {p.totalSessions}</span>
        </p>
      </div>
      {p.paymentStatus && (
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${
          p.paymentStatus === 'pago' ? 'bg-emerald-100 text-emerald-700'
          : p.paymentStatus === 'pendente' ? 'bg-amber-100 text-amber-700'
          : 'bg-red-100 text-red-700'
        }`}>
          {p.paymentStatus === 'pago' ? 'Pago' : p.paymentStatus === 'pendente' ? 'Pendente' : 'Cancelado'}
        </span>
      )}
    </div>

    {p.usageHistory && p.usageHistory.length > 0 && (
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Histórico de Sessões</p>
        <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
          {[...p.usageHistory]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((u, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-slate-600 bg-white rounded-lg px-3 py-1.5 border border-slate-100">
                <Calendar size={11} className="text-slate-400 shrink-0" />
                <span>
                  <strong>{new Date(u.date).toLocaleDateString('pt-BR')}</strong>
                  {' '}às {new Date(u.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))
          }
        </div>
      </div>
    )}
  </div>
);

export default function PatientDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const [patient, setPatient] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isExpanded, setIsExpanded] = useState(false);
  
  const [activeTab, setActiveTab] = useState('historico');
  const [packages, setPackages] = useState([]); // todos os pacotes
  const [services, setServices] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [showSellForm, setShowSellForm] = useState(false);
  const [sellForm, setSellForm] = useState({
    serviceId: '', valuePaid: '',
    paymentMethod: '', installments: '1', paymentStatus: 'pago'
  });

  const totalPages = Math.ceil(sessions.length / itemsPerPage);
  const paginatedSessions = sessions.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1);
  };

  useEffect(() => {
    if (!tenantId) return;
    const loadData = async () => {
      const p = await getPatient(id, tenantId);
      if (!p) {
        alert('Paciente não encontrada.');
        navigate('/');
        return;
      }
      setPatient(p);
      const s = await getSessionsByPatient(tenantId, id);
      setSessions(s);
      const [pkgs, svcs] = await Promise.all([
        getAllPackages(id),
        getServices(tenantId)
      ]);
      setPackages(pkgs);
      setServices(svcs);
      const pm = await getPaymentMethods(tenantId);
      setPaymentMethods(pm);
      setLoading(false);
    };
    loadData();
  }, [id, navigate]);

  const handleDelete = async () => {
    if (window.confirm(`Tem certeza que deseja excluir a paciente ${patient.name} e todo o seu histórico?`)) {
      await deletePatient(id);
      alert('Paciente excluída com sucesso.');
      navigate('/');
    }
  };

  const handleSellPackage = async (e) => {
    e.preventDefault();
    if (!sellForm.serviceId || !sellForm.valuePaid) return alert("Preencha todos os campos.");
    const svc = services.find(s => s.id === sellForm.serviceId);
    if (!svc) return;
    try {
      await sellPackage(tenantId, id, {
        serviceId: svc.id,
        serviceName: svc.name,
        totalSessions: Number(svc.totalSessions),
        valuePaid: Number(sellForm.valuePaid),
        patientName: patient?.name || '',
        patientPhone: patient?.contact || '',
        paymentMethod: sellForm.paymentMethod,
        installments: Number(sellForm.installments) || 1,
        paymentStatus: sellForm.paymentStatus,
      });
      setShowSellForm(false);
      setSellForm({ serviceId: '', valuePaid: '', paymentMethod: '', installments: '1', paymentStatus: 'pago' });
      const pkgs = await getAllPackages(id);
      setPackages(pkgs);
      alert("Venda registrada com sucesso!");
    } catch (error) {
      alert("Erro ao registrar venda: " + error.message);
    }
  };

  if (loading || !patient) return <div className="text-center p-8 text-slate-500 animate-pulse">Carregando Ficha Médica...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/')} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Ficha da Paciente</h2>
        </div>
      </div>

      {/* CRM Dashboard */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
         <div className="bg-slate-50 p-6 border-b border-slate-200 flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div>
               <h3 className="text-2xl font-bold text-primary-700">{patient.name}</h3>
               <p className="text-slate-500 font-medium">{patient.contact}</p>
            </div>
            <div className="flex gap-2">
               <button onClick={() => navigate(`/patient/edit/${id}`)} className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
                 <Edit3 size={16} /> Editar Dados
               </button>
               <button onClick={handleDelete} className="bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
                 <Trash2 size={16} /> Excluir
               </button>
            </div>
         </div>

         {/* Expand Toggle Button */}
         <button 
           onClick={() => setIsExpanded(!isExpanded)}
           className="w-full flex items-center justify-center gap-2 py-3 bg-white hover:bg-slate-50 text-slate-500 font-medium text-sm transition-colors border-b border-slate-100"
         >
           {isExpanded ? (
             <><ChevronUp size={16} /> Ocultar Dados Cadastrais</>
           ) : (
             <><ChevronDown size={16} /> Expandir Dados Cadastrais</>
           )}
         </button>

         {isExpanded && (
           <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-4 duration-300">
              <div className="md:col-span-2 mb-2 pb-4 border-b border-slate-100">
                 <h4 className="font-semibold text-slate-800 mb-2">Dados Gerais</h4>
                 <div className="text-sm text-slate-600 space-y-1">
                   <p><strong>CPF:</strong> {patient.cpf || 'Não informado'}</p>
                   <p><strong>E-mail:</strong> {patient.email || patient.fullProfile?.email || 'Não informado'}</p>
                   {patient.street && (
                     <p><strong>Endereço:</strong> {patient.street}, {patient.number} - {patient.neighborhood} • {patient.city}/{patient.state}</p>
                   )}
                 </div>
              </div>
              
              <div>
                <h4 className="font-semibold text-slate-800 mb-3 border-b border-slate-100 pb-2">Dados Clínicos</h4>
                <ul className="space-y-2 text-sm">
                  <li className="flex justify-between">
                    <span className="text-slate-500">Nascimento</span> 
                    <span className="font-medium text-slate-800">
                      {patient.dob ? new Date(patient.dob + 'T00:00:00').toLocaleDateString('pt-BR') : '--'}
                    </span>
                  </li>
                  <li className="flex justify-between"><span className="text-slate-500">Peso</span> <span className="font-medium text-slate-800">{patient.weight ? `${patient.weight} kg` : '--'}</span></li>
                  <li className="flex justify-between"><span className="text-slate-500">Altura</span> <span className="font-medium text-slate-800">{patient.height ? `${patient.height} m` : '--'}</span></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-800 mb-3 border-b border-slate-100 pb-2">Anamnese</h4>
                <ul className="space-y-2 text-sm">
                  <li className="flex justify-between"><span className="text-slate-500">Alergias</span> <span className="font-medium text-slate-800">{patient.hasAllergy ? patient.allergyDetails : 'Nenhuma'}</span></li>
                  <li className="flex justify-between"><span className="text-slate-500">Cirurgias</span> <span className="font-medium text-slate-800">{patient.hasSurgery ? patient.surgeryDetails : 'Nenhuma'}</span></li>
                  <li className="flex justify-between"><span className="text-slate-500">Medicamentos</span> <span className="font-medium text-slate-800">{patient.hasMedication ? patient.medicationDetails : 'Nenhum'}</span></li>
                  <li className="flex justify-between mt-2 pt-2 border-t border-slate-100">
                    <span className="text-slate-500">Termo LGPD</span> 
                    {patient.imageConsent ? <span className="text-green-600 flex items-center gap-1"><CheckCircle2 size={14}/> Assinado</span> : <span className="text-red-500 font-medium">Pendente</span>}
                  </li>
                </ul>
              </div>
           </div>
         )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mt-6">
        <button 
          onClick={() => setActiveTab('historico')}
          className={`px-6 py-4 font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'historico' ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <FileText size={18} /> Histórico Clínico
        </button>
        <button 
          onClick={() => setActiveTab('financeiro')}
          className={`px-6 py-4 font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'financeiro' ? 'border-primary-600 text-primary-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
        >
          <DollarSign size={18} /> Pacotes
        </button>
      </div>

      {activeTab === 'historico' && (
        <>
          {/* Action Area */}
          <div className="flex justify-end mt-4">
             <button onClick={() => navigate(`/session/new/${id}`)} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-6 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-primary-500/30">
               <Camera size={20} />
               Iniciar Novo Atendimento
             </button>
          </div>

          {/* History Area */}
          <div className="space-y-4 mt-6">
         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
           <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
             <FileText className="text-primary-600" /> Histórico de Prontuários ({sessions.length})
           </h3>
           <div className="flex flex-wrap items-center gap-4">
             <div className="flex items-center gap-2 text-sm text-slate-600">
               <label htmlFor="perPage">Exibir:</label>
               <select 
                 id="perPage" 
                 value={itemsPerPage} 
                 onChange={handleItemsPerPageChange}
                 className="bg-white border border-slate-200 rounded-md px-2 py-1 outline-none focus:border-primary-500 font-medium"
               >
                 <option value={5}>5</option>
                 <option value={10}>10</option>
                 <option value={20}>20</option>
                 <option value={50}>50</option>
                 <option value={sessions.length || 100}>Todos</option>
               </select>
             </div>
             <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
               <button 
                 onClick={() => setViewMode('list')} 
                 className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white shadow-sm text-primary-600' : 'text-slate-500 hover:text-slate-700'}`}
                 title="Visualização em Lista"
               >
                 <List size={18} />
               </button>
               <button 
                 onClick={() => setViewMode('grid')} 
                 className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary-600' : 'text-slate-500 hover:text-slate-700'}`}
                 title="Visualização em Grade"
               >
                 <LayoutGrid size={18} />
               </button>
             </div>
           </div>
         </div>
         
         {sessions.length === 0 ? (
           <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center text-slate-500">
              Nenhum atendimento registrado para esta paciente ainda.
           </div>
         ) : (
           <div className="space-y-4">
             <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "space-y-4"}>
               {paginatedSessions.map(s => {
                 const d = new Date(s.date);
               return (
                 <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                         <div className="flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                           <Calendar size={14} /> {d.toLocaleDateString('pt-BR')}
                         </div>
                       {s.locked && <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-100 px-2 py-0.5 rounded flex items-center gap-1"><CheckCircle2 size={10} /> Arquivado (Imutável)</span>}
                    </div>
                    <div className="flex flex-col sm:flex-row gap-6">
                      {((s.imageUrls && s.imageUrls.length > 0) || s.imageUrl) && (
                        <div>
                          <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">
                            {(s.imageUrls?.length > 1) ? 'Arquivos de Mídia' : 'Arquivo de Mídia'}
                          </p>
                          <SessionMediaCarousel 
                            urls={s.imageUrls?.length > 0 ? s.imageUrls : [s.imageUrl]} 
                            onImageClick={setSelectedImage} 
                          />
                        </div>
                      )}
                      
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Procedimento Realizado</p>
                        <div className="max-h-32 overflow-y-auto custom-scrollbar pr-2">
                          <p className="text-slate-700 text-sm whitespace-pre-wrap">{s.notes}</p>
                        </div>
                      </div>
                    </div>
                 </div>
               );
             })}
             </div>
             
             {totalPages > 1 && (
               <div className="flex justify-between items-center bg-white p-4 border border-slate-200 rounded-xl mt-4">
                 <span className="text-sm text-slate-500 font-medium">
                   Página {currentPage} de {totalPages}
                 </span>
                 <div className="flex items-center gap-2">
                   <button 
                     onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                     disabled={currentPage === 1}
                     className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                     title="Página Anterior"
                   >
                     <ChevronLeft size={18} />
                   </button>
                   <button 
                     onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                     disabled={currentPage === totalPages}
                     className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                     title="Próxima Página"
                   >
                     <ChevronRight size={18} />
                   </button>
                 </div>
               </div>
              )}
            </div>
          )}
          </div>
        </>
      )}

      {activeTab === 'financeiro' && (
        <div className="space-y-6 mt-4 animate-in fade-in duration-300">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-700 flex items-center gap-2"><Tag className="text-emerald-600"/> Pacotes Ativos ({packages.length})</h3>
            <button 
              onClick={() => setShowSellForm(!showSellForm)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-all active:scale-95 text-sm shadow-md shadow-emerald-500/30"
            >
              {showSellForm ? 'Cancelar' : <><DollarSign size={16}/> Pacotes/Serviços</>}
            </button>
          </div>

          {showSellForm && (
            <form onSubmit={handleSellPackage} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm animate-in slide-in-from-top-4">
              <h4 className="font-bold text-slate-800 mb-4">Nova Venda</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Serviço do Catálogo</label>
                  <select
                    required
                    value={sellForm.serviceId}
                    onChange={e => {
                      const svc = services.find(s => s.id === e.target.value);
                      setSellForm({ ...sellForm, serviceId: e.target.value, valuePaid: svc ? svc.price : '' });
                    }}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  >
                    <option value="">-- Escolha um Serviço --</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} ({s.totalSessions}x) - R$ {s.price}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Valor Total (R$)</label>
                  <input type="number" required min="0" step="0.01" value={sellForm.valuePaid} onChange={e => setSellForm({...sellForm, valuePaid: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"/>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Forma de Pagamento</label>
                  <select
                    value={sellForm.paymentMethod}
                    onChange={e => setSellForm({...sellForm, paymentMethod: e.target.value})}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                  >
                    <option value="">-- Selecione --</option>
                    {paymentMethods.map(pm => <option key={pm.id} value={pm.name}>{pm.name}</option>)}
                    {paymentMethods.length === 0 && <option disabled>Cadastre formas em Financeiro</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Parcelas</label>
                  <input type="number" min="1" max="48" value={sellForm.installments} onChange={e => setSellForm({...sellForm, installments: e.target.value})} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"/>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Status do Pagamento</label>
                  <div className="flex gap-3">
                    {[['pago','Pago','emerald'], ['pendente','Pendente','amber'], ['cancelado','Cancelado','red']].map(([val, label, color]) => (
                      <label key={val} className="flex-1 cursor-pointer">
                        <input type="radio" name="payStatus" value={val} checked={sellForm.paymentStatus === val} onChange={() => setSellForm({...sellForm, paymentStatus: val})} className="sr-only" />
                        <div className={`text-center py-2.5 rounded-xl border-2 text-sm font-bold transition-all ${
                          sellForm.paymentStatus === val
                            ? `border-${color}-500 bg-${color}-50 text-${color}-700`
                            : 'border-slate-200 text-slate-500 hover:border-slate-300'
                        }`}>{label}</div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="submit" className="bg-emerald-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-emerald-700 flex items-center gap-2">
                  <Check size={18}/> Confirmar Venda
                </button>
              </div>
            </form>
          )}

          {/* Pacotes Ativos */}
          {(() => {
            const active = packages.filter(p => p.remainingSessions > 0);
            const finished = packages.filter(p => p.remainingSessions <= 0);
            return (
              <>
                {active.length === 0 && finished.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 border-dashed rounded-xl p-8 text-center text-slate-500">
                    A paciente não possui nenhum pacote registrado.
                  </div>
                ) : (
                  <>
                    {active.length > 0 && (
                      <>
                        <h4 className="font-bold text-slate-600 flex items-center gap-2 text-sm uppercase tracking-wider">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Pacotes Ativos ({active.length})
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {active.map(p => <PackageCard key={p.id} p={p} />)}
                        </div>
                      </>
                    )}

                    {finished.length > 0 && (
                      <>
                        <h4 className="font-bold text-slate-600 flex items-center gap-2 text-sm uppercase tracking-wider mt-4">
                          <span className="w-2 h-2 rounded-full bg-slate-400 inline-block"></span> Histórico de Pacotes Concluídos ({finished.length})
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {finished.map(p => <PackageCard key={p.id} p={p} finished />)}
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* Modal de Visualização de Foto (Lightbox) */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-300"
          onClick={() => setSelectedImage(null)}
        >
          <button 
            className="absolute top-6 right-6 text-white hover:text-slate-300 transition-colors"
            onClick={() => setSelectedImage(null)}
          >
            <X size={32} />
          </button>
          {selectedImage.match(/\.(mp4|webm|mov|avi)($|\?)/i) ? (
            <video 
              src={selectedImage} 
              controls 
              autoPlay
              className="max-w-full max-h-[90vh] rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
            />
          ) : (
            <img 
              src={selectedImage} 
              alt="Visualização Ampliada" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300"
            />
          )}
        </div>
      )}
    </div>
  );
}
