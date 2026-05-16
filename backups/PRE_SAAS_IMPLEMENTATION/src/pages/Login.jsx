import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LogIn, Loader2 } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Pega loading do AuthContext para saber quando o perfil foi carregado do Firestore
  const { login, currentUser, userRole, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Redireciona automaticamente quando auth termina de carregar e o usuário está logado
  useEffect(() => {
    // Espera o AuthContext terminar de carregar (busca de perfil no Firestore)
    if (authLoading) return;

    if (currentUser && userRole === 'superadmin') {
      navigate('/superadmin', { replace: true });
    } else if (currentUser && userRole === 'admin') {
      navigate('/', { replace: true });
    }
    // Se currentUser existe mas userRole ainda é null: perfil não encontrado, mostra erro
    if (currentUser && !userRole && !authLoading) {
      setError('Perfil de acesso não encontrado. Contate o administrador do sistema.');
    }
  }, [authLoading, currentUser, userRole, navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setError('');
      setSubmitting(true);
      await login(email, password);
      // O useEffect acima vai redirecionar assim que authLoading tornar-se false
    } catch (err) {
      const msg = err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
        ? 'E-mail ou senha incorretos.'
        : 'Falha ao fazer login. Verifique suas credenciais.';
      setError(msg);
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  }

  // Se authLoading está true E há um currentUser, estamos aguardando o perfil
  const waitingForProfile = authLoading && currentUser;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-md">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Acesso ao Sistema
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            CRM para Clínicas de Estética
          </p>
        </div>
        
        {/* Loading state enquanto busca perfil */}
        {waitingForProfile ? (
          <div className="flex flex-col items-center justify-center py-8 gap-3 text-violet-600">
            <Loader2 size={36} className="animate-spin" />
            <p className="text-sm font-medium text-gray-600">Verificando acesso...</p>
          </div>
        ) : (
          <>
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm text-center border border-red-200">
                {error}
              </div>
            )}

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <div className="rounded-md shadow-sm space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">E-mail</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    className="mt-1 appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-violet-500 focus:border-violet-500 sm:text-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Senha</label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    className="mt-1 appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-violet-500 focus:border-violet-500 sm:text-sm"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-md text-white bg-violet-600 hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 disabled:opacity-50 transition-colors"
                >
                  {submitting ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                        <LogIn className="h-5 w-5 text-violet-400 group-hover:text-violet-300" />
                      </span>
                      Entrar
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
