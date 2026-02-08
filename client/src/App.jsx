import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ShipmentTracking from './pages/ShipmentTracking';
import Inventory from './pages/Inventory';
import AdminReports from './pages/AdminReports';
import BatchDetail from './pages/BatchDetail';
import ShipmentDetail from './pages/ShipmentDetail';

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="app-shell flex-center" style={{ minHeight: '100vh', background: '#261f32' }}><div className="loading" style={{ color: '#594ba0' }}>Loading...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="track" element={<ShipmentTracking />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="batches/:id" element={<BatchDetail />} />
        <Route path="shipments/:id" element={<ShipmentDetail />} />
        <Route
          path="reports"
          element={
            <ProtectedRoute roles={['regulatory_admin']}>
              <AdminReports />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
