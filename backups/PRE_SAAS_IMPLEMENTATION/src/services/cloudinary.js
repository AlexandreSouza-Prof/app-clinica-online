/**
 * Serviço de integração com o Cloudinary para upload de mídias
 * Utilizando Unsigned Upload Preset para segurança no frontend
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export const CloudinaryService = {
  /**
   * Faz o upload de um arquivo (Imagem ou Vídeo) para o Cloudinary
   * @param {File} file O arquivo selecionado
   * @param {string} clinicaId ID do Tenant
   * @param {string} subfolder Pasta específica
   * @returns {Promise<string>} A URL segura gerada pelo Cloudinary
   */
  uploadMedia: async (file, clinicaId, subfolder = 'pacientes') => {
    if (!file) throw new Error("Nenhum arquivo fornecido para upload.");
    if (!clinicaId) throw new Error("ID da clínica ausente.");
    
    // Determinar se é vídeo ou imagem
    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', `clinicas/${clinicaId}/${subfolder}`);

    try {
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Erro no upload.");
      
      return data.secure_url;
    } catch (error) {
      console.error(`Erro ao subir ${resourceType} para o Cloudinary:`, error);
      throw error;
    }
  },

  // Mantido para compatibilidade, mas redireciona para a nova função
  uploadImagem: async (file, clinicaId, subfolder) => {
    return CloudinaryService.uploadMedia(file, clinicaId, subfolder);
  }
};
