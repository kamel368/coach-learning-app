import { useState, useEffect } from 'react';

/**
 * Hook de gamification - VERSION DÉSACTIVÉE
 * TODO: Migrer vers Supabase
 * 
 * Ce hook retourne des valeurs par défaut pour éviter les erreurs
 * La gamification sera réimplémentée dans une version future
 */
export default function useGamification(userId) {
  const [gamificationData, setGamificationData] = useState({
    xp: 0,
    level: 1,
    badges: [],
    currentStreak: 0,
    maxStreak: 0,
    points: 0,
    rank: null,
    nextLevelPoints: 100
  });
  
  const [loading, setLoading] = useState(false);

  // Niveau actuel (valeur par défaut)
  const currentLevel = {
    level: 1,
    xpRequired: 0,
    title: 'Débutant'
  };

  // Progression vers niveau suivant (0%)
  const levelProgress = 0;

  // Badges débloqués (aucun)
  const unlockedBadges = [];

  // Log une seule fois au montage
  useEffect(() => {
    console.warn('⚠️ [useGamification] Système de gamification désactivé - Migration Supabase en attente');
  }, []);

  // Fonctions vides pour compatibilité
  const addPoints = async (points, reason) => {
    console.warn('⚠️ [useGamification] addPoints désactivé');
    return { success: false, message: 'Gamification désactivée' };
  };

  const unlockBadge = async (badgeId) => {
    console.warn('⚠️ [useGamification] unlockBadge désactivé');
    return { success: false, message: 'Gamification désactivée' };
  };

  const updateStreak = async () => {
    console.warn('⚠️ [useGamification] updateStreak désactivé');
    return { success: false, message: 'Gamification désactivée' };
  };

  const refreshGamification = async () => {
    console.warn('⚠️ [useGamification] refreshGamification désactivé');
    return { success: false, message: 'Gamification désactivée' };
  };

  const onLessonCompleted = async () => {
    console.warn('⚠️ [useGamification] onLessonCompleted désactivé');
    return null;
  };

  const onChapterCompleted = async () => {
    console.warn('⚠️ [useGamification] onChapterCompleted désactivé');
    return null;
  };

  const onExerciseCompleted = async () => {
    console.warn('⚠️ [useGamification] onExerciseCompleted désactivé');
    return null;
  };

  const onEvaluationCompleted = async () => {
    console.warn('⚠️ [useGamification] onEvaluationCompleted désactivé');
    return null;
  };

  const onProgramCompleted = async () => {
    console.warn('⚠️ [useGamification] onProgramCompleted désactivé');
    return null;
  };

  const clearNewBadges = () => {
    console.warn('⚠️ [useGamification] clearNewBadges désactivé');
  };

  return {
    // Data
    gamificationData,
    loading,
    error: null,
    newBadges: [],
    
    // Computed
    currentLevel,
    levelProgress,
    allBadges: {},
    unlockedBadges,
    
    // Actions (toutes désactivées)
    addPoints,
    unlockBadge,
    updateStreak,
    refreshGamification,
    onLessonCompleted,
    onChapterCompleted,
    onExerciseCompleted,
    onEvaluationCompleted,
    onProgramCompleted,
    clearNewBadges,
    refresh: refreshGamification
  };
}
