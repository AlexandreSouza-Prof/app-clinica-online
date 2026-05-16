import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

const hexToRgb = (hex) => {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.substring(1, 3), 16);
    g = parseInt(hex.substring(3, 5), 16);
    b = parseInt(hex.substring(5, 7), 16);
  }
  return [r, g, b];
};

const mixColors = (color1, color2, weight) => {
  const [r1, g1, b1] = color1;
  const [r2, g2, b2] = color2;
  const r = Math.round(r1 * weight + r2 * (1 - weight));
  const g = Math.round(g1 * weight + g2 * (1 - weight));
  const b = Math.round(b1 * weight + b2 * (1 - weight));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export const generateShades = (baseHex) => {
  const base = hexToRgb(baseHex);
  const white = [255, 255, 255];
  const black = [0, 0, 0];
  
  return {
    50: mixColors(base, white, 0.1),
    100: mixColors(base, white, 0.2),
    200: mixColors(base, white, 0.4),
    300: mixColors(base, white, 0.6),
    400: mixColors(base, white, 0.8),
    500: baseHex,
    600: mixColors(base, black, 0.8),
    700: mixColors(base, black, 0.6),
    800: mixColors(base, black, 0.4),
    900: mixColors(base, black, 0.2),
  };
};

export const PRESET_THEMES = [
  { id: 'lilac', name: 'Lilás Pastel (Padrão)', baseColor: '#a855f7' },
  { id: 'champagne', name: 'Champagne & Gold', baseColor: '#d4af37' },
  { id: 'sage', name: 'Sage Wellness', baseColor: '#789b73' },
  { id: 'midnight', name: 'Midnight Diamond', baseColor: '#1e3a8a' },
  { id: 'glacier', name: 'Clinical Glacier', baseColor: '#38bdf8' }
];

import { useAuth } from './AuthContext';
import { db } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

export const ThemeProvider = ({ children }) => {
  const { tenantId } = useAuth();
  const [activeTheme, setActiveTheme] = useState(PRESET_THEMES[0]);
  const [clinicName, setClinicNameState] = useState('EstéticaPro');
  const [logoUrl, setLogoUrlState] = useState(null);

  // Carregar dados da clínica do Firestore quando tenantId mudar
  useEffect(() => {
    if (!tenantId) return;

    async function loadClinicSettings() {
      try {
        const docRef = doc(db, 'clinicas', tenantId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.nome) setClinicNameState(data.nome);
          if (data.theme) setActiveTheme(data.theme);
          if (data.logoUrl) setLogoUrlState(data.logoUrl);
        }
      } catch (error) {
        console.error("Erro ao carregar configurações da clínica:", error);
      }
    }

    loadClinicSettings();
  }, [tenantId]);


  // Aplicar variáveis CSS
  useEffect(() => {
    const palette = activeTheme.palette || generateShades(activeTheme.baseColor);
    const root = document.documentElement;
    Object.keys(palette).forEach(shade => {
      root.style.setProperty(`--color-primary-${shade}`, palette[shade]);
    });
  }, [activeTheme]);

  const applyTheme = async (themeObj) => {
    setActiveTheme(themeObj);
    if (tenantId) {
      await updateDoc(doc(db, 'clinicas', tenantId), { theme: themeObj });
    }
  };
  
  const setClinicName = async (name) => {
    setClinicNameState(name);
    if (tenantId) {
      await updateDoc(doc(db, 'clinicas', tenantId), { nome: name });
    }
  };

  const setLogoUrl = async (url) => {
    try {
      console.log("💾 Salvando nova logo para o tenant:", tenantId);
      setLogoUrlState(url);
      if (tenantId) {
        await updateDoc(doc(db, 'clinicas', tenantId), { 
          logoUrl: url,
          ultimaAtualizacao: new Date().toISOString()
        });
        console.log("✅ Logo persistida no Firestore com sucesso.");
      } else {
        console.warn("⚠️ tenantId não encontrado, logo salva apenas no estado local.");
      }
    } catch (error) {
      console.error("❌ Erro ao persistir logo no Firestore:", error);
      alert("Erro ao salvar as configurações no banco de dados. Verifique sua conexão.");
    }
  };

  return (
    <ThemeContext.Provider value={{ activeTheme, applyTheme, PRESET_THEMES, clinicName, setClinicName, logoUrl, setLogoUrl }}>
      {children}
    </ThemeContext.Provider>
  );
};


