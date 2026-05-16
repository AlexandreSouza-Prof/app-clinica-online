import React, { useState } from 'react';
import { useTheme, generateShades } from '../contexts/ThemeContext';
import { Palette, Copy, Check, Upload, Save, Image as ImageIcon, Trash2, Loader2, ChevronDown, ChevronUp, Layout, Database } from 'lucide-react';
import { CloudinaryService } from '../services/cloudinary';
import { useAuth } from '../contexts/AuthContext';

const CollapsibleSection = ({ title, children, isOpen, onToggle, icon: Icon }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all duration-300">
      <button 
        type="button"
        onClick={onToggle}
        className="w-full p-5 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors text-left"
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

export default function Settings() {
  const { activeTheme, applyTheme, PRESET_THEMES, clinicName, setClinicName, logoUrl, setLogoUrl } = useTheme();
  const { tenantId } = useAuth();
  
  const [customColor, setCustomColor] = useState(activeTheme.baseColor);
  const [customName, setCustomName] = useState('Meu Tema Customizado');
  const [jsonInput, setJsonInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [openSections, setOpenSections] = useState({
    identidade: true,
    templates: true,
    customizacao: false,
    exportar: false
  });

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      console.log("☁️ Iniciando upload para Cloudinary...");
      // Faz o upload usando o serviço do Cloudinary na pasta 'brand'
      const url = await CloudinaryService.uploadImagem(file, tenantId, 'brand');
      
      console.log("✅ Upload concluído. URL:", url);
      await setLogoUrl(url);
      
      alert('Logomarca atualizada com sucesso!');
    } catch (error) {
      console.error("Erro no upload Cloudinary:", error);
      alert('Erro ao processar imagem: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (window.confirm('Deseja realmente remover a logomarca?')) {
      await setLogoUrl(null);
    }
  };

  const handleSelectPreset = (preset) => {
    applyTheme(preset);
    setCustomColor(preset.baseColor);
  };

  const handleCreateCustom = () => {
    const newTheme = {
      id: 'custom-' + Date.now(),
      name: customName,
      baseColor: customColor,
      palette: generateShades(customColor)
    };
    applyTheme(newTheme);
    alert('Tema customizado aplicado!');
  };

  const handleExport = () => {
    navigator.clipboard.writeText(JSON.stringify(activeTheme, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!parsed.baseColor || !parsed.name) throw new Error("JSON Inválido");
      applyTheme(parsed);
      alert('Tema importado com sucesso!');
      setJsonInput('');
    } catch (e) {
      alert('Erro ao importar JSON. Verifique a sintaxe.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div>
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Palette className="text-primary-600" /> Identidade Visual
        </h2>
        <p className="text-slate-500 mt-1">Configure o *White-label* da sua clínica e a logomarca oficial.</p>
          <div className="space-y-4">
        
        <CollapsibleSection 
          title="Identidade Visual & White-label" 
          icon={Palette}
          isOpen={openSections.identidade} 
          onToggle={() => toggleSection('identidade')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-bold text-slate-800 mb-4 uppercase text-xs tracking-wider">Dados da Clínica</h3>
              <div className="w-full">
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome Fantasia (Aparece no Menu)</label>
                <input 
                  type="text" 
                  value={clinicName} 
                  onChange={e => setClinicName(e.target.value)} 
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" 
                  placeholder="Ex: Minha Clínica VIP" 
                />
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-800 mb-4 uppercase text-xs tracking-wider">Logomarca Oficial</h3>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative group">
                  {uploading ? (
                    <div className="flex flex-col items-center gap-1">
                      <Loader2 className="text-primary-600 animate-spin" size={24} />
                      <span className="text-[8px] font-bold text-primary-600 uppercase">Enviando</span>
                    </div>
                  ) : logoUrl ? (
                    <>
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
                      <button 
                        onClick={handleRemoveLogo}
                        className="absolute inset-0 bg-red-600/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <Trash2 size={20} />
                      </button>
                    </>
                  ) : (
                    <ImageIcon className="text-slate-300" size={32} />
                  )}
                </div>
                <div className="flex-1">
                  <label className="block">
                    <span className="sr-only">Escolher logo</span>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploading}
                      className="block w-full text-sm text-slate-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-full file:border-0
                        file:text-sm file:font-semibold
                        file:bg-primary-50 file:text-primary-700
                        hover:file:bg-primary-100 cursor-pointer disabled:opacity-50"
                    />
                  </label>
                  <p className="text-[10px] text-slate-400 mt-2">Recomendado: PNG ou SVG transparente.</p>
                </div>
              </div>
            </div>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Templates de Alto Padrão (2025)" 
          icon={Layout}
          isOpen={openSections.templates} 
          onToggle={() => toggleSection('templates')}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {PRESET_THEMES.map(preset => (
              <div 
                key={preset.id} 
                onClick={() => handleSelectPreset(preset)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${activeTheme.id === preset.id ? 'border-primary-500 bg-primary-50 shadow-md scale-105' : 'border-slate-100 hover:border-slate-300'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-full shadow-sm" style={{ backgroundColor: preset.baseColor }}></div>
                  <h4 className="font-bold text-slate-800 text-sm">{preset.name}</h4>
                </div>
                <div className="flex h-3 rounded-full overflow-hidden w-full">
                  {Object.values(generateShades(preset.baseColor)).map((c, i) => (
                    <div key={i} className="flex-1" style={{ backgroundColor: c }}></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Personalização Avançada" 
          icon={Save}
          isOpen={openSections.customizacao} 
          onToggle={() => toggleSection('customizacao')}
        >
          <p className="text-sm text-slate-500 mb-6">Nossa Inteligência de Design calcula automaticamente os 10 tons perfeitos a partir da sua cor base.</p>
          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Tema</label>
              <input type="text" value={customName} onChange={e => setCustomName(e.target.value)} className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
            </div>
            <div className="w-full md:w-32">
              <label className="block text-sm font-medium text-slate-700 mb-1">Cor Base (HEX)</label>
              <input type="color" value={customColor} onChange={e => setCustomColor(e.target.value)} className="w-full h-12 rounded-xl cursor-pointer border-none" />
            </div>
            <button onClick={handleCreateCustom} className="w-full md:w-auto bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors">
              <Save size={20} />
              Criar Tema
            </button>
          </div>
        </CollapsibleSection>

        <CollapsibleSection 
          title="Backup & Dados" 
          icon={Database}
          isOpen={openSections.exportar} 
          onToggle={() => toggleSection('exportar')}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-bold text-slate-800 mb-2 uppercase text-xs tracking-wider">Exportar Tema</h3>
              <p className="text-sm text-slate-500 mb-4">Copie o JSON para compartilhar ou fazer backup.</p>
              <button onClick={handleExport} className="w-full bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors">
                {copied ? <Check size={20} className="text-green-600" /> : <Copy size={20} />}
                {copied ? 'Copiado!' : 'Copiar JSON'}
              </button>
            </div>
            
            <div>
              <h3 className="font-bold text-slate-800 mb-2 uppercase text-xs tracking-wider">Importar Tema</h3>
              <p className="text-sm text-slate-500 mb-4">Cole o JSON de um tema para aplicá-lo.</p>
              <div className="flex gap-2">
                <input type="text" placeholder="{...}" value={jsonInput} onChange={e => setJsonInput(e.target.value)} className="flex-1 p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none" />
                <button onClick={handleImport} className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors">
                  <Upload size={20} />
                </button>
              </div>
            </div>
          </div>
        </CollapsibleSection>
      </div>
    </div>
  </div>
  );
}
