import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, AlertTriangle } from 'lucide-react';
import { getPatients, checkConflict, addAppointment } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

export default function NewAppointment() {
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [conflict, setConflict] = useState(null);
  
  // Form State
  const [isNewPatient, setIsNewPatient] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [guestName, setGuestName] = useState('');
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [reason, setReason] = useState('Avaliação Facial');
  
  // Recurrence
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringCount, setRecurringCount] = useState(10); // Ex: package of 10 weeks

  useEffect(() => {
    if (tenantId) {
      getPatients(tenantId).then(setPatients);
    }
  }, [tenantId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tenantId) return;
    setConflict(null);
    setLoading(true);

    const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    if (toMins(endTime) <= toMins(startTime)) {
      setConflict({ type: 'validation', msg: 'A hora de fim não pode ser menor ou igual à hora de início.' });
      setLoading(false);
      return;
    }

    const title = isNewPatient ? guestName : patients.find(p => p.id === patientId)?.name || 'Sem Nome';
    
    // Verificar conflito de horário para este tenant
    const confl = await checkConflict(tenantId, date, startTime, endTime);
    if (confl) {
      setConflict({ type: 'conflict', msg: `Choque de horário com: ${confl.title} (${confl.startTime} às ${confl.endTime})`, id: confl.id });
      setLoading(false);
      return;
    }

    if (isRecurring) {
      // Create package logic
      let currentDate = new Date(date + 'T12:00:00');
      for (let i = 0; i < recurringCount; i++) {
        const iterDate = currentDate.toISOString().split('T')[0];
        await addAppointment(tenantId, {
          title,
          patientId: isNewPatient ? null : patientId,
          date: iterDate,
          startTime,
          endTime,
          reason,
          recurringSeries: true
        });
        currentDate.setDate(currentDate.getDate() + 7);
      }
      alert('Pacote agendado com sucesso!');
    } else {
      await addAppointment(tenantId, {
        title,
        patientId: isNewPatient ? null : patientId,
        date,
        startTime,
        endTime,
        reason
      });
      alert('Agendamento salvo com sucesso!');
    }
    
    setLoading(false);
    navigate('/agenda');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Novo Agendamento</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          
          {/* Identificação */}
          <section className="space-y-4">
             <div className="flex gap-4 mb-4">
               <label className="flex items-center gap-2 cursor-pointer">
                 <input type="radio" checked={!isNewPatient} onChange={() => setIsNewPatient(false)} className="text-primary-600 focus:ring-primary-500"/>
                 <span className="font-medium text-slate-700">Paciente Cadastrada</span>
               </label>
               <label className="flex items-center gap-2 cursor-pointer">
                 <input type="radio" checked={isNewPatient} onChange={() => setIsNewPatient(true)} className="text-primary-600 focus:ring-primary-500"/>
                 <span className="font-medium text-slate-700">Nova Avaliação (Avulso)</span>
               </label>
             </div>

             {isNewPatient ? (
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Contato</label>
                 <input required type="text" value={guestName} onChange={e => setGuestName(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Digite o nome..." />
               </div>
             ) : (
               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Selecione a Paciente</label>
                 <select required value={patientId} onChange={e => setPatientId(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none">
                   <option value="">Selecione...</option>
                   {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                 </select>
               </div>
             )}
          </section>

          {/* Horário */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-6">
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Data Inicial</label>
               <input required type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Início</label>
               <input required type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Fim</label>
               <input required type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
          </section>

          {/* Motivo */}
          <section className="border-t border-slate-100 pt-6">
            <label className="block text-sm font-medium text-slate-700 mb-1">Motivo / Procedimento</label>
            <input type="text" list="motivos" value={reason} onChange={e => setReason(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Ex: Botox, Peeling..." />
            <datalist id="motivos">
               <option value="Avaliação Facial" />
               <option value="Limpeza de Pele" />
               <option value="Toxina Botulínica" />
               <option value="Preenchimento" />
               <option value="Retorno" />
            </datalist>
          </section>

          {/* Pacote/Recorrência */}
          <section className="border-t border-slate-100 pt-6">
            <div className="bg-primary-50 p-4 rounded-xl border border-primary-100">
               <label className="flex items-center gap-3 cursor-pointer mb-3">
                 <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} className="w-5 h-5 rounded border-primary-300 text-primary-600 focus:ring-primary-500" />
                 <span className="font-medium text-primary-800">Agendamento em Pacote (Semanal)</span>
               </label>
               {isRecurring && (
                 <div className="pl-8 animate-in fade-in">
                   <label className="block text-sm font-medium text-primary-800 mb-1">Quantidade de Sessões (Semanas)</label>
                   <input type="number" min="2" max="52" value={recurringCount} onChange={e => setRecurringCount(parseInt(e.target.value))} className="w-24 p-2 rounded-lg border border-primary-200 outline-none" />
                 </div>
               )}
            </div>
          </section>

          {conflict && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 flex items-start gap-3 animate-in shake">
              <AlertTriangle size={20} className="shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">{conflict.type === 'conflict' ? 'Conflito de Horário detectado!' : 'Erro na Agenda'}</h4>
                <p className="text-sm">{conflict.msg}</p>
                {conflict.type === 'conflict' && (
                  <p 
                    className="text-sm mt-2 font-medium cursor-pointer underline hover:text-red-900" 
                    onClick={() => navigate(`/agenda/edit/${conflict.id}`)}
                  >
                    Abrir agenda que está ocupando este horário (Editar/Cancelar)
                  </p>
                )}
              </div>
            </div>
          )}

        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button type="submit" disabled={loading} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-xl font-bold flex justify-center items-center gap-2 active:scale-95 transition-all shadow-sm disabled:opacity-70">
            <Save size={20} />
            {loading ? 'Salvando...' : 'Confirmar Agenda'}
          </button>
        </div>
      </form>
    </div>
  );
}
