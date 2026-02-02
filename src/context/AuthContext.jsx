import { createContext, useContext, useState, useEffect } from 'react';
// TODO: Ce fichier utilise Firebase et doit être complètement migré vers Supabase
// Pour l'instant, les imports Firebase sont commentés pour éviter les erreurs 404
// import { auth, db } from '../firebase';
// import { onAuthStateChanged, signOut } from 'firebase/auth';
// import { doc, getDoc } from 'firebase/firestore';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';

// Créer le contexte
const AuthContext = createContext();

// Hook personnalisé
export const useAuth = () => useContext(AuthContext);

// Organisation par défaut
const DEFAULT_ORG_ID = 'org_default';

// Provider
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [organizationId, setOrganizationId] = useState(null);
  const [organizationInfo, setOrganizationInfo] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Mode "Voir comme" - pour les admins qui veulent voir le compte d'un apprenant
  const [viewAsUserId, setViewAsUserId] = useState(null);

  useEffect(() => {
    // TODO: Migrer complètement vers Supabase Auth
    // Code Firebase temporairement désactivé pour éviter les erreurs
    console.warn('⚠️ AuthContext utilise encore Firebase - Migration nécessaire');
    
    // Initialiser avec un état vide pour éviter les erreurs
    setLoading(false);
    
    /*
    // Code Firebase original (désactivé)
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // ... code Firebase ...
    });
    
    return () => unsubscribe();
    */
  }, [viewAsUserId]);

  // Helpers pour les chemins Firebase
  const getEmployeePath = (userId = null) => {
    const id = userId || user?.uid;
    if (!organizationId || !id) return null;
    return `organizations/${organizationId}/employees/${id}`;
  };

  const getLearningPath = (userId = null) => {
    const id = userId || user?.uid;
    if (!organizationId || !id) return null;
    return `organizations/${organizationId}/employees/${id}/learning`;
  };

  const getProgramsPath = () => {
    if (!organizationId) return 'programs';
    return `organizations/${organizationId}/programs`;
  };

  const getOrgPath = () => {
    if (!organizationId) return null;
    return `organizations/${organizationId}`;
  };

  // Fonction pour activer le mode "viewAs"
  const enableViewAs = (userId) => {
    setViewAsUserId(userId);
    localStorage.setItem('viewAsUserId', userId);
  };
  
  // Fonction pour désactiver le mode "viewAs"
  const disableViewAs = () => {
    setViewAsUserId(null);
    localStorage.removeItem('viewAsUserId');
    localStorage.removeItem('viewAsUserEmail');
    window.location.reload(); // Recharger pour revenir à l'état normal
  };

  // Fonction de déconnexion
  const logout = async () => {
    try {
      console.log('🚪 Déconnexion en cours...');
      
      // Nettoyer le mode "viewAs" si actif
      if (viewAsUserId) {
        localStorage.removeItem('viewAsUserId');
        localStorage.removeItem('viewAsUserEmail');
        localStorage.removeItem('viewAsUserName');
        setViewAsUserId(null);
      }
      
      // TODO: Migrer vers Supabase Auth
      console.warn('⚠️ Déconnexion Firebase désactivée - Migration nécessaire');
      
      /*
      // Déconnexion Firebase (désactivé)
      await signOut(auth);
      */
      
      // Réinitialiser les états
      setUser(null);
      setUserRole(null);
      setEmployeeData(null);
      setOrganizationId(null);
      setOrganizationInfo(null);
      setIsSuperAdmin(false);
      
      console.log('✅ Déconnexion réussie');
    } catch (error) {
      console.error('❌ Erreur lors de la déconnexion:', error);
      throw error;
    }
  };

  const value = {
    user,
    userRole,
    isSuperAdmin,
    isAdmin: userRole === 'admin' || isSuperAdmin,
    isTrainer: userRole === 'trainer',
    isLearner: userRole === 'learner',
    organizationId,
    organizationInfo,
    employeeData,
    loading,
    viewAsUserId,
    enableViewAs,
    disableViewAs,
    logout,
    signOut: logout, // Alias pour compatibilité avec Navbar
    getEmployeePath,
    getLearningPath,
    getProgramsPath,
    getOrgPath,
    DEFAULT_ORG_ID
  };

  console.log('🎯 AuthContext:', { email: user?.email, userRole, isSuperAdmin, organizationId });

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Export du contexte pour useContext direct si nécessaire
export { AuthContext };

export default AuthProvider;
