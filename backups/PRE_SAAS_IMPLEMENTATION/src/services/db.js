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
  orderBy 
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
    date: new Date().toISOString(),
    locked: true 
  };
  const docRef = await addDoc(collection(db, 'sessoes'), payload);
  return { id: docRef.id, ...payload };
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
