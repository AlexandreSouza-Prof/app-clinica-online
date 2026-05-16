import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  getAuth
} from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

const MASTER_EMAIL = "alexandre.a.souza@gmail.com";

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null); // 'superadmin' ou 'admin'
  const [tenantId, setTenantId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Criar uma nova clínica (Apenas Super Admin)
  async function registerClinica(email, password, nomeClinica, nomeAdmin, dadosExtras = {}) {
    if (userRole !== 'superadmin') throw new Error("Acesso Negado.");

    // Para criar um usuário sem deslogar o atual, usamos uma instância secundária do Firebase
    const secondaryApp = initializeApp(auth.app.options, 'Secondary');
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const newUser = userCredential.user;
      const newTenantId = `clinica_${newUser.uid}`;

      // Salvar dados da clínica usando a sessão do Super Admin (db principal)
      const dataAdesao = new Date();
      const dataExpiracao = new Date();
      dataExpiracao.setMonth(dataExpiracao.getMonth() + 1);

      await setDoc(doc(db, 'clinicas', newTenantId), {
        nome: nomeClinica,
        email: email,
        contato: dadosExtras.contato || '',
        telefone: dadosExtras.telefone || '',
        endereco: dadosExtras.endereco || '',
        documento: dadosExtras.documento || '',
        criadoEm: dataAdesao.toISOString(),
        adminId: newUser.uid,
        // Novos campos SaaS
        planoId: dadosExtras.planoId || 'bronze',
        statusAssinatura: 'ativa',
        dataContratacao: dataAdesao.toISOString(),
        dataUltimaRenovacao: dataAdesao.toISOString(),
        dataExpiracao: dataExpiracao.toISOString(),
        contadores: {
          pacientes: 0,
          sessoes: 0,
          marketing: 0
        }
      });

      await setDoc(doc(db, 'usuarios', newUser.uid), {
        nome: nomeAdmin,
        email: email,
        clinicaId: newTenantId,
        role: 'admin'
      });

      // Limpa a instância secundária
      await deleteApp(secondaryApp);
      return true;
    } catch (error) {
      await deleteApp(secondaryApp);
      throw error;
    }
  }

  // Criar novo Super Admin
  async function registerSuperAdmin(email, password, nome) {
    if (userRole !== 'superadmin') throw new Error("Acesso Negado.");
    
    const secondaryApp = initializeApp(auth.app.options, 'SecondarySA');
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      const newUser = userCredential.user;
      
      await setDoc(doc(db, 'usuarios', newUser.uid), {
        nome: nome,
        email: email,
        role: 'superadmin'
      });
      
      await deleteApp(secondaryApp);
      return true;
    } catch (error) {
      await deleteApp(secondaryApp);
      throw error;
    }
  }

  // Criar novo usuário (Padrão)
  async function register(email, password, nomeClinica, nomeAdmin) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Se for o MASTER_EMAIL, cria perfil de superadmin direto
    if (email === MASTER_EMAIL) {
      await setDoc(doc(db, 'usuarios', user.uid), {
        nome: nomeAdmin || "Dono do Sistema",
        email: email,
        role: 'superadmin'
      });
    } else {
      // Se for outro usuário, cria como administrador de uma nova clínica
      const newTenantId = `clinica_${user.uid}`;
      const dataAdesao = new Date();
      
      await setDoc(doc(db, 'clinicas', newTenantId), {
        nome: nomeClinica,
        email: email,
        adminId: user.uid,
        statusAssinatura: 'ativa',
        criadoEm: dataAdesao.toISOString(),
        contadores: { pacientes: 0, sessoes: 0, marketing: 0 }
      });

      await setDoc(doc(db, 'usuarios', user.uid), {
        nome: nomeAdmin,
        email: email,
        clinicaId: newTenantId,
        role: 'admin'
      });
    }
    return user;
  }

  // Login
  async function login(email, password) {
    return await signInWithEmailAndPassword(auth, email, password);
  }

  // Logout
  function logout() {
    setUserRole(null);
    setTenantId(null);
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        try {
          const userDoc = await getDoc(doc(db, 'usuarios', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            let role = data.role;
            
            // Força o upgrade se for o Master Email e ainda não for superadmin
            if (user.email === MASTER_EMAIL && role !== 'superadmin') {
              role = 'superadmin';
              await setDoc(doc(db, 'usuarios', user.uid), { role: 'superadmin' }, { merge: true });
            }
            
            setUserRole(role);
            setTenantId(data.clinicaId || null);
          } else {
            // Bootstrap: Se é o Master Email e não tem perfil, cria como SuperAdmin
            if (user.email === MASTER_EMAIL) {
              await setDoc(doc(db, 'usuarios', user.uid), {
                nome: "Dono do Sistema",
                email: user.email,
                role: 'superadmin'
              });
              setUserRole('superadmin');
              setTenantId(null);
            } else {
              // Usuário autenticado mas sem perfil no Firestore
              // Pode ser race condition após cadastro — registrar erro sem derrubar sessão
              console.error("Perfil não encontrado para UID:", user.uid);
              // Para não travar, define role como 'NO_PROFILE' para o frontend saber que falhou
              setUserRole('NO_PROFILE');
              setTenantId(null);
            }
          }
        } catch (error) {
          console.error("Erro ao carregar perfil do Firestore:", error);
          // Não faz logout em caso de erro de rede — apenas registra e deixa loading=false
        }
      } else {
        setCurrentUser(null);
        setUserRole(null);
        setTenantId(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userRole,
    tenantId,
    loading,
    login,
    logout,
    register,
    registerClinica,
    registerSuperAdmin
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
