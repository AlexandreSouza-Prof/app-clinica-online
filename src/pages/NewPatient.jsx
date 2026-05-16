import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, UserPlus, Edit3, ChevronDown, ChevronUp, User, MapPin, Activity, Heart, ShieldCheck } from 'lucide-react';
import { addPatient, getPatient, updatePatient } from '../services/db';
import { useAuth } from '../contexts/AuthContext';
import { validateCPF, formatCPF, formatPhone, formatCEP } from '../utils/formatters';
import { useQuota } from '../hooks/useQuota';
import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';

const CollapsibleSection = ({ title, children, isOpen, onToggle, icon: Icon }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all duration-300">
      <button 
        type="button"
        onClick={onToggle}
        className="w-full p-5 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          {Icon && <Icon className="text-primary-600" size={20} />}
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
        </div>
        {isOpen ? <ChevronUp className="text-slate-400" /> : <ChevronDown className="text-slate-400" />}
      </button>
      <div className={`transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
        <div className="p-6 border-t border-slate-100">
          {children}
        </div>
      </div>
    </div>
  );
};

export default function NewPatient() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { tenantId } = useAuth();
  const isEdit = !!id;
  const [loading, setLoading] = useState(isEdit);
  
  // Controle de seções abertas
  const [openSections, setOpenSections] = useState({
    pessoais: true,
    endereco: isEdit,
    biometricos: isEdit,
    anamnese: isEdit,
    termos: true
  });

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    cep: '',
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    state: '',
    birthDate: '',
    weight: '',
    height: '',
    hasAllergy: false,
    allergyDetails: '',
    hasSurgery: false,
    surgeryDetails: '',
    hasMedication: false,
    medicationDetails: '',
    imageConsent: false
  });

  const [errors, setErrors] = useState({});

  const { quotaData, hasQuota, refresh: refreshQuota } = useQuota();

  useEffect(() => {
    if (isEdit && tenantId) {
      getPatient(id, tenantId).then(p => {
        if (p && p.fullProfile) setFormData(p.fullProfile);
        else if (p) setFormData(prev => ({ ...prev, name: p.name, phone: p.contact, imageConsent: p.imageConsent }));
        setLoading(false);
      });
    }
  }, [id, isEdit, tenantId]);

  const handleChange = (e) => {
    let { name, value, type, checked } = e.target;
    
    if (name === 'cpf') value = formatCPF(value);
    if (name === 'phone') value = formatPhone(value);
    if (name === 'cep') {
      value = formatCEP(value);
      if (value.length === 9) {
        // Busca CEP via API
        fetch(`https://viacep.com.br/ws/${value.replace(/\D/g, '')}/json/`)
          .then(res => res.json())
          .then(data => {
            if (!data.erro) {
              setFormData(prev => ({
                ...prev,
                street: data.logradouro,
                neighborhood: data.bairro,
                city: data.localidade,
                state: data.uf
              }));
            }
          });
      }
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!tenantId) return alert("Erro de autenticação.");

    // Verificar cota se for NOVO paciente
    if (!isEdit && !hasQuota('pacientes')) {
      return alert("⚠️ Limite de pacientes atingido para o seu plano. Faça um upgrade para continuar cadastrando.");
    }

    if (formData.cpf && !validateCPF(formData.cpf)) {
      setErrors(prev => ({ ...prev, cpf: "CPF inválido. Verifique os números." }));
      setOpenSections(prev => ({ ...prev, pessoais: true }));
      return;
    }

    setErrors({});

    setLoading(true);
    
    const patientPayload = {
      name: formData.name,
      email: formData.email,
      contact: formData.phone,
      imageConsent: formData.imageConsent,
      // Campos de acesso rápido para o dashboard
      dob: formData.birthDate,
      weight: formData.weight,
      height: formData.height,
      cpf: formData.cpf,
      // Endereço estruturado
      cep: formData.cep,
      street: formData.street,
      number: formData.number,
      neighborhood: formData.neighborhood,
      city: formData.city,
      state: formData.state,
      hasAllergy: formData.hasAllergy,
      allergyDetails: formData.allergyDetails,
      hasSurgery: formData.hasSurgery,
      surgeryDetails: formData.surgeryDetails,
      hasMedication: formData.hasMedication,
      medicationDetails: formData.medicationDetails,
      fullProfile: formData
    };



    try {
      if (isEdit) {
        await updatePatient(id, tenantId, patientPayload);
        alert('Dados atualizados com sucesso!');
        navigate(`/patient/${id}`);
      } else {
        const result = await addPatient(tenantId, patientPayload);
        
        // Incrementar cota
        await updateDoc(doc(db, 'clinicas', tenantId), {
          'contadores.pacientes': increment(1)
        });
        refreshQuota();


        alert('Paciente cadastrada com sucesso!');
        navigate('/');
      }
    } catch (error) {
      console.error("Erro ao salvar paciente:", error);
      alert("Erro ao salvar paciente: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            {isEdit ? <Edit3 size={24} className="text-primary-600" /> : <UserPlus size={24} className="text-primary-600" />} 
            {isEdit ? 'Editar Dados' : 'Novo Paciente'}
          </h2>
          <p className="text-slate-500">{isEdit ? 'Atualize as informações cadastradas.' : 'Cadastre os dados pessoais e ficha de anamnese.'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        
        <CollapsibleSection 
          title="Dados Pessoais" 
          icon={User}
          isOpen={openSections.pessoais} 
          onToggle={() => toggleSection('pessoais')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome Completo</label>
              <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Telefone (WhatsApp)</label>
              <input required type="tel" name="phone" value={formData.phone} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="(00) 00000-0000" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">CPF</label>
              <input 
                required 
                type="text" 
                name="cpf" 
                value={formData.cpf} 
                onChange={handleChange} 
                className={`w-full p-3 rounded-xl border ${errors.cpf ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-200'} focus:ring-2 focus:ring-primary-500 outline-none`} 
                placeholder="000.000.000-00" 
              />
              {errors.cpf && <p className="text-red-500 text-xs mt-1 font-medium">{errors.cpf}</p>}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="exemplo@email.com" />
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Endereço" 
          icon={MapPin}
          isOpen={openSections.endereco} 
          onToggle={() => toggleSection('endereco')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">CEP</label>
              <input type="text" name="cep" value={formData.cep} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="00000-000" />
            </div>
            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">Logradouro</label>
              <input type="text" name="street" value={formData.street} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Rua, Av..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Número</label>
              <input type="text" name="number" value={formData.number} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Nº" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Bairro</label>
              <input type="text" name="neighborhood" value={formData.neighborhood} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Bairro" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Cidade</label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Cidade" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">UF</label>
              <input type="text" name="state" maxLength="2" value={formData.state} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Estado" />
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Dados Biométricos" 
          icon={Activity}
          isOpen={openSections.biometricos} 
          onToggle={() => toggleSection('biometricos')}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Data de Nascimento</label>
              <input type="date" name="birthDate" value={formData.birthDate} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Peso (kg)</label>
              <input type="number" step="0.1" name="weight" value={formData.weight} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Altura (m)</label>
              <input type="number" step="0.01" name="height" value={formData.height} onChange={handleChange} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Anamnese de Saúde" 
          icon={Heart}
          isOpen={openSections.anamnese} 
          onToggle={() => toggleSection('anamnese')}
        >
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" name="hasAllergy" checked={formData.hasAllergy} onChange={handleChange} className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                <span className="font-medium text-slate-700">Paciente possui alguma alergia?</span>
              </label>
              {formData.hasAllergy && (
                <div className="mt-4 pl-8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quais alergias?</label>
                  <textarea name="allergyDetails" value={formData.allergyDetails} onChange={handleChange} rows="2" className="w-full p-3 rounded-xl border border-red-200 bg-white focus:ring-2 focus:ring-red-500 outline-none resize-none" placeholder="Descreva as alergias..." required></textarea>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" name="hasSurgery" checked={formData.hasSurgery} onChange={handleChange} className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                <span className="font-medium text-slate-700">Paciente já realizou cirurgias?</span>
              </label>
              {formData.hasSurgery && (
                <div className="mt-4 pl-8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quais cirurgias?</label>
                  <textarea name="surgeryDetails" value={formData.surgeryDetails} onChange={handleChange} rows="2" className="w-full p-3 rounded-xl border border-primary-200 bg-white focus:ring-2 focus:ring-primary-500 outline-none resize-none" placeholder="Descreva as cirurgias..." required></textarea>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" name="hasMedication" checked={formData.hasMedication} onChange={handleChange} className="w-5 h-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500" />
                <span className="font-medium text-slate-700">Paciente usa algum medicamento contínuo?</span>
              </label>
              {formData.hasMedication && (
                <div className="mt-4 pl-8 animate-in fade-in slide-in-from-top-2 duration-200">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Quais medicamentos?</label>
                  <textarea name="medicationDetails" value={formData.medicationDetails} onChange={handleChange} rows="2" className="w-full p-3 rounded-xl border border-primary-200 bg-white focus:ring-2 focus:ring-primary-500 outline-none resize-none" placeholder="Liste os medicamentos..." required></textarea>
                </div>
              )}
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Termos e Consentimento" 
          icon={ShieldCheck}
          isOpen={openSections.termos} 
          onToggle={() => toggleSection('termos')}
        >
          <div className="p-4 bg-primary-50/50 rounded-xl border border-primary-100">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" name="imageConsent" checked={formData.imageConsent} onChange={handleChange} className="w-5 h-5 rounded border-primary-300 text-primary-600 focus:ring-primary-500" />
              <span className="font-medium text-primary-800">Paciente assinou o Termo de Consentimento de Uso de Imagem (LGPD)</span>
            </label>
          </div>
        </CollapsibleSection>
        
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex justify-end">
          <button type="submit" disabled={loading} className="w-full md:w-auto bg-primary-600 hover:bg-primary-700 text-white px-12 py-4 rounded-xl font-bold flex justify-center items-center gap-2 active:scale-95 transition-all shadow-md shadow-primary-500/20 disabled:opacity-70">
            <Save size={20} />
            {loading ? 'Salvando...' : (isEdit ? 'Salvar Alterações' : 'Cadastrar Paciente')}
          </button>
        </div>
      </form>
    </div>
  );
}
