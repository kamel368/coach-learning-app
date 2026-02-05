import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
import { Plus, Edit2, Trash2, Mail, Shield } from 'lucide-react';

export default function AdminUsers() {
  const navigate = useNavigate();
  const { userData } = useSupabaseAuth();
  const organizationId = userData?.organization_id;
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    role: 'learner',
    password: ''
  });

  // Charger les utilisateurs
  useEffect(() => {
    if (organizationId) {
      loadUsers();
    }
  }, [organizationId]);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Erreur chargement utilisateurs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Créer utilisateur avec Auth automatique
  const handleCreateUser = async (e) => {
    e.preventDefault();
    
    try {
      console.log('🔵 Création utilisateur:', formData.email);
      
      // APPROCHE 1 : Essayer avec auth.admin.createUser (peut échouer avec ANON_KEY)
      let userId = null;
      let authCreated = false;
      let authMethod = 'none';
      
      try {
        console.log('🔐 Tentative création Auth directe...');
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: formData.email,
          password: formData.password,
          email_confirm: true,
          user_metadata: {
            full_name: formData.full_name,
            role: formData.role
          }
        });
        
        if (!authError && authData?.user) {
          userId = authData.user.id;
          authCreated = true;
          authMethod = 'direct';
          console.log('✅ Auth créé directement avec ID:', userId);
        } else {
          throw authError || new Error('Pas de données Auth');
        }
      } catch (adminError) {
        console.warn('⚠️ Création Auth directe impossible:', adminError.message);
        
        // APPROCHE 2 : Générer UUID et essayer invitation
        userId = crypto.randomUUID();
        console.log('🎲 UUID généré:', userId);
        
        try {
          console.log('📧 Tentative invitation par email...');
          const { error: inviteError } = await supabase.auth.admin.inviteUserByEmail(
            formData.email,
            {
              data: {
                full_name: formData.full_name,
                role: formData.role,
                user_id: userId
              }
            }
          );
          
          if (!inviteError) {
            authCreated = true;
            authMethod = 'invite';
            console.log('✅ Invitation envoyée');
          } else {
            console.warn('⚠️ Invitation impossible:', inviteError.message);
          }
        } catch (inviteError) {
          console.warn('⚠️ Invitation impossible:', inviteError);
        }
      }
      
      // Créer dans la table users
      console.log('💾 Création dans table users avec ID:', userId);
      const { error: dbError } = await supabase
        .from('users')
        .insert([{
          id: userId,
          email: formData.email,
          full_name: formData.full_name,
          role: formData.role,
          organization_id: organizationId,
          is_active: true
        }]);
      
      if (dbError) {
        console.error('❌ Erreur DB:', dbError);
        throw new Error('Erreur table users: ' + dbError.message);
      }
      
      console.log('✅ Utilisateur créé dans la base');
      
      // Message selon la méthode
      let message = '✅ Utilisateur créé avec succès !\n\n';
      
      if (authMethod === 'direct') {
        message += `Email: ${formData.email}
Rôle: ${formData.role}

🎉 Le compte Auth est créé automatiquement !
L'utilisateur peut se connecter immédiatement.`;
      } else if (authMethod === 'invite') {
        message += `Email: ${formData.email}
Rôle: ${formData.role}

📧 Un email d'invitation a été envoyé.
L'utilisateur doit cliquer sur le lien pour activer son compte.`;
      } else {
        message += `Email: ${formData.email}
Rôle: ${formData.role}

⚠️ ÉTAPE MANUELLE REQUISE :

1. Ouvrez Supabase → Authentication → Users
2. Cliquez "Add user"
3. Email: ${formData.email}
4. Password: ${formData.password}
5. User ID: ${userId}
6. ✅ Cochez "Auto Confirm User"

L'ID a été copié dans la console.`;
      }
      
      alert(message);
      
      // Fermer modal et recharger
      setShowModal(false);
      setFormData({ email: '', full_name: '', role: 'learner', password: '' });
      loadUsers();
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      alert('❌ Erreur: ' + error.message);
    }
  };

  const getRoleBadge = (role) => {
    const colors = {
      super_admin: 'bg-purple-100 text-purple-800',
      entity_admin: 'bg-blue-100 text-blue-800',
      trainer: 'bg-green-100 text-green-800',
      learner: 'bg-gray-100 text-gray-800'
    };
    
    const labels = {
      super_admin: 'Super Admin',
      entity_admin: 'Admin',
      trainer: 'Formateur',
      learner: 'Apprenant'
    };
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[role]}`}>
        {labels[role]}
      </span>
    );
  };

  if (loading) {
    return <div className="p-8">Chargement...</div>;
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Utilisateurs</h1>
          <p className="text-gray-600 mt-2">Gérez les utilisateurs de votre organisation</p>
        </div>
        <button
          onClick={() => {
            setFormData({ email: '', full_name: '', role: 'learner', password: '' });
            setShowModal(true);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvel utilisateur
        </button>
      </div>

      {/* Liste utilisateurs */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nom</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rôle</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-gray-900">{user.full_name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-gray-600 flex items-center gap-2">
                    <Mail size={16} />
                    {user.email}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getRoleBadge(user.role)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {user.is_active ? (
                    <span className="text-green-600">Actif</span>
                  ) : (
                    <span className="text-red-600">Inactif</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <button
                    onClick={() => navigate(`/admin/users/${user.id}`)}
                    className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                  >
                    Voir détail →
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal création */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-6">Nouvel utilisateur</h2>
            
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Nom complet</label>
                <input
                  type="text"
                  required
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Jean Dupont"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="jean@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Mot de passe</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Minimum 6 caractères"
                  minLength={6}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Rôle</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="learner">Apprenant</option>
                  <option value="trainer">Formateur</option>
                  <option value="entity_admin">Admin</option>
                </select>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-200 font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
