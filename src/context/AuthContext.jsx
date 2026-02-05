// ❌❌❌ FICHIER OBSOLÈTE - NE PLUS UTILISER ❌❌❌
// 
// Ce fichier utilisait Firebase et est maintenant DÉSACTIVÉ
// 
// ✅ UTILISER À LA PLACE : useSupabaseAuth() depuis '../hooks/useSupabaseAuth'
// 
// Ce fichier est conservé temporairement pour éviter les erreurs d'import,
// mais il ne fonctionne plus. Tous les composants doivent migrer vers
// SupabaseAuthContext.
//
// Migration :
//   AVANT : import { useAuth } from '../context/AuthContext';
//           const { user, userRole } = useAuth();
//
//   APRÈS : import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
//           const { user, userData } = useSupabaseAuth();
//           const userRole = userData?.role;
//
// ❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌❌

import { createContext } from 'react';

// Exports vides pour éviter les erreurs d'import
export const AuthContext = createContext(null);

export const useAuth = () => {
  console.warn('⚠️ useAuth() est obsolète. Utilisez useSupabaseAuth() à la place.');
  return {
    user: null,
    userData: null,
    userRole: null,
    organizationId: null,
    loading: false,
    isSuperAdmin: false,
    signOut: async () => {
      console.warn('⚠️ AuthContext.signOut() est obsolète');
    },
    logout: async () => {
      console.warn('⚠️ AuthContext.logout() est obsolète');
    }
  };
};

export const AuthProvider = ({ children }) => {
  console.warn('⚠️ AuthProvider est obsolète. Utilisez SupabaseAuthProvider dans App.jsx');
  return children;
};

export default AuthContext;
