import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useSupabaseAuth } from '../hooks/useSupabaseAuth';
import { ArrowLeft, Mail, Shield, Plus, Trash2 } from 'lucide-react';

export default function AdminUserDetail() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { userData } = useSupabaseAuth();
  const organizationId = userData?.organization_id;
  
  const [user, setUser] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [allPrograms, setAllPrograms] = useState([]);
  const [assignedProgramIds, setAssignedProgramIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (userId && organizationId) {
      loadUserData();
    }
  }, [userId, organizationId]);

  const loadUserData = async () => {
    try {
      // 1. Charger l'utilisateur
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (userError) throw userError;
      setUser(userData);

      // 2. Charger TOUS les programmes
      const { data: allProgs, error: progsError } = await supabase
        .from('programs')
        .select('*')
        .eq('organization_id', organizationId);

      if (progsError) throw progsError;
      setAllPrograms(allProgs || []);

      // 3. Charger les assignments
      const { data: assignments, error: assignError } = await supabase
        .from('program_assignments')
        .select('program_id, programs(*)')
        .eq('user_id', userId);

      if (assignError) throw assignError;
      
      const assignedIds = assignments?.map(a => a.program_id) || [];
      setAssignedProgramIds(assignedIds);
      
      const assignedPrograms = assignments?.map(a => a.programs) || [];
      setPrograms(assignedPrograms);

    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignProgram = async (programId) => {
    try {
      const { error } = await supabase
        .from('program_assignments')
        .insert([{
          user_id: userId,
          program_id: programId,
          assigned_by: userData.id
        }]);

      if (error) throw error;
      
      alert('✅ Programme assigné !');
      setShowModal(false);
      loadUserData();
    } catch (error) {
      console.error('Erreur:', error);
      alert('❌ Erreur: ' + error.message);
    }
  };

  const handleUnassignProgram = async (programId) => {
    if (!confirm('Retirer ce programme ?')) return;
    
    try {
      const { error } = await supabase
        .from('program_assignments')
        .delete()
        .eq('user_id', userId)
        .eq('program_id', programId);

      if (error) throw error;
      
      alert('✅ Programme retiré !');
      loadUserData();
    } catch (error) {
      console.error('Erreur:', error);
      alert('❌ Erreur: ' + error.message);
    }
  };

  const getRoleBadge = (role) => {
    const colors = {
      entity_admin: 'bg-blue-100 text-blue-800',
      trainer: 'bg-green-100 text-green-800',
      learner: 'bg-gray-100 text-gray-800'
    };
    return colors[role] || colors.learner;
  };

  if (loading) {
    return <div className="p-8">Chargement...</div>;
  }

  if (!user) {
    return <div className="p-8">Utilisateur introuvable</div>;
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate('/admin/users')}
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          <ArrowLeft size={24} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Détail Utilisateur</h1>
          <p className="text-gray-600 mt-1">Gérez les programmes assignés</p>
        </div>
      </div>

      {/* Card Profil */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
            <span className="text-2xl font-bold text-blue-600">
              {user?.full_name?.charAt(0) || '?'}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-bold">{user?.full_name}</h2>
            <div className="flex items-center gap-2 text-gray-600 text-sm">
              <Mail size={16} />
              {user?.email}
            </div>
            <div className="mt-2">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRoleBadge(user?.role)}`}>
                {user?.role === 'entity_admin' ? 'Admin' : user?.role === 'trainer' ? 'Formateur' : 'Apprenant'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Programmes assignés */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold">Programmes assignés</h3>
          <button
            onClick={() => setShowModal(true)}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:from-blue-700 hover:to-blue-800 font-semibold shadow-lg"
          >
            <Plus size={20} />
            Assigner un programme
          </button>
        </div>

        {programs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Aucun programme assigné
          </div>
        ) : (
          <div className="space-y-3">
            {programs.map((prog) => (
              <div key={prog.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-semibold">{prog.title}</div>
                  {prog.description && (
                    <div className="text-sm text-gray-600">{prog.description}</div>
                  )}
                </div>
                <button
                  onClick={() => handleUnassignProgram(prog.id)}
                  className="text-red-600 hover:text-red-800 p-2"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Assigner */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full max-h-[80vh] overflow-auto">
            <h2 className="text-2xl font-bold mb-6">Assigner un programme</h2>
            
            {allPrograms.filter(p => !assignedProgramIds.includes(p.id)).length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Tous les programmes sont déjà assignés
              </div>
            ) : (
              <div className="space-y-2">
                {allPrograms.filter(p => !assignedProgramIds.includes(p.id)).map((prog) => (
                  <button
                    key={prog.id}
                    onClick={() => handleAssignProgram(prog.id)}
                    className="w-full text-left p-4 border rounded-lg hover:bg-blue-50 hover:border-blue-300"
                  >
                    <div className="font-semibold">{prog.title}</div>
                    {prog.description && (
                      <div className="text-sm text-gray-600">{prog.description}</div>
                    )}
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => setShowModal(false)}
              className="w-full mt-6 bg-gray-100 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-200 font-semibold"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
