import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPatients } from '../services/db';
import { Search, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function PatientsList() {
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenantId) return;
    getPatients(tenantId).then(data => {
      setPatients(data);
      setLoading(false);
    });
  }, [tenantId]);

  const filtered = patients.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Pacientes</h2>
          <p className="text-slate-500">Gerencie os prontuários e sessões.</p>
        </div>
        <button onClick={() => navigate('/patient/new')} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-5 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm shadow-primary-500/30">
          <UserPlus size={20} />
          Novo Paciente
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Buscar paciente..." 
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white shadow-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        {loading ? (
           <div className="p-8 text-center text-slate-400">Carregando pacientes...</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <li className="p-8 text-center text-slate-500">Nenhum paciente encontrado.</li>
            ) : (
              filtered.map(patient => (
                <li key={patient.id} onClick={() => navigate(`/patient/${patient.id}`)} className="p-4 hover:bg-slate-50 transition-colors flex justify-between items-center cursor-pointer active:bg-slate-100 group">
                  <div>
                    <h3 className="font-semibold text-slate-800 text-lg group-hover:text-primary-600 transition-colors">{patient.name}</h3>
                    <p className="text-sm text-slate-500">{patient.contact}</p>
                  </div>
                  <div className="text-right">
                    {patient.imageConsent ? (
                      <span className="inline-block px-2 py-1 bg-green-50 border border-green-200 text-green-700 text-xs font-medium rounded-md mb-1">Cedeu Imagem</span>
                    ) : (
                      <span className="inline-block px-2 py-1 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium rounded-md mb-1">Sem Imagem</span>
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
