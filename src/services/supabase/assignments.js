import { supabase } from '../../lib/supabase';

/**
 * Récupérer les programmes assignés à un utilisateur
 * Utilise la table program_assignments (relation)
 */
export const getUserAssignedPrograms = async (userEmail, organizationId) => {
  try {
    console.log('[Supabase Assignments] 📚 Fetching assigned programs for user:', userEmail);
    
    // 1. Récupérer l'ID utilisateur par email
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('email', userEmail)
      .eq('organization_id', organizationId)
      .single();

    if (userError) {
      console.error('[Supabase Assignments] ❌ Error fetching user:', userError);
      return { data: null, error: userError };
    }

    const userId = userData?.id;
    if (!userId) {
      console.log('[Supabase Assignments] ❌ User not found');
      return { data: [], error: null };
    }

    console.log('[Supabase Assignments] ✅ User ID:', userId);

    // 2. Récupérer les assignments depuis program_assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from('program_assignments')
      .select(`
        program_id,
        programs (
          id,
          title,
          description,
          category_id,
          hidden,
          created_at,
          updated_at
        )
      `)
      .eq('user_id', userId);

    if (assignmentsError) {
      console.error('[Supabase Assignments] ❌ Error fetching assignments:', assignmentsError);
      return { data: null, error: assignmentsError };
    }

    console.log('[Supabase Assignments] 📦 Raw assignments:', assignments);
    console.log('[Supabase Assignments] 📦 Raw assignments type:', typeof assignments);
    console.log('[Supabase Assignments] 📦 Raw assignments is array?', Array.isArray(assignments));
    console.log('[Supabase Assignments] 📦 Raw assignments length:', assignments?.length);
    console.log('[Supabase Assignments] 📦 Assignment[0]:', assignments?.[0]);
    console.log('[Supabase Assignments] 📦 Assignment[0].programs:', assignments?.[0]?.programs);
    console.log('[Supabase Assignments] 📦 Assignment[0].programs type:', typeof assignments?.[0]?.programs);

    const programs = assignments
      ?.map(a => a.programs)
      .filter(p => p && !p.hidden) || [];

    console.log('[Supabase Assignments] 📦 Mapped programs (après extraction):', programs);
    console.log('[Supabase Assignments] 📦 Mapped programs length:', programs.length);
    
    if (programs.length > 0) {
      console.log('[Supabase Assignments] 📦 Détails de chaque programme:');
      programs.forEach((prog, index) => {
        console.log(`  [${index}] id: ${prog?.id}, title: ${prog?.title}, hidden: ${prog?.hidden}`);
      });
    } else {
      console.warn('[Supabase Assignments] ⚠️ Aucun programme après filtrage');
      console.warn('[Supabase Assignments] ⚠️ Assignments avant mapping:', assignments);
    }

    console.log('[Supabase Assignments] ✅ Fetched', programs.length, 'assigned programs');

    // 3. Pour chaque programme, compter les chapitres et leçons
    console.log('[Supabase Assignments] 🔢 Début du comptage chapitres/leçons...');
    const programsWithDetails = await Promise.all(
      programs.map(async (program, index) => {
        console.log(`[Supabase Assignments] 🔢 [${index + 1}/${programs.length}] Programme: ${program.id} - ${program.title}`);
        
        // Compter les chapitres
        const { count: chaptersCount } = await supabase
          .from('chapters')
          .select('*', { count: 'exact', head: true })
          .eq('program_id', program.id);

        console.log(`[Supabase Assignments] 🔢 [${index + 1}/${programs.length}] Chapitres: ${chaptersCount || 0}`);

        // Compter les leçons
        const { data: chapters } = await supabase
          .from('chapters')
          .select('id')
          .eq('program_id', program.id);

        let totalLessons = 0;
        if (chapters && chapters.length > 0) {
          const chapterIds = chapters.map(ch => ch.id);
          const { count: lessonsCount } = await supabase
            .from('lessons')
            .select('*', { count: 'exact', head: true })
            .in('chapter_id', chapterIds);
          
          totalLessons = lessonsCount || 0;
        }

        console.log(`[Supabase Assignments] 🔢 [${index + 1}/${programs.length}] Leçons: ${totalLessons}`);

        const result = {
          id: program.id,
          name: program.title,
          title: program.title,
          description: program.description,
          categoryId: program.category_id,
          status: program.hidden ? 'draft' : 'published',
          totalLessons: totalLessons,
          totalChapters: chaptersCount || 0,
          createdAt: { seconds: new Date(program.created_at).getTime() / 1000 },
          updatedAt: { seconds: new Date(program.updated_at).getTime() / 1000 }
        };

        console.log(`[Supabase Assignments] 🔢 [${index + 1}/${programs.length}] Result:`, result);

        return result;
      })
    );

    console.log('[Supabase Assignments] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('[Supabase Assignments] ✅ Programs with details:', programsWithDetails);
    console.log('[Supabase Assignments] ✅ Total programs:', programsWithDetails.length);
    console.log('[Supabase Assignments] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    return { data: programsWithDetails, error: null };

  } catch (error) {
    console.error('[Supabase Assignments] ❌ Exception:', error);
    return { data: null, error };
  }
};

/**
 * Assigner un programme à un utilisateur
 */
export const assignProgramToUser = async (userId, programId, assignedBy) => {
  try {
    const { error } = await supabase
      .from('program_assignments')
      .insert([{
        user_id: userId,
        program_id: programId,
        assigned_by: assignedBy
      }]);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('[Supabase Assignments] ❌ Error assigning:', error);
    return { success: false, error };
  }
};

/**
 * Retirer un programme d'un utilisateur
 */
export const unassignProgramFromUser = async (userId, programId) => {
  try {
    const { error } = await supabase
      .from('program_assignments')
      .delete()
      .eq('user_id', userId)
      .eq('program_id', programId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('[Supabase Assignments] ❌ Error unassigning:', error);
    return { success: false, error };
  }
};
