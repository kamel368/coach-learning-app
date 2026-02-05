// src/App.jsx
import './lib/supabase';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
// import { AuthProvider } from "./context/AuthContext"; // ❌ Firebase - Obsolète
import { SupabaseAuthProvider } from "./contexts/SupabaseAuthContext";
import { ToastProvider } from "./contexts/ToastContext";
import ToastContainer from "./components/Toast/ToastContainer";
import ProtectedRoute from "./components/ProtectedRoute";

// Scripts de migration obsolètes supprimés (archivés dans /scripts-archive)
// TODO: Migrer les utilitaires vers Supabase si nécessaire
// import './utils/migrateProgramStatus';

import Sidebar, { SIDEBAR_WIDTH, SIDEBAR_WIDTH_COLLAPSED } from "./components/Sidebar";
import { useState, useEffect } from "react";

// Pages Auth
import Login from "./pages/login";
import RegisterPage from "./pages/RegisterPage";
import { Menu } from "lucide-react";

// Pages Super Admin
import SuperAdminLayout from "./layouts/SuperAdminLayout";
import SuperAdminDashboard from "./pages/superadmin/SuperAdminDashboard";
import SuperAdminOrganizations from "./pages/superadmin/SuperAdminOrganizations";
import SuperAdminUsers from "./pages/superadmin/SuperAdminUsers";
import SuperAdminSettings from "./pages/superadmin/SuperAdminSettings";

// Pages Admin
import Dashboard from "./pages/Dashboard";
import AdminPrograms from "./pages/AdminPrograms";
import AdminUsers from "./pages/AdminUsers";
import AdminUserDetail from "./pages/AdminUserDetail";
import AdminProgramDetail from "./pages/AdminProgramDetail";
// import AuditPage from "./pages/admin/AuditPage"; // SUPPRIMÉ - Page de migration obsolète
// import CreateTestExercises from "./pages/admin/CreateTestExercises"; // SUPPRIMÉ - Page de test obsolète
// import EmployeeDetailPage from "./pages/admin/EmployeeDetailPage"; // SUPPRIMÉ - Ancien Firebase

// ✅ Nouvelle page Teachizy-like
import LessonEditorPage from "./pages/LessonEditorPage";

// ✅ Builder d'exercices
import ExerciseEditorPage from "./pages/admin/ExerciseEditorPage";
import ExerciseEditorPageSupabase from "./pages/admin/ExerciseEditorPageSupabase";

// Pages Apprenant - V2
import ApprenantLayout from './components/apprenant/ApprenantLayout';
import ApprenantDashboard from './pages/apprenant/ApprenantDashboard';
import ApprenantProgramDetail from './pages/apprenant/ApprenantProgramDetail';
import ApprenantChapterDetail from './pages/apprenant/ApprenantChapterDetail';
import ApprenantLessonViewer from './pages/apprenant/ApprenantLessonViewer';
import ApprenantExerciseView from './pages/apprenant/ApprenantExerciseView';
import EvaluationView from './pages/apprenant/EvaluationView';

