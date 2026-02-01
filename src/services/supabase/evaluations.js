import { supabase } from '../../lib/supabase';

/**
 * Récupérer toutes les évaluations d'un programme
 * @param {string} programId - UUID du programme
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<Array>} Liste des évaluations
 */
export const getEvaluations = async (programId, organizationId) => {
  try {
    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        programs!inner (
          organization_id
        )
      `)
      .eq('program_id', programId)
      .eq('programs.organization_id', organizationId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    
    console.log('✅ Évaluations chargées:', data?.length || 0);
    return data;
  } catch (error) {
    console.error('❌ Erreur getEvaluations:', error);
    throw error;
  }
};

/**
 * Récupérer une évaluation spécifique
 * @param {string} evaluationId - UUID de l'évaluation
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<Object>} Évaluation
 */
export const getEvaluationById = async (evaluationId, organizationId) => {
  try {
    const { data, error } = await supabase
      .from('evaluations')
      .select(`
        *,
        programs!inner (
          organization_id
        )
      `)
      .eq('id', evaluationId)
      .eq('programs.organization_id', organizationId)
      .single();

    if (error) throw error;
    
    console.log('✅ Évaluation chargée:', data.title);
    return data;
  } catch (error) {
    console.error('❌ Erreur getEvaluationById:', error);
    throw error;
  }
};

/**
 * Créer une nouvelle évaluation
 * @param {Object} evaluationData - Données de l'évaluation
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<Object>} Évaluation créée
 */
export const createEvaluation = async (evaluationData, organizationId) => {
  try {
    // 1. Vérifier que le programme appartient à l'organisation
    const { data: program, error: programError } = await supabase
      .from('programs')
      .select('id, organization_id')
      .eq('id', evaluationData.program_id)
      .single();

    if (programError) throw programError;
    
    if (program?.organization_id !== organizationId) {
      throw new Error('Unauthorized: Program does not belong to your organization');
    }

    // 2. Créer l'évaluation
    const { data, error } = await supabase
      .from('evaluations')
      .insert([evaluationData])
      .select()
      .single();

    if (error) throw error;
    
    console.log('✅ Évaluation créée:', data.id);
    return data;
  } catch (error) {
    console.error('❌ Erreur createEvaluation:', error);
    throw error;
  }
};

/**
 * Mettre à jour une évaluation
 * @param {string} evaluationId - UUID de l'évaluation
 * @param {Object} updates - Champs à mettre à jour
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<Object>} Évaluation mise à jour
 */
export const updateEvaluation = async (evaluationId, updates, organizationId) => {
  try {
    // 1. Vérifier appartenance org
    const { data: evaluation, error: checkError } = await supabase
      .from('evaluations')
      .select(`
        id,
        programs!inner (
          organization_id
        )
      `)
      .eq('id', evaluationId)
      .single();

    if (checkError) throw checkError;
    
    if (evaluation?.programs?.organization_id !== organizationId) {
      throw new Error('Unauthorized');
    }

    // 2. Mettre à jour
    const { data, error } = await supabase
      .from('evaluations')
      .update(updates)
      .eq('id', evaluationId)
      .select()
      .single();

    if (error) throw error;
    
    console.log('✅ Évaluation mise à jour:', data.id);
    return data;
  } catch (error) {
    console.error('❌ Erreur updateEvaluation:', error);
    throw error;
  }
};

/**
 * Supprimer une évaluation
 * @param {string} evaluationId - UUID de l'évaluation
 * @param {string} organizationId - UUID de l'organisation
 * @returns {Promise<void>}
 */
export const deleteEvaluation = async (evaluationId, organizationId) => {
  try {
    // 1. Vérifier appartenance org
    const { data: evaluation, error: checkError } = await supabase
      .from('evaluations')
      .select(`
        id,
        programs!inner (
          organization_id
        )
      `)
      .eq('id', evaluationId)
      .single();

    if (checkError) throw checkError;
    
    if (evaluation?.programs?.organization_id !== organizationId) {
      throw new Error('Unauthorized');
    }

    // 2. Supprimer
    const { error } = await supabase
      .from('evaluations')
      .delete()
      .eq('id', evaluationId);

    if (error) throw error;
    
    console.log('✅ Évaluation supprimée:', evaluationId);
  } catch (error) {
    console.error('❌ Erreur deleteEvaluation:', error);
    throw error;
  }
};
