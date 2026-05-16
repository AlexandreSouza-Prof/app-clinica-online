import { db } from '../firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  increment,
  arrayUnion
} from 'firebase/firestore';

// --- Pacientes ---

export const getPatients = async (clinicaId) => {
  if (!clinicaId) return [];
  const q = query(
    collection(db, 'pacientes'), 
    where('clinicaId', '==', clinicaId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => a.name.localeCompare(b.name));
};

export const getPatient = async (id, clinicaId) => {
  const docRef = doc(db, 'pacientes', id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists() && docSnap.data().clinicaId === clinicaId) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
};

export const addPatient = async (clinicaId, patient) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");
  const docRef = await addDoc(collection(db, 'pacientes'), {
    ...patient,
    clinicaId,
    createdAt: new Date().toISOString()
  });
  return { id: docRef.id, ...patient, clinicaId };
};

export const updatePatient = async (id, clinicaId, data) => {
  const docRef = doc(db, 'pacientes', id);
  // Removendo clinicaId para não ser sobrescrito acidentalmente
  const { clinicaId: _, ...updateData } = data; 
  await updateDoc(docRef, updateData);
};

export const deletePatient = async (id, clinicaId) => {
  // Nota: Deletar paciente exigiria também deletar suas sessões.
  // Por segurança no MVP, deletaremos apenas o paciente.
  const docRef = doc(db, 'pacientes', id);
  await deleteDoc(docRef);
};

// --- Deleção em Cascata da Clínica ---
export const deleteClinicaCompleta = async (clinicaId, adminId) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");

  // Deletar pacientes
  const qPacientes = query(collection(db, 'pacientes'), where('clinicaId', '==', clinicaId));
  const snapPacientes = await getDocs(qPacientes);
  for (const docSnap of snapPacientes.docs) {
    await deleteDoc(doc(db, 'pacientes', docSnap.id));
  }

  // Deletar sessões
  const qSessoes = query(collection(db, 'sessoes'), where('clinicaId', '==', clinicaId));
  const snapSessoes = await getDocs(qSessoes);
  for (const docSnap of snapSessoes.docs) {
    await deleteDoc(doc(db, 'sessoes', docSnap.id));
  }

  // Deletar agendamentos
  const qAgendamentos = query(collection(db, 'agendamentos'), where('clinicaId', '==', clinicaId));
  const snapAgendamentos = await getDocs(qAgendamentos);
  for (const docSnap of snapAgendamentos.docs) {
    await deleteDoc(doc(db, 'agendamentos', docSnap.id));
  }

  // Deletar clínica
  await deleteDoc(doc(db, 'clinicas', clinicaId));

  // Deletar usuário administrador associado, se houver
  if (adminId) {
    await deleteDoc(doc(db, 'usuarios', adminId));
  }
};

// --- Agendamentos ---

export const getAppointments = async (clinicaId, date) => {
  if (!clinicaId) return [];
  const q = query(
    collection(db, 'agendamentos'),
    where('clinicaId', '==', clinicaId),
    where('date', '==', date)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => a.startTime.localeCompare(b.startTime));
};

export const getAppointmentsRange = async (clinicaId, startDate, endDate) => {
  if (!clinicaId) return [];
  // Busca todos os agendamentos da clínica e filtra por data localmente
  // Isso evita a necessidade de índice composto no Firestore
  const q = query(
    collection(db, 'agendamentos'),
    where('clinicaId', '==', clinicaId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .filter(a => a.date >= startDate && a.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
};


export const checkConflict = async (clinicaId, date, startTime, endTime) => {
  const dailyApps = await getAppointments(clinicaId, date);
  const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const s1 = toMins(startTime);
  const e1 = toMins(endTime);
  
  for (let app of dailyApps) {
    const s2 = toMins(app.startTime);
    const e2 = toMins(app.endTime);
    if (s1 < e2 && s2 < e1) return app;
  }
  return null;
};

export const addAppointment = async (clinicaId, appointment) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");
  const docRef = await addDoc(collection(db, 'agendamentos'), {
    ...appointment,
    clinicaId
  });
  return { id: docRef.id, ...appointment, clinicaId };
};

export const getAppointment = async (id, clinicaId) => {
  const docRef = doc(db, 'agendamentos', id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists() && docSnap.data().clinicaId === clinicaId) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
};

export const updateAppointment = async (id, clinicaId, data) => {
  const docRef = doc(db, 'agendamentos', id);
  await updateDoc(docRef, data);
};

export const deleteAppointment = async (id, clinicaId) => {
  const docRef = doc(db, 'agendamentos', id);
  await deleteDoc(docRef);
};

// --- Sessions (Atendimentos) ---

export const getSessionsByPatient = async (clinicaId, patientId) => {
  if (!clinicaId) return [];
  const q = query(
    collection(db, 'sessoes'),
    where('clinicaId', '==', clinicaId),
    where('patientId', '==', patientId)
  );
  const snapshot = await getDocs(q);
  // Ordenar decrescente localmente pois Firestore exige indice composto para orderBy misto
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => b.date.localeCompare(a.date));
};

export const addSession = async (clinicaId, sessionData) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");
  const payload = { 
    ...sessionData, 
    clinicaId,
    date: sessionData.date || new Date().toISOString(),
    locked: true 
  };
  const docRef = await addDoc(collection(db, 'sessoes'), payload);

  // Se a sessão está vinculada a um pacote, faz a baixa automática
  if (sessionData.packageId && sessionData.patientId) {
    const packageRef = doc(db, 'pacientes', sessionData.patientId, 'pacotes', sessionData.packageId);
    const usageEntry = {
      date: new Date().toISOString(),
      sessionId: docRef.id
    };
    await updateDoc(packageRef, {
      remainingSessions: increment(-1),
      lastUsedAt: new Date().toISOString(),
      usageHistory: arrayUnion(usageEntry)
    });
  }

  return { id: docRef.id, ...payload };
};

