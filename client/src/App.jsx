import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import UploadBill from './pages/UploadBill';
import BillForm from './pages/BillForm';
import MyBills from './pages/MyBills';
import BillDetail from './pages/BillDetail';
import AuditReport from './pages/AuditReport';
import Rules from './pages/Rules';
import Profile from './pages/Profile';

function App() {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="loading-center" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="workspace-column">
        <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
        <main className="main-workspace">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/upload" element={<ProtectedRoute><UploadBill /></ProtectedRoute>} />
            <Route path="/bills/new" element={<ProtectedRoute><BillForm /></ProtectedRoute>} />
            <Route path="/bills/:id/edit" element={<ProtectedRoute><BillForm /></ProtectedRoute>} />
            <Route path="/bills" element={<ProtectedRoute><MyBills /></ProtectedRoute>} />
            <Route path="/bills/:id" element={<ProtectedRoute><BillDetail /></ProtectedRoute>} />
            <Route path="/reports/:id" element={<ProtectedRoute><AuditReport /></ProtectedRoute>} />
            <Route path="/rules" element={<ProtectedRoute roles={['ADMIN']}><Rules /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/login" element={<Navigate to="/dashboard" replace />} />
            <Route path="/register" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
        <footer className="disclaimer-bar">
          <ShieldAlert size={14} strokeWidth={1.8} />
          <span>
            Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
