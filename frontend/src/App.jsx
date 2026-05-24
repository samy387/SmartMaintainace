import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { AppProvider } from "./context/AppContext";
import { API_BASE } from "./config/env";
import { readStoredSession } from "./utils/storedSession";
import { ProfessionalLoader } from "./components/ProfessionalLoader";

import Auth from "./pages/Auth";
import AdminDashboard from "./pages/AdminDashboard";
import MaintenanceDashboard from "./pages/MaintenanceDashboard";
import SupervisorDashboard from "./pages/SupervisorDashboard";
import OperatorDashboard from "./pages/OperatorDashboard";
import MachineDetails from "./pages/MachineDetails";
import UploadData from "./pages/UploadData";
import WelcomePage from "./pages/WelcomePage";
import Layout from "./components/Layout";
import IPInputScreen from "./pages/IPInputScreen";
import QRScanner from "./pages/QRScanner";

// New diagram screens
import DeviceListScreen from "./pages/DeviceListScreen";
import SensorDataScreen from "./pages/SensorDataScreen";
import PredictionScreen from "./pages/PredictionScreen";
import AlertScreen from "./pages/AlertScreen";
import MaintenanceReportScreen from "./pages/MaintenanceReportScreen";

// QPhone - QR Mobile Access (Admin Only)
import QPhone from "./pages/QPhone";

function AppInner() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchRole = useCallback(async (token) => {
    const normalizeRole = (r) => {
      if (r == null || typeof r !== 'string') return 'Operator';
      const v = r.trim();
      if (v === 'Administrator') return 'Admin';
      return v;
    };
    try {
      const res = await fetch(`${API_BASE}/api/get_my_role`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const text = await res.text();
      let data = {};
      if (text.trim()) {
        try {
          data = JSON.parse(text);
        } catch {
          console.error('get_my_role: response is not JSON');
        }
      }
      if (res.ok && data.role) {
        setRole(normalizeRole(data.role));
        setEmail(typeof data.email === 'string' ? data.email : '');
      } else {
        const s = readStoredSession();
        setRole('Operator');
        setEmail(typeof s?.user?.email === 'string' ? s.user.email : '');
      }
    } catch (e) {
      console.error(e);
      const s = readStoredSession();
      setRole('Operator');
      setEmail(typeof s?.user?.email === 'string' ? s.user.email : '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const s = readStoredSession();
    const token = typeof s?.access_token === 'string' ? s.access_token : '';
    if (s && token) {
      setSession(s);
      fetchRole(token);
    } else {
      if (s && !token) {
        try {
          sessionStorage.removeItem('session');
        } catch {
          /* ignore */
        }
      }
      setLoading(false);
    }
  }, [fetchRole]);

  const handleLogout = () => {
    sessionStorage.clear();
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center"
        style={{ background: 'var(--bg-primary)' }}>
        <ProfessionalLoader 
          text="SmartMaint AI" 
          subtext="Loading platform..." 
          size="lg"
        />
      </div>
    );
  }

  return (
    <Router>
      <div className="tech-dots" />
      <Routes>
        <Route path="/ip-setup" element={<IPInputScreen />} />
        <Route path="/scan" element={<QRScanner />} />
        {!session ? (
          <Route
            path="*"
            element={
              <Auth
                setSession={(s) => {
                  setSession(s);
                  fetchRole(s.access_token);
                }}
              />
            }
          />
        ) : (
          <Route element={<Layout role={role} email={email} onLogout={handleLogout} />}>
            {/* ── Welcome / Dashboard ── */}
            <Route path="/" element={<WelcomePage role={role} email={email} />} />

            {/* ── Role dashboards ── */}
            <Route path="/admin/*"       element={role === 'Admin'       ? <AdminDashboard />       : <Navigate to="/" />} />
            <Route path="/maintenance/*" element={role === 'Maintenance' ? <MaintenanceDashboard /> : <Navigate to="/" />} />
            <Route path="/supervisor/*"  element={role === 'Supervisor'  ? <SupervisorDashboard />  : <Navigate to="/" />} />
            <Route path="/operator/*"    element={role === 'Operator'    ? <OperatorDashboard />    : <Navigate to="/" />} />

            {/* ── Diagram screen sequence ── */}
            <Route path="/devices"                    element={<DeviceListScreen />} />
            <Route path="/device/:id"                 element={<MachineDetails />} />
            <Route path="/device/:id/sensors"         element={<SensorDataScreen />} />
            <Route path="/device/:id/prediction"      element={<PredictionScreen />} />
            <Route path="/alerts"                     element={<AlertScreen />} />
            <Route path="/reports"                    element={<MaintenanceReportScreen />} />

            {/* ── Legacy/misc ── */}
            <Route path="/upload"        element={<UploadData />} />
            <Route path="/machine/:id"   element={<MachineDetails />} />
            
            {/* ── QPhone - QR Mobile Access (Admin Only) ── */}
            <Route path="/qphone"        element={role === 'Admin' ? <QPhone /> : <Navigate to="/" />} />
            
            <Route path="*"              element={<Navigate to="/" />} />
          </Route>
        )}
      </Routes>
    </Router>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