// --- Financeiro / Serviços ---

export const getServices = async (clinicaId) => {
  if (!clinicaId) return [];
  const q = query(
    collection(db, 'servicos'),
    where('clinicaId', '==', clinicaId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => a.name.localeCompare(b.name));
};

export const addService = async (clinicaId, serviceData) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");
  const docRef = await addDoc(collection(db, 'servicos'), {
    ...serviceData,
    clinicaId,
    createdAt: new Date().toISOString()
  });
  return { id: docRef.id, ...serviceData, clinicaId };
};

export const deleteService = async (id, clinicaId) => {
  const docRef = doc(db, 'servicos', id);
  await deleteDoc(docRef);
};

export const updateService = async (id, clinicaId, data) => {
  const docRef = doc(db, 'servicos', id);
  await updateDoc(docRef, data);
};

// --- Pacotes e Vendas ---

export const getActivePackages = async (patientId) => {
  if (!patientId) return [];
  const q = query(
    collection(db, 'pacientes', patientId, 'pacotes'),
    where('remainingSessions', '>', 0)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const getAllPackages = async (patientId) => {
  if (!patientId) return [];
  const snapshot = await getDocs(collection(db, 'pacientes', patientId, 'pacotes'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

export const sellPackage = async (clinicaId, patientId, packageData) => {
  if (!clinicaId || !patientId) throw new Error("ID da clínica ou do paciente não informado");
  
  const payload = {
    serviceId: packageData.serviceId,
    serviceName: packageData.serviceName,
    totalSessions: packageData.totalSessions,
    valuePaid: packageData.valuePaid,
    // Identificação do paciente (snapshot no momento da venda)
    patientName: packageData.patientName || '',
    patientPhone: packageData.patientPhone || '',
    // Dados financeiros do pagamento
    paymentMethod: packageData.paymentMethod || '',
    installments: packageData.installments || 1,
    paymentStatus: packageData.paymentStatus || 'pago',
    // Controle de sessões
    remainingSessions: packageData.totalSessions,
    usageHistory: [],
    clinicaId,
    patientId,
    createdAt: new Date().toISOString(),
  };

  // Salva na subcoleção do paciente para fácil acesso e escalabilidade
  const docRef = await addDoc(collection(db, 'pacientes', patientId, 'pacotes'), payload);
  
  // Salva cópia na raiz para relatório financeiro
  await addDoc(collection(db, 'transacoes'), {
    ...payload,
    packageId: docRef.id
  });

  return { id: docRef.id, ...payload };
};

// Retorna todas as vendas (pacotes) da clínica para o Dashboard Financeiro
export const getFinancialTransactions = async (clinicaId) => {
  // Nota: No Firebase, para buscar todas as subcoleções 'pacotes' de todos os pacientes de uma clínica,
  // precisaríamos de um CollectionGroup com índice estruturado. Para simplicidade na V1 sem forçar criação de índice pelo CLI,
  // podemos criar uma cópia da transação na coleção raiz 'transacoes' ou 'vendas' da clínica no momento do sellPackage,
  // ou buscar os pacientes e depois buscar seus pacotes. Como é V1, vamos registrar também em 'transacoes'.
  
  const q = query(
    collection(db, 'transacoes'),
    where('clinicaId', '==', clinicaId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

// --- Formas de Pagamento ---

export const getPaymentMethods = async (clinicaId) => {
  if (!clinicaId) return [];
  const q = query(collection(db, 'formasPagamento'), where('clinicaId', '==', clinicaId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => a.name.localeCompare(b.name));
};

export const addPaymentMethod = async (clinicaId, name) => {
  if (!clinicaId || !name) throw new Error("Dados incompletos.");
  const docRef = await addDoc(collection(db, 'formasPagamento'), {
    name,
    clinicaId,
    createdAt: new Date().toISOString()
  });
  return { id: docRef.id, name, clinicaId };
};

export const deletePaymentMethod = async (id) => {
  await deleteDoc(doc(db, 'formasPagamento', id));
};

// Retorna todas as sessões com fotos de uma clínica
export const getSessionsWithPhotos = async (clinicaId) => {
  if (!clinicaId) return [];
  const q = query(collection(db, 'sessoes'), where('clinicaId', '==', clinicaId));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map(doc => ({ id: doc.id, ...doc.data() }))
    .filter(s => (s.imageUrls && s.imageUrls.length > 0) || s.imageUrl)
    .sort((a, b) => b.date?.localeCompare(a.date));
};

// Atualiza configurações gerais da clínica (tema, marketing, etc.)
export const updateClinicSettings = async (clinicaId, data) => {
  if (!clinicaId) throw new Error("ID da clínica não informado");
  const docRef = doc(db, 'clinicas', clinicaId);
  await updateDoc(docRef, data);
};
