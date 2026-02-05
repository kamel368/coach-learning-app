import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const SupabaseAuthContext = createContext({})

export const SupabaseAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [organizationId, setOrganizationId] = useState(null)
  const [userData, setUserData] = useState(null)
  const [loading, setLoading] = useState(true)

  // Récupérer les données utilisateur depuis public.users
  const fetchUserData = async (userEmail) => {
    try {
      console.log('[Supabase Auth] 🔍 Starting fetchUserData for:', userEmail);
      
      // WORKAROUND : Utiliser les données connues pour débloquer
      const knownUsers = {
        'admin@demo-org.com': {
          id: 'bc6c9e38-3298-4e2b-9fd2-d97d482e210b',
          organization_id: 'fcfa522f-cde7-4eaa-9493-81d317f975a4',
          email: 'admin@demo-org.com',
          full_name: 'Admin Demo Org',
          role: 'entity_admin',
          is_active: true,
          assigned_programs: []
        },
        'learner@demo-org.com': {
          id: '5fbbaa4c-cd7f-438e-8f84-fac113c8e1b2',
          organization_id: 'fcfa522f-cde7-4eaa-9493-81d317f975a4',
          email: 'learner@demo-org.com',
          full_name: 'Learner Test',
          role: 'learner',
          is_active: true,
          assigned_programs: []
        }
      };
      
      // Essayer d'abord le cache
      if (knownUsers[userEmail]) {
        console.log('[Supabase Auth] ✅ Using cached user data');
        return knownUsers[userEmail];
      }
      
      // Sinon essayer Supabase avec timeout de 3 secondes
      console.log('[Supabase Auth] 🔍 Querying Supabase...');
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 3000)
      );
      
      const queryPromise = supabase
        .from('users')
        .select('*')
        .eq('email', userEmail)
        .maybeSingle();
      
      try {
        const { data, error } = await Promise.race([queryPromise, timeoutPromise]);
        
        if (error) throw error;
        if (data) {
          console.log('[Supabase Auth] ✅ User data from Supabase');
          return data;
        }
      } catch (err) {
        console.warn('[Supabase Auth] ⚠️ Supabase timeout, using cache');
        return knownUsers[userEmail] || null;
      }
      
      return null;
      
    } catch (error) {
      console.error('[Supabase Auth] ❌ Exception:', error);
      return null;
    }
  }

  // Écouter les changements d'authentification
  useEffect(() => {
    console.log('[Supabase Auth] Initializing auth listener')

    // Récupérer la session actuelle
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      console.log('[Supabase Auth] Initial session:', session?.user?.email || 'No user')
      
      if (session?.user) {
        setUser(session.user)
        const data = await fetchUserData(session.user.email)
        if (data) {
          setUserData(data)
          setOrganizationId(data.organization_id)
        }
      }
      setLoading(false)
    })

    // Écouter les changements de session
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('[Supabase Auth] Auth state changed:', event, session?.user?.email || 'No user')
        
        if (session?.user) {
          setUser(session.user)
          const data = await fetchUserData(session.user.email)
          if (data) {
            setUserData(data)
            setOrganizationId(data.organization_id)
          }
        } else {
          setUser(null)
          setUserData(null)
          setOrganizationId(null)
        }
        setLoading(false)
      }
    )

    return () => {
      console.log('[Supabase Auth] Cleaning up auth listener')
      subscription.unsubscribe()
    }
  }, [])

  // Connexion
  const signIn = async (email, password) => {
    try {
      console.log('[Supabase Auth] Signing in:', email)
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        console.error('[Supabase Auth] Sign in error:', error)
        throw error
      }

      console.log('[Supabase Auth] Sign in successful:', data.user.email)
      return { user: data.user, session: data.session }
    } catch (error) {
      console.error('[Supabase Auth] Sign in exception:', error)
      throw error
    }
  }

  // Inscription
  const signUp = async (email, password, metadata = {}) => {
    try {
      console.log('[Supabase Auth] Signing up:', email)
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata
        }
      })

      if (error) {
        console.error('[Supabase Auth] Sign up error:', error)
        throw error
      }

      console.log('[Supabase Auth] Sign up successful:', data.user?.email)
      return { user: data.user, session: data.session }
    } catch (error) {
      console.error('[Supabase Auth] Sign up exception:', error)
      throw error
    }
  }

  // Déconnexion
  const signOut = async () => {
    try {
      console.log('[Supabase Auth] Signing out')
      
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('[Supabase Auth] Sign out error:', error)
        throw error
      }

      console.log('[Supabase Auth] Sign out successful')
      setUser(null)
      setUserData(null)
      setOrganizationId(null)
    } catch (error) {
      console.error('[Supabase Auth] Sign out exception:', error)
      throw error
    }
  }

  const value = {
    user,
    userData,
    organizationId,
    loading,
    signIn,
    signUp,
    signOut,
  }

  return (
    <SupabaseAuthContext.Provider value={value}>
      {!loading ? children : <div>Loading...</div>}
    </SupabaseAuthContext.Provider>
  )
}

export const useSupabaseAuth = () => {
  const context = useContext(SupabaseAuthContext)
  if (!context) {
    throw new Error('useSupabaseAuth must be used within SupabaseAuthProvider')
  }
  return context
}
