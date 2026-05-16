import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, Camera, Calendar, Clock, FileText, CheckCircle2, X } from 'lucide-react';
import { getPatient, deletePatient, getSessionsByPatient } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

export default function PatientDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const [patient, setPatient] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);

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
               <p className="text-slate-500">{patient.contact} • {patient.cpf || 'Sem CPF'} • {patient.email || 'Sem e-mail'}</p>
               {patient.street && (
                 <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">
                   {patient.street}, {patient.number} - {patient.neighborhood} • {patient.city}/{patient.state}
                 </p>
               )}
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
         <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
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
      </div>

      {/* Action Area */}
      <div className="flex justify-end">
         <button onClick={() => navigate(`/session/new/${id}`)} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-6 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md shadow-primary-500/30">
           <Camera size={20} />
           Iniciar Novo Atendimento
         </button>
      </div>

      {/* History Area */}
      <div className="space-y-4">
         <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
           <FileText className="text-primary-600" /> Histórico de Prontuários ({sessions.length})
         </h3>
         
         {sessions.length === 0 ? (
           <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center text-slate-500">
              Nenhum atendimento registrado para esta paciente ainda.
           </div>
         ) : (
           <div className="space-y-4">
             {sessions.map(s => {
               const d = new Date(s.date);
               return (
                 <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                       <div className="flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                         <Calendar size={14} /> {d.toLocaleDateString('pt-BR')}
                         <Clock size={14} className="ml-2" /> {d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                       </div>
                       {s.locked && <span className="text-[10px] font-bold uppercase tracking-wider text-green-700 bg-green-100 px-2 py-0.5 rounded flex items-center gap-1"><CheckCircle2 size={10} /> Arquivado (Imutável)</span>}
                    </div>
                    
                    <p className="text-slate-700 whitespace-pre-wrap">{s.notes}</p>
                    
                    {s.imageUrl && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <p className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wide">Arquivo de Mídia</p>
                        {s.imageUrl.match(/\.(mp4|webm|mov|avi)($|\?)/i) ? (
                          <div 
                            className="relative w-32 h-32 rounded-lg border border-slate-200 cursor-pointer overflow-hidden group"
                            onClick={() => setSelectedImage(s.imageUrl)}
                          >
                            <video src={s.imageUrl} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                              <Camera size={24} className="text-white opacity-80" />
                            </div>
                            <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] px-1 rounded uppercase font-bold">Vídeo</span>
                          </div>
                        ) : (
                          <img 
                            src={s.imageUrl} 
                            alt="Registro Clínico" 
                            onClick={() => setSelectedImage(s.imageUrl)}
                            className="w-32 h-32 object-cover rounded-lg border border-slate-200 cursor-zoom-in hover:opacity-80 transition-opacity" 
                          />
                        )}
                      </div>
                    )}
                 </div>
               );
             })}
           </div>
         )}
      </div>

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
