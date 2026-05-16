import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Camera, Plus, X } from 'lucide-react';
import { getPatient, addSession } from '../services/db';
import { CloudinaryService } from '../services/cloudinary';
import { useAuth } from '../contexts/AuthContext';
import ImageEditor from '../components/ImageEditor';

export default function NewSession() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { tenantId } = useAuth();
  const fileInputRef = useRef(null);

  const [patient, setPatient] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Fotos: [{ id, file, url, processed }]
  const [photos, setPhotos] = useState([]);
  // Foto pendente de edição no editor
  const [editingPhoto, setEditingPhoto] = useState(null); // { rawFile, rawUrl }

  useEffect(() => {
    if (tenantId) {
      getPatient(patientId, tenantId).then(setPatient);
    }
  }, [patientId, tenantId]);

  // Quando usuário seleciona arquivo
  const handleCapture = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        // Vídeo pula o editor de imagem
        setPhotos(prev => [...prev, { id: Date.now(), file, url: URL.createObjectURL(file), type: 'video' }]);
      } else {
        // Imagem abre o editor
        setEditingPhoto({ rawFile: file, rawUrl: URL.createObjectURL(file) });
      }
    }
    e.target.value = '';
  };

  // Editor confirmou → adiciona foto processada à lista
  const handleEditorConfirm = (processedFile, processedUrl) => {
    setPhotos(prev => [...prev, { id: Date.now(), file: processedFile, url: processedUrl, type: 'image' }]);
    setEditingPhoto(null);
  };

  const handleEditorCancel = () => setEditingPhoto(null);

  const removePhoto = (id) => setPhotos(prev => prev.filter(p => p.id !== id));

  const handleSave = async () => {
    if (!tenantId) return alert('Erro de autenticação.');
    if (!notes.trim() && photos.length === 0) {
      return alert('Adicione notas ou fotos antes de salvar.');
    }
    setSaving(true);
    try {
      const uploadedUrls = [];
      for (const item of photos) {
        const url = await CloudinaryService.uploadMedia(item.file, tenantId);
        uploadedUrls.push(url);
      }
      await addSession(tenantId, {
        patientId,
        notes,
        date,
        imageUrl: uploadedUrls[0] || null,
        imageUrls: uploadedUrls,
        locked: true,
      });
      alert('Sessão registrada com sucesso!');
      navigate(`/patient/${patientId}`);
    } catch (error) {
      console.error(error);
      alert('Erro ao salvar sessão: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Modal do Editor de Privacidade */}
      {editingPhoto && (
        <ImageEditor
          src={editingPhoto.rawUrl}
          onConfirm={handleEditorConfirm}
          onCancel={handleEditorCancel}
        />
      )}

      <div className="flex flex-col min-h-[calc(100vh-4rem)] max-w-lg mx-auto bg-white rounded-2xl md:border md:border-slate-200 overflow-hidden md:shadow-sm">
        {/* Cabeçalho */}
        <div className="flex items-center p-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-slate-500 hover:text-slate-800">
            <ArrowLeft size={24} />
          </button>
          <div className="ml-2">
            <h2 className="text-xl font-semibold text-slate-800">Nova Sessão</h2>
            {patient && <p className="text-xs text-slate-500">Paciente: {patient.name}</p>}
          </div>
        </div>

        <div className="p-4 space-y-6 flex-1">
          {/* Data */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Data da Sessão</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Procedimento Realizado</label>
            <textarea
              rows="5"
              placeholder="Descreva o que foi realizado (ex: 5ml de toxina na região frontal)..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary-500 outline-none resize-none"
            />
          </div>

          {/* Fotos */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-slate-700">Fotos do Prontuário</label>
              <span className="text-[10px] text-slate-400 bg-slate-100 px-2 py-1 rounded-md font-medium uppercase tracking-wide">
                🔒 Editor de Privacidade
              </span>
            </div>

            {photos.length === 0 ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center text-slate-500 cursor-pointer hover:bg-primary-50 hover:border-primary-400 transition-colors"
              >
                <Camera size={44} className="mb-3 text-primary-300" />
                <p className="font-medium text-slate-700">Toque para adicionar foto ou vídeo</p>
                <p className="text-xs mt-1 text-slate-400 text-center">
                  Imagens podem ser editadas para privacidade. Vídeos são enviados integralmente.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {photos.map(p => (
                  <div key={p.id} className="relative rounded-xl overflow-hidden border border-slate-200 group">
                    {p.type === 'video' ? (
                      <video src={p.url} className="w-full h-52 object-cover" controls />
                    ) : (
                      <img src={p.url} alt="Foto da sessão" className="w-full h-52 object-cover" />
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 pointer-events-none transition-colors" />
                    <button
                      onClick={() => removePhoto(p.id)}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600 shadow-md z-10"
                    >
                      <X size={16} />
                    </button>
                    <span className="absolute bottom-2 left-2 text-[10px] bg-black/50 text-white px-2 py-0.5 rounded-full font-medium">
                      {p.type === 'video' ? '📽️ Vídeo' : '🔒 Privacidade aplicada'}
                    </span>
                  </div>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 border border-dashed border-slate-300 rounded-xl text-slate-600 font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={18} /> Adicionar outra foto
                </button>
              </div>
            )}

            <input
              type="file"
              accept="image/*,video/*"
              ref={fileInputRef}
              onChange={handleCapture}
              className="hidden"
            />
          </div>
        </div>

        {/* Botão Salvar */}
        <div className="p-4 border-t border-slate-100 bg-slate-50">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white p-4 rounded-xl font-bold flex justify-center items-center gap-2 active:scale-95 transition-all shadow-lg shadow-primary-500/20 disabled:opacity-70"
          >
            <Save size={20} />
            {saving ? 'Salvando e enviando fotos...' : 'Salvar no Prontuário'}
          </button>
        </div>
      </div>
    </>
  );
}
