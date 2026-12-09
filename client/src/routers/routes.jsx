import PaymentsWalletPage from '../features/payments/PaymentsWalletPage';
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import SymptomManagementPage from '../features/symptoms/pages/SymptomManagementPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import UsersPage from '../features/users/pages/UsersPage';
import WorkersManagementPage from '../features/workers/pages/WorkersManagementPage';
import FaceReviewsPage from '../features/workers/pages/FaceReviewsPage';
import OrdersManagementPage from '../features/orders/pages/OrdersManagementPage';
import CategoryManagementPage from '../features/services/pages/CategoryManagementPage';
import ServiceManagementPage from '../features/services/pages/ServiceManagementPage';
import AnalyticsPage from '../features/analytics/pages/AnalyticsPage';
import SystemSettingsPage from '../features/settings/pages/SystemSettingsPage';
import WorkerDashboardPage from '../features/workers/pages/WorkerDashboardPage';
import BankAccountsPage from '../features/banking/BankAccountsPage';
import SupportManagementPage from '../features/support/pages/SupportManagementPage';
import FeedbackManagementPage from '../features/feedback/pages/FeedbackManagementPage';
import WorkerServiceRequestsPage from '../features/worker-services/pages/WorkerServiceRequestsPage';
import HomePage from '../pages/HomePage';
import HomeMobileView from '../features/customer/views/HomeMobileView';
import ProtectedRoute from '../app/router/ProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';
import Ai01ReviewPage from '../pages/ai01-review/Ai01ReviewPage';
import AiManagementPage, {AiManagementLegacyRedirect} from '../pages/ai01-review/AiManagementPage';
import { useAuth } from '../store/authStore';

const TestAiPage = import.meta.env.DEV ? lazy(() => import('../pages/test-ai/TestAiPage')) : null;

// Điều hướng trang gốc dựa theo vai trò tài khoản đã đăng nhập
function HomeOrDashboardRedirect() {
  const { role } = useAuth();
  const normalizedRole = String(role || '').toUpperCase();

  if (normalizedRole === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  if (normalizedRole === 'WORKER') {
    return <Navigate to="/worker/dashboard" replace />;
  }
  return <HomePage />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {TestAiPage && <Route path="/test-ai/*" element={<Suspense fallback={<div className="p-8 text-slate-300">Đang tải AI Studio…</div>}><TestAiPage /></Suspense>} />}
      {/* 1. Public Authentication Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* 2. Admin Management Protected Routes with AdminLayout */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="ai01" element={<AiManagementPage />} />
        <Route path="ai01/:section" element={<AiManagementLegacyRedirect />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="bank-accounts" element={<BankAccountsPage />} />
        <Route path="workers" element={<WorkersManagementPage />} />
        <Route path="face-reviews" element={<FaceReviewsPage />} />
        <Route path="worker-services" element={<WorkerServiceRequestsPage />} />
        <Route path="categories" element={<CategoryManagementPage />} />
        <Route path="symptoms" element={<SymptomManagementPage />} />
        <Route path="services" element={<ServiceManagementPage />} />
        <Route path="orders" element={<OrdersManagementPage />} />
        <Route path="payments" element={<PaymentsWalletPage />} />
        <Route path="commissions" element={<div className="p-4 text-slate-500">Chức năng Hoa hồng & Chiết khấu đang hoàn thiện.</div>} />
        <Route path="disputes" element={<div className="p-4 text-slate-500">Chức năng Khiếu nại & Tranh chấp đang hoàn thiện.</div>} />
        <Route path="support" element={<SupportManagementPage />} />
        <Route path="feedback" element={<FeedbackManagementPage />} />
        <Route path="reports" element={<AnalyticsPage />} />
        <Route path="settings" element={<SystemSettingsPage />} />
      </Route>

      {/* Assigned non-admin reviewers have a separate workspace; API enforces all ACLs. */}
      <Route path="/ai01/:section" element={<ProtectedRoute><Ai01ReviewPage /></ProtectedRoute>} />
      {/* 3. Worker Protected Routes */}
      <Route
        path="/worker/dashboard"
        element={
          <ProtectedRoute allowedRoles={['WORKER']}>
            <WorkerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="/worker" element={<Navigate to="/worker/dashboard" replace />} />

      {/* 4. Customer / Home Route & Direct Services Route */}
      <Route
        path="/"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN', 'WORKER']}>
            <HomeOrDashboardRedirect />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mobile"
        element={
          <div className="min-h-screen bg-slate-900 py-6 sm:py-10 px-2 sm:px-4">
            <HomeMobileView />
          </div>
        }
      />
      <Route
        path="/services"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN', 'WORKER']}>
            <HomePage initialTab="services" />
          </ProtectedRoute>
        }
      />

      {/* 5. Fallback Catch-all Route */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
