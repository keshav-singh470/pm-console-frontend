import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import TaskDetailPage from './pages/TaskDetailPage';
import MyWorkPage from './pages/MyWorkPage';
import UsersPage from './pages/UsersPage';
import MyProfilePage from './pages/MyProfilePage';
import CatalogPage from './pages/CatalogPage';

// HashRouter is used so this can be served as a plain static build (e.g.
// from Render's static site hosting or a simple `vite preview`) without
// needing server-side rewrite rules for client-side routes.
export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <HashRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/tasks/:id" element={<TaskDetailPage />} />
              <Route path="/my-work" element={<MyWorkPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/profile" element={<MyProfilePage />} />
              <Route path="/catalog" element={<CatalogPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </HashRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