function AppContent() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  
  // Pages en plein écran (sans sidebar principale)
  const isFullScreen = 
  (location.pathname.includes('/lessons/') && location.pathname.includes('/edit')) ||
  location.pathname.startsWith('/apprenant') || // ✅ Masquer sidebar sur pages apprenant
  location.pathname.startsWith('/superadmin') || // ✅ Masquer sidebar sur pages super admin
  location.pathname === '/login' ||
  location.pathname === '/register' ||
  location.pathname === '/';

  // Détecter la taille d'écran et ajuster le comportement
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      
      // Fermer la sidebar automatiquement sur mobile/tablette
      if (mobile && sidebarOpen) {
        setSidebarOpen(false);
      }
    };

    // Initialiser
    handleResize();

    // Écouter les changements de taille
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fonction pour calculer le marginLeft en fonction de la taille d'écran
  const getMarginLeft = () => {
    if (isFullScreen) return 0;
    // Sur mobile/tablette (< 1024px), pas de margin car sidebar en overlay
    if (isMobile) return 0;
    return sidebarOpen ? SIDEBAR_WIDTH : SIDEBAR_WIDTH_COLLAPSED;
  };

  return (
    <div className="app-layout">
      {!isFullScreen && <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />}

      {/* Bouton toggle mobile - Visible uniquement sur tablette/mobile */}
      {!isFullScreen && isMobile && (
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            position: 'fixed',
            top: '1rem',
            left: '1rem',
            zIndex: 1110,
            width: '44px',
            height: '44px',
            border: 'none',
            background: 'white',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            cursor: 'pointer',
            color: '#374151',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#F9FAFB';
            e.currentTarget.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'white';
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          <Menu size={24} />
        </button>
      )}

      <div
        className="main-content"
        style={{
          marginLeft: getMarginLeft(),
          minHeight: "100vh",
          background: "var(--color-bg)",
          transition: "margin-left 0.3s ease",
        }}
      >
        <Routes>
          {/* Routes principales */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Routes Super Admin avec layout spécifique */}
          <Route
            path="/superadmin"
            element={
              <ProtectedRoute allowedRoles={['superadmin']}>
                <SuperAdminLayout />
              </ProtectedRoute>
            }
          >
            <Route path="dashboard" element={<SuperAdminDashboard />} />
            <Route path="organizations" element={<SuperAdminOrganizations />} />
            <Route path="users" element={<SuperAdminUsers />} />
            <Route path="settings" element={<SuperAdminSettings />} />
          </Route>

          {/* Routes Admin */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/programs"
            element={
              <ProtectedRoute>
                <AdminPrograms />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute>
                <AdminUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users/:userId"
            element={
              <ProtectedRoute>
                <AdminUserDetail />
              </ProtectedRoute>
            }
          />
          {/* Route /admin/audit supprimée - Page de migration obsolète */}
          {/* Route /admin/create-test-exercises supprimée - Page de test obsolète */}
          <Route
            path="/admin/programs/:programId"
            element={
              <ProtectedRoute>
                <AdminProgramDetail />
              </ProtectedRoute>
            }
          />

          {/* ✅ Édition riche React-Quill d'une leçon (PLEIN ÉCRAN) */}
          <Route
            path="/admin/programs/:programId/chapters/:chapterId/lessons/:lessonId/edit"
            element={
              <ProtectedRoute>
                <LessonEditorPage />
              </ProtectedRoute>
            }
          />

          {/* ✅ Builder d'exercices (PLEIN ÉCRAN) */}
          <Route
            path="/admin/programs/:programId/chapters/:chapterId/exercises"
            element={
              <ProtectedRoute>
                <ExerciseEditorPage />
              </ProtectedRoute>
            }
          />

          {/* ✅ Éditeur d'exercice Supabase */}
          <Route
            path="/admin/exercise/:exerciseId"
            element={
              <ProtectedRoute>
                <ExerciseEditorPageSupabase />
              </ProtectedRoute>
            }
          />

          {/* Route /admin/users ancienne supprimée - Remplacée par nouvelle AdminUsers */}
          {/* Route /admin/employees/:employeeId supprimée - Ancien Firebase (EmployeeDetailPage) */}

          {/* Routes Apprenant - V2 */}
          <Route path="/apprenant" element={<ApprenantLayout />}>
            <Route path="dashboard" element={
              <ProtectedRoute>
                <ApprenantDashboard />
              </ProtectedRoute>
            } />
            
            {/* ✅ Détail d'un programme */}
            <Route path="programs/:programId" element={
              <ProtectedRoute>
                <ApprenantProgramDetail />
              </ProtectedRoute>
            } />
            
            {/* ✅ Détail d'un chapitre */}
            <Route path="programs/:programId/chapters/:chapterId" element={
              <ProtectedRoute>
                <ApprenantChapterDetail />
              </ProtectedRoute>
            } />
            
            {/* ✅ Lecteur de leçon */}
            <Route path="programs/:programId/chapters/:chapterId/lessons/:lessonId" element={
              <ProtectedRoute>
                <ApprenantLessonViewer />
              </ProtectedRoute>
            } />
            
            {/* ✅ Vue exercice apprenant */}
            <Route path="exercise/:exerciseId" element={
              <ProtectedRoute>
                <ApprenantExerciseView />
              </ProtectedRoute>
            } />
            
            {/* 🎓 Évaluation finale du programme */}
            <Route path="evaluation/:programId" element={
              <ProtectedRoute>
                <EvaluationView />
              </ProtectedRoute>
            } />
            
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          {/* ✅ REDIRECTION : Anciennes routes /learner vers nouvelles routes /apprenant */}
          <Route path="/learner/*" element={<Navigate to="/apprenant/dashboard" replace />} />
        </Routes>
      </div>

      {/* Toast Container pour les notifications */}
      <ToastContainer />
    </div>
  );
}


function App() {
  return (
    <SupabaseAuthProvider>
      <ToastProvider>
        <Router>
          <AppContent />
        </Router>
      </ToastProvider>
    </SupabaseAuthProvider>
  );
}

export default App;
