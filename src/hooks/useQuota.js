import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

export function useQuota() {
  const { tenantId } = useAuth();
  const [quotaData, setQuotaData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchQuota = async () => {
    if (!tenantId) return;
    try {
      const clinicaDoc = await getDoc(doc(db, 'clinicas', tenantId));
      if (!clinicaDoc.exists()) return;

      const data = clinicaDoc.data();
      const planoDoc = await getDoc(doc(db, 'planos', data.planoId || 'bronze'));
      const plano = planoDoc.exists() ? planoDoc.data() : null;

      // Lógica de Auto-Renovação Mensal baseada em dataExpiracao
      const agora = new Date();
      // Compatibilidade: se não houver dataExpiracao, usa proximaRenovacao
      const expiraStr = data.dataExpiracao || data.proximaRenovacao;
      const expira = expiraStr ? new Date(expiraStr) : null;

      if (expira && agora >= expira) {
        const novaDataExpiracao = new Date(expira);
        novaDataExpiracao.setMonth(novaDataExpiracao.getMonth() + 1);

        const updates = {
          dataUltimaRenovacao: agora.toISOString(),
          dataExpiracao: novaDataExpiracao.toISOString(),
          contadores: { pacientes: 0, sessoes: 0, marketing: 0 }
        };

        await updateDoc(doc(db, 'clinicas', tenantId), updates);
        setQuotaData({ ...data, ...updates, plano });
      } else {
        setQuotaData({ ...data, plano });
      }
    } catch (error) {
      console.error("Erro ao carregar cotas:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuota();
  }, [tenantId]);

  const hasQuota = (resource) => {
    if (!quotaData || !quotaData.plano) return false;
    if (quotaData.statusAssinatura !== 'ativa') return false;

    const atual = quotaData.contadores?.[resource] || 0;
    const limite = quotaData.plano.limites?.[resource];

    return atual < limite;
  };

  const getUsage = (resource) => {
    if (!quotaData || !quotaData.plano) return { atual: 0, limite: 0, percent: 0 };
    const atual = quotaData.contadores?.[resource] || 0;
    const limite = quotaData.plano.limites?.[resource] || 0;
    const percent = limite > 0 ? Math.min(100, (atual / limite) * 100) : 0;
    return { atual, limite, percent };
  };

  return { quotaData, loading, hasQuota, getUsage, refresh: fetchQuota };
}
