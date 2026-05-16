import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Trash2, AlertTriangle } from 'lucide-react';
import { getPatients, checkConflict, getAppointment, updateAppointment, deleteAppointment } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

export default function EditAppointment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(null);
  const [formData, setFormData] = useState({
    patientId: '',
    title: '',
    date: '',
    startTime: '',
    endTime: '',
    reason: ''
  });

  useEffect(() => {
    if (!tenantId) return;
    Promise.all([
      getPatients(tenantId),
      getAppointment(id, tenantId)
    ]).then(([pats, app]) => {
      setPatients(pats);
      if (app) setFormData(app);
      else {
        alert('Agendamento não encontrado.');
        navigate('/agenda');
      }
      setLoading(false);
    });
  }, [id, tenantId, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
      title: name === 'patientId' && value ? patients.find(p => p.id === value)?.name || '' : prev.title
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!tenantId) return;
    setSaving(true);
    setConflict(null);

    const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    if (toMins(formData.endTime) <= toMins(formData.startTime)) {
      setConflict({ type: 'validation', msg: 'A hora de fim não pode ser menor ou igual à hora de início.' });
      setSaving(false);
      return;
    }

    const confl = await checkConflict(tenantId, formData.date, formData.startTime, formData.endTime);
    if (confl && confl.id !== id) {
      setConflict({ type: 'conflict', msg: `Choque de horário com: ${confl.title} (${confl.startTime} às ${confl.endTime})`, id: confl.id });
      setSaving(false);
      return;
    }

    await updateAppointment(id, tenantId, formData);
    alert('Agendamento atualizado com sucesso!');
    navigate('/agenda');
  };

  const handleDelete = async () => {
    if (window.confirm("Deseja realmente cancelar este agendamento?")) {
      setSaving(true);
      await deleteAppointment(id, tenantId);
      alert('Agendamento cancelado.');
      navigate('/agenda');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Carregando...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Editar Agendamento</h2>
          <p className="text-sm text-slate-500">Paciente: {formData.title}</p>
        </div>
      </div>

      <form onSubmit={handleUpdate} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
               <input required type="date" name="date" value={formData.date} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Início</label>
               <input required type="time" name="startTime" value={formData.startTime} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1">Fim</label>
               <input required type="time" name="endTime" value={formData.endTime} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
             </div>
          </section>

          <section>
            <label className="block text-sm font-medium text-slate-700 mb-1">Motivo / Procedimento</label>
            <input required type="text" name="reason" value={formData.reason} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
          </section>
        </div>


        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between">
          <button type="button" onClick={handleDelete} disabled={saving} className="bg-red-100 hover:bg-red-200 text-red-700 px-5 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors disabled:opacity-50">
            <Trash2 size={20} />
            Cancelar Sessão
          </button>
          <button type="submit" disabled={saving} className="bg-primary-600 hover:bg-primary-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors shadow-sm disabled:opacity-50">
            <Save size={20} />
            Salvar
          </button>
        </div>
      </form>
    </div>
  );
}
