import { supabase } from '../../lib/supabase';

/**
 * Marquer une leçon comme complétée
 */
export const markLessonAsCompleted = async (lessonId, userId) => {
  console.log('[Lesson Completions] 📝 Marking lesson as completed:', { lessonId, userId });

  try {
    const { data, error } = await supabase
      .from('lesson_completions')
      .upsert(
        {
          user_id: userId,
          lesson_id: lessonId,
          completed_at: new Date().toISOString(),
        },
        {
          onConflict: 'user_id,lesson_id',
          ignoreDuplicates: false
        }
      )
      .select()
      .single();

    if (error) {
      console.error('[Lesson Completions] ❌ Error:', error);
      throw error;
    }

    console.log('[Lesson Completions] ✅ Lesson marked as completed');
    return { data, error: null };
  } catch (error) {
    console.error('[Lesson Completions] ❌ Error marking lesson:', error);
    return { data: null, error };
  }
};

/**
 * Vérifier si une leçon est complétée
 */
export const isLessonCompleted = async (lessonId, userId) => {
  try {
    const { data, error } = await supabase
      .from('lesson_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .maybeSingle();

    if (error) throw error;
    return !!data;
  } catch (error) {
    console.error('[Lesson Completions] ❌ Error checking completion:', error);
    return false;
  }
};

/**
 * Récupérer toutes les leçons complétées d'un utilisateur pour un programme
 */
export const getCompletedLessonsForProgram = async (programId, userId) => {
  try {
    const { data, error } = await supabase
      .from('lesson_completions')
      .select(`
        lesson_id,
        completed_at,
        lessons!inner (
          id,
          title,
          chapter_id,
          chapters!inner (
            id,
            program_id
          )
        )
      `)
      .eq('user_id', userId)
      .eq('lessons.chapters.program_id', programId);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('[Lesson Completions] ❌ Error fetching completions:', error);
    return [];
  }
};

/**
 * Calculer la progression d'un programme
 */
export const calculateProgramProgress = async (programId, userId) => {
  console.log('[Lesson Completions] 📊 Calculating progress for program:', programId);
  console.log('[Lesson Completions] 📊 User ID:', userId);

  try {
    // 1. Récupérer tous les chapitres du programme (seulement les visibles)
    const { data: chapters, error: chaptersError } = await supabase
      .from('chapters')
      .select('id')
      .eq('program_id', programId)
      .eq('hidden', false);

    if (chaptersError) {
      console.error('[Lesson Completions] ❌ Error fetching chapters:', chaptersError);
      throw chaptersError;
    }

    console.log('[Lesson Completions] 📊 Chapters found:', chapters?.length || 0);

    if (!chapters || chapters.length === 0) {
      console.log('[Lesson Completions] ⚠️ No chapters found for program');
      return { completed: 0, total: 0, percentage: 0 };
    }

    const chapterIds = chapters.map(c => c.id);
    console.log('[Lesson Completions] 📊 Chapter IDs:', chapterIds);

    // 2. Récupérer toutes les leçons de ces chapitres (seulement les visibles)
    const { data: lessons, error: lessonsError } = await supabase
      .from('lessons')
      .select('id')
      .in('chapter_id', chapterIds)
      .eq('hidden', false);

    if (lessonsError) {
      console.error('[Lesson Completions] ❌ Error fetching lessons:', lessonsError);
      throw lessonsError;
    }

    const totalLessons = lessons?.length || 0;
    console.log('[Lesson Completions] 📊 Total lessons found:', totalLessons);

    if (totalLessons === 0) {
      console.log('[Lesson Completions] ⚠️ No lessons found in chapters');
      return { completed: 0, total: 0, percentage: 0 };
    }

    const lessonIds = lessons.map(l => l.id);
    console.log('[Lesson Completions] 📊 Lesson IDs:', lessonIds);

    // 3. Récupérer les leçons complétées par l'utilisateur
    const { data: completions, error: completionsError } = await supabase
      .from('lesson_completions')
      .select('lesson_id')
      .eq('user_id', userId)
      .in('lesson_id', lessonIds);

    if (completionsError) {
      console.error('[Lesson Completions] ❌ Error fetching completions:', completionsError);
      throw completionsError;
    }

    const completedLessons = completions?.length || 0;
    const percentage = Math.round((completedLessons / totalLessons) * 100);

    console.log(`[Lesson Completions] 📊 Completions found:`, completions);
    console.log(`[Lesson Completions] 📊 Progress: ${completedLessons}/${totalLessons} = ${percentage}%`);

    return {
      completed: completedLessons,
      total: totalLessons,
      percentage
    };
  } catch (error) {
    console.error('[Lesson Completions] ❌ Error calculating progress:', error);
    return { completed: 0, total: 0, percentage: 0 };
  }
};

/**
 * Calculer la progression d'un chapitre
 */
export const calculateChapterProgress = async (chapterId, userId) => {
  console.log('[Lesson Completions] 📊 Calculating progress for chapter:', chapterId);
  console.log('[Lesson Completions] 📊 User ID:', userId);
  
  try {
    // 1. Récupérer toutes les leçons du chapitre (seulement les visibles)
    const { data: lessons, error: lessonsError } = await supabase
      .from('lessons')
      .select('id')
      .eq('chapter_id', chapterId)
      .eq('hidden', false);

    if (lessonsError) {
      console.error('[Lesson Completions] ❌ Error fetching lessons:', lessonsError);
      throw lessonsError;
    }

    const totalLessons = lessons?.length || 0;
    console.log('[Lesson Completions] 📊 Total lessons found:', totalLessons);

    if (totalLessons === 0) {
      console.log('[Lesson Completions] ⚠️ No lessons found in chapter');
      return { completed: 0, total: 0, percentage: 0 };
    }

    const lessonIds = lessons.map(l => l.id);
    console.log('[Lesson Completions] 📊 Lesson IDs:', lessonIds);

    // 2. Récupérer les leçons complétées
    const { data: completions, error: completionsError } = await supabase
      .from('lesson_completions')
      .select('lesson_id')
      .eq('user_id', userId)
      .in('lesson_id', lessonIds);

    if (completionsError) {
      console.error('[Lesson Completions] ❌ Error fetching completions:', completionsError);
      throw completionsError;
    }

    const completedLessons = completions?.length || 0;
    const percentage = Math.round((completedLessons / totalLessons) * 100);

    console.log(`[Lesson Completions] 📊 Completions found:`, completions);
    console.log(`[Lesson Completions] 📊 Progress: ${completedLessons}/${totalLessons} = ${percentage}%`);

    return {
      completed: completedLessons,
      total: totalLessons,
      percentage
    };
  } catch (error) {
    console.error('[Lesson Completions] ❌ Error calculating chapter progress:', error);
    return { completed: 0, total: 0, percentage: 0 };
  }
};
