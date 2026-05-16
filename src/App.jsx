import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import PatientsList from './pages/PatientsList';
import NewPatient from './pages/NewPatient';
import NewSession from './pages/NewSession';
import Agenda from './pages/Agenda';
import NewAppointment from './pages/NewAppointment';
import EditAppointment from './pages/EditAppointment';
import Settings from './pages/Settings';
import PatientDetails from './pages/PatientDetails';
import Login from './pages/Login';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import MarketingStudio from './pages/MarketingStudio';
import Upgrade from './pages/Upgrade';
import FinancialDashboard from './pages/FinancialDashboard';
import Register from './pages/Register';


// Proteger rotas internas das clínicas (apenas admin/funcionário)
function PrivateRoute({ children }) {
  const { currentUser, userRole } = useAuth();
  
  if (!currentUser) return <Navigate to="/login" replace />;
  // Se for superadmin tentando acessar o CRM da clínica, joga pro painel dele
  if (userRole === 'superadmin') return <Navigate to="/superadmin" replace />;
  
  return children;
}

// Proteger rotas do dono do sistema
function SuperAdminRoute({ children }) {
  const { currentUser, userRole } = useAuth();
  
  if (!currentUser) return <Navigate to="/login" replace />;
  if (userRole !== 'superadmin') return <Navigate to="/" replace />;
  
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      
      {/* Rota exclusiva do Dono */}
      <Route path="/superadmin" element={
        <SuperAdminRoute>
          <SuperAdminDashboard />
        </SuperAdminRoute>
      } />

      {/* Rotas Privadas das Clínicas */}
      <Route path="/" element={
        <PrivateRoute>
          <Layout />
        </PrivateRoute>
      }>
        <Route index element={<PatientsList />} />
        <Route path="patient/new" element={<NewPatient />} />
        <Route path="patient/edit/:id" element={<NewPatient />} />
        <Route path="patient/:id" element={<PatientDetails />} />
        <Route path="session/new/:patientId" element={<NewSession />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="agenda/new" element={<NewAppointment />} />
        <Route path="agenda/edit/:id" element={<EditAppointment />} />
        <Route path="financeiro" element={<FinancialDashboard />} />
        <Route path="settings" element={<Settings />} />
        <Route path="marketing" element={<MarketingStudio />} />
        <Route path="upgrade" element={<Upgrade />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
