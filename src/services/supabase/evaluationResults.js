import { supabase } from '../../lib/supabase';

/**
 * Récupérer tous les résultats d'un user pour une évaluation
 * @param {string} evaluationId - UUID de l'évaluation
 * @param {string} userId - UUID de l'utilisateur
 * @returns {Promise<Array>} Liste des résultats
 */
export const getEvaluationResults = async (evaluationId, userId) => {
  try {
    const { data, error } = await supabase
      .from('evaluation_results')
      .select('*')
      .eq('evaluation_id', evaluationId)
      .eq('user_id', userId)
      .order('completed_at', { ascending: false });

    if (error) throw error;
    
    console.log('✅ Résultats chargés:', data?.length || 0);
    return data || [];
  } catch (error) {
    console.error('❌ Erreur getEvaluationResults:', error);
    throw error;
  }
};

/**
 * Récupérer le dernier résultat d'un user
 * @param {string} evaluationId - UUID de l'évaluation
 * @param {string} userId - UUID de l'utilisateur
 * @returns {Promise<Object|null>} Dernier résultat ou null
 */
export const getLastResult = async (evaluationId, userId) => {
  try {
    const { data, error } = await supabase
      .from('evaluation_results')
      .select('*')
      .eq('evaluation_id', evaluationId)
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 = "No rows found" (pas d'erreur, juste vide)
      throw error;
    }
    
    return data || null;
  } catch (error) {
    console.error('❌ Erreur getLastResult:', error);
    throw error;
  }
};

/**
 * Enregistrer un nouveau résultat
 * @param {Object} resultData - Données du résultat
 * @returns {Promise<Object>} Résultat enregistré
 */
export const saveEvaluationResult = async (resultData) => {
  try {
    const { data, error } = await supabase
      .from('evaluation_results')
      .insert([{
        user_id: resultData.user_id,
        evaluation_id: resultData.evaluation_id,
        answers: resultData.answers,
        score: resultData.score,
        passed: resultData.passed,
        completed_at: resultData.completed_at || new Date().toISOString()
      }])
      .select()
      .single();

    if (error) throw error;
    
    console.log('✅ Résultat enregistré:', data.id);
    return data;
  } catch (error) {
    console.error('❌ Erreur saveEvaluationResult:', error);
    throw error;
  }
};

/**
 * Statistiques globales d'un apprenant
 * @param {string} userId - UUID de l'utilisateur
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<Object>} Statistiques
 */
export const getUserEvaluationStats = async (userId, organizationId) => {
  try {
    const { data, error } = await supabase
      .from('evaluation_results')
      .select(`
        *,
        evaluations!inner (
          programs!inner (
            organization_id
          )
        )
      `)
      .eq('user_id', userId)
      .eq('evaluations.programs.organization_id', organizationId);

    if (error) throw error;

    // Calculer stats
    const totalAttempts = data.length;
    const passedCount = data.filter(r => r.passed).length;
    const avgScore = data.length > 0
      ? data.reduce((sum, r) => sum + r.score, 0) / data.length
      : 0;

    return {
      totalAttempts,
      passedCount,
      failedCount: totalAttempts - passedCount,
      avgScore: Math.round(avgScore * 10) / 10,
      results: data
    };
  } catch (error) {
    console.error('❌ Erreur getUserEvaluationStats:', error);
    throw error;
  }
};
