import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar as CalendarIcon, Plus, User, Clock, CalendarDays } from 'lucide-react';
import { getAppointmentsRange, deleteAppointment } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

const formatDate = (dateObj) => {
  return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
};

export default function Agenda() {
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const [date, setDate] = useState(formatDate(new Date()));
  const [viewMode, setViewMode] = useState('day'); // day, week, month, quarter, semester, year
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Calculate Range based on mode
  const { start, end } = useMemo(() => {
    const d = new Date(date + 'T12:00:00');
    let s, e;
    if (viewMode === 'day') {
      s = date;
      e = date;
    } else if (viewMode === 'week') {
      const day = d.getDay();
      const diff = d.getDate() - day; // Sunday start for week grid
      const startObj = new Date(d.setDate(diff));
      s = formatDate(startObj);
      e = formatDate(new Date(startObj.setDate(startObj.getDate() + 6)));
    } else if (viewMode === 'month') {
      s = formatDate(new Date(d.getFullYear(), d.getMonth(), 1));
      e = formatDate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    } else if (viewMode === 'quarter') {
      const q = Math.floor(d.getMonth() / 3);
      s = formatDate(new Date(d.getFullYear(), q * 3, 1));
      e = formatDate(new Date(d.getFullYear(), q * 3 + 3, 0));
    } else if (viewMode === 'semester') {
      const sem = Math.floor(d.getMonth() / 6);
      s = formatDate(new Date(d.getFullYear(), sem * 6, 1));
      e = formatDate(new Date(d.getFullYear(), sem * 6 + 6, 0));
    } else if (viewMode === 'year') {
      s = formatDate(new Date(d.getFullYear(), 0, 1));
      e = formatDate(new Date(d.getFullYear(), 11, 31));
    }
    return { start: s, end: e };
  }, [date, viewMode]);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (window.confirm('Excluir este agendamento?')) {
      await deleteAppointment(id, tenantId);
      setAppointments(prev => prev.filter(a => a.id !== id));
    }
  };

  useEffect(() => {
    if (!tenantId) return;
    setLoading(true);
    getAppointmentsRange(tenantId, start, end).then(data => {
      setAppointments(data);
      setLoading(false);
    });
  }, [start, end, tenantId]);

  // Render Daily View
  const renderDayView = () => {
    if (appointments.length === 0) {
      return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">Agenda livre neste dia.</div>;
    }
    return (
      <div className="space-y-4">
        {appointments.map(app => (
          <div key={app.id} onClick={() => navigate(`/agenda/edit/${app.id}`)} className="bg-white border-l-4 border-l-primary-500 border-y border-r border-slate-200 rounded-r-xl p-4 flex flex-col md:flex-row justify-between md:items-center shadow-sm gap-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className="flex items-start gap-4">
              <div className="bg-primary-50 p-3 rounded-xl text-primary-700 font-bold flex flex-col items-center justify-center min-w-[80px]">
                <span>{app.startTime}</span>
                <span className="text-xs font-normal opacity-70">até {app.endTime}</span>
              </div>
              <div>
                <h3 className="font-semibold text-lg text-slate-800 flex items-center gap-2">
                  <User size={18} className="text-slate-400"/> {app.title}
                </h3>
                <p className="text-slate-500 text-sm mt-1">{app.reason}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Render Weekly View (Google Calendar Style Columns)
  const renderWeekView = () => {
    const days = [];
    let curr = new Date(start + 'T12:00:00');
    for (let i = 0; i < 7; i++) {
      days.push(formatDate(curr));
      curr.setDate(curr.getDate() + 1);
    }
    
    return (
      <div className="overflow-x-auto pb-4 snap-x">
        <div className="flex min-w-[800px] gap-4">
          {days.map(dayStr => {
            const dayApps = appointments.filter(a => a.date === dayStr);
            const dObj = new Date(dayStr + 'T12:00:00');
            const dayName = dObj.toLocaleDateString('pt-BR', { weekday: 'short' });
            const dayNum = dObj.getDate();
            const isToday = dayStr === formatDate(new Date());

            return (
              <div key={dayStr} className="flex-1 min-w-[150px] bg-slate-50 rounded-2xl p-2 border border-slate-200 snap-center">
                <div className={`text-center pb-2 mb-2 border-b ${isToday ? 'border-primary-200' : 'border-slate-200'}`}>
                   <p className="text-xs font-medium text-slate-500 uppercase">{dayName}</p>
                   <p className={`text-2xl font-bold ${isToday ? 'text-primary-600' : 'text-slate-700'}`}>{dayNum}</p>
                </div>
                <div className="space-y-2 h-[60vh] overflow-y-auto pr-1">
                  {dayApps.length === 0 ? (
                    <p className="text-xs text-center text-slate-400 mt-4">Livre</p>
                  ) : (
                    dayApps.map(app => (
                      <div key={app.id} onClick={() => navigate(`/agenda/edit/${app.id}`)} className="bg-primary-50 border border-primary-100 p-2 rounded-lg cursor-pointer hover:bg-primary-100 transition-colors">
                        <p className="text-[10px] font-bold text-primary-700 mb-0.5"><Clock size={10} className="inline mr-1" />{app.startTime}</p>
                        <p className="text-xs font-semibold text-slate-800 truncate">{app.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">{app.reason}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render Month View (Google Calendar Month Grid)
  const renderMonthView = () => {
    const d = new Date(start + 'T12:00:00');
    const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const firstDayOfWeek = new Date(d.getFullYear(), d.getMonth(), 1).getDay(); // 0 is Sunday
    
    const blanks = Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={`blank-${i}`} className="min-h-[100px] border-b border-r border-slate-100 bg-slate-50/50"></div>);
    const days = Array.from({ length: daysInMonth }).map((_, i) => {
      const currentDay = i + 1;
      const dateStr = formatDate(new Date(d.getFullYear(), d.getMonth(), currentDay));
      const dayApps = appointments.filter(a => a.date === dateStr);
      const isToday = dateStr === formatDate(new Date());

      return (
        <div key={currentDay} className="min-h-[100px] border-b border-r border-slate-100 p-1 flex flex-col">
           <div className={`text-right text-xs font-bold p-1 ${isToday ? 'text-primary-600 bg-primary-50 rounded-full w-6 h-6 flex items-center justify-center self-end' : 'text-slate-500'}`}>
             {currentDay}
           </div>
           <div className="flex-1 space-y-1 mt-1 overflow-y-auto max-h-[80px]">
              {dayApps.map(app => (
                 <div key={app.id} onClick={() => navigate(`/agenda/edit/${app.id}`)} className="bg-primary-100 text-primary-800 text-[9px] font-medium px-1.5 py-0.5 rounded truncate cursor-pointer hover:bg-primary-200">
                   {app.startTime} - {app.title}
                 </div>
              ))}
           </div>
        </div>
      );
    });

    const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
       <div className="bg-white border-t border-l border-slate-200 rounded-2xl overflow-hidden shadow-sm">
         <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
            {weekdays.map(wd => <div key={wd} className="p-2 text-center text-xs font-bold text-slate-500 border-r border-slate-200">{wd}</div>)}
         </div>
         <div className="grid grid-cols-7 bg-white">
            {blanks}
            {days}
         </div>
       </div>
    );
  }

  // Render Long Views (Quarter, Semester, Year) as a compact list
  const renderSummaryView = () => {
    if (appointments.length === 0) {
      return <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">Sem sessões agendadas no período.</div>;
    }

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-primary-50 p-4 border-b border-primary-100 flex justify-between items-center">
           <div className="flex items-center gap-2 text-primary-700 font-bold">
             <CalendarDays size={20} />
             <span>Listagem Consolidada ({appointments.length} Sessões)</span>
           </div>
           <span className="text-sm font-medium text-primary-600 bg-white px-3 py-1 rounded-full">{start} a {end}</span>
        </div>
        <div className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
          {appointments.map(app => {
            const d = new Date(app.date + 'T12:00:00');
            return (
              <div key={app.id} onClick={() => navigate(`/agenda/edit/${app.id}`)} className="p-4 hover:bg-slate-50 flex items-center justify-between gap-4 cursor-pointer">
                 <div className="min-w-[100px]">
                   <p className="text-sm font-bold text-slate-800">{d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</p>
                   <p className="text-xs font-medium text-primary-600">{app.startTime}</p>
                 </div>
                 <div className="flex-1">
                   <p className="font-semibold text-slate-800">{app.title}</p>
                   <p className="text-xs text-slate-500 truncate">{app.reason}</p>
                 </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Agenda</h2>
          <p className="text-slate-500">Gestão de ocupação da clínica.</p>
        </div>
        <button onClick={() => navigate('/agenda/new')} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-5 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm shadow-primary-500/30">
          <Plus size={20} />
          Novo Agendamento
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm p-4 flex flex-col md:flex-row items-center gap-4 justify-between">
         <div className="flex items-center gap-2 w-full md:w-auto bg-slate-50 p-2 rounded-xl border border-slate-100">
            <CalendarIcon className="text-primary-600 ml-2" size={20}/>
            <input 
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)}
              className="border-none bg-transparent font-medium text-slate-700 text-md outline-none w-full px-2"
            />
         </div>
         <div className="w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
           <div className="flex bg-slate-100 p-1 rounded-xl min-w-max">
              {[
                { id: 'day', label: 'Dia' },
                { id: 'week', label: 'Sem' },
                { id: 'month', label: 'Mês' },
                { id: 'quarter', label: 'Tri' },
                { id: 'semester', label: 'Sem' },
                { id: 'year', label: 'Ano' },
              ].map(v => (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${viewMode === v.id ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
                >
                  {v.label}
                </button>
              ))}
           </div>
         </div>
      </div>

      {loading ? (
        <div className="text-center text-slate-400 py-12 animate-pulse">Consultando horários...</div>
      ) : (
        <div className="animate-in fade-in duration-300">
          {viewMode === 'day' && renderDayView()}
          {viewMode === 'week' && renderWeekView()}
          {viewMode === 'month' && renderMonthView()}
          {['quarter', 'semester', 'year'].includes(viewMode) && renderSummaryView()}
        </div>
      )}
    </div>
  );
}
