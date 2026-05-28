import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import ClientLogin from './pages/ClientLogin';
import ClientDashboard from './pages/ClientDashboard';
import AIChat from './pages/AIChat';
import Account from './pages/Account';
import AdminDashboard from './pages/AdminDashboard';
import { Suspense, lazy } from 'react';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Members = lazy(() => import('./pages/Members'));
const Classes = lazy(() => import('./pages/Classes'));
const AIAssistant = lazy(() => import('./pages/AIAssistant'));
const MyQRCode = lazy(() => import('./pages/MyQRCode'));
const GymCheckInAdmin = lazy(() => import('./pages/GymCheckInAdmin'));
const NutritionScanner = lazy(() => import('./pages/NutritionScanner'));


function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen text-white text-xl">Завантаження...</div>}>
        <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<Landing />} />

          {/* AI Chat - public page */}
          <Route path="/ai" element={<AIChat />} />

          {/* Account page after payment */}
          <Route path="/account" element={<Account />} />

          {/* Client Registration & Login */}
          <Route path="/register" element={<Register />} />
          <Route path="/client/login" element={<ClientLogin />} />
          <Route path="/client/dashboard" element={<ClientDashboard />} />
          <Route path="/client/qr-code" element={<MyQRCode />} />
          <Route path="/nutrition" element={<NutritionScanner />} />

          {/* Admin Login Page */}
          <Route path="/admin/login" element={<Login />} />

          {/* Admin Routes */}
          <Route element={<Layout />}>
            <Route path="/admin" element={<Dashboard />} />
            <Route path="/admin/members" element={<Members />} />
            <Route path="/admin/classes" element={<Classes />} />
            <Route path="/admin/gym-check-in" element={<GymCheckInAdmin />} />
            <Route path="/admin/my-qr-code" element={<MyQRCode />} />
            <Route path="/admin/ai" element={<AIAssistant />} />
            <Route path="/admin/nutrition" element={<NutritionScanner />} />
            <Route path="/admin/management" element={<AdminDashboard />} />
          </Route>

          {/* 404 Page */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
