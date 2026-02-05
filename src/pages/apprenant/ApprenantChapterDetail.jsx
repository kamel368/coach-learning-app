import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { getChapter } from '../../services/supabase/chapters';
import { getLessonsWithProgress } from '../../services/supabase/lessons';
import { calculateChapterProgress } from '../../services/supabase/lessonCompletions';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, BookOpen, CheckCircle, Clock, Circle, PlayCircle, Target } from 'lucide-react';
import ProgressCircle from '../../components/ProgressCircle';

export default function ApprenantChapterDetail() {
  const { programId, chapterId } = useParams();
  const navigate = useNavigate();
  const { user } = useSupabaseAuth();

  const [chapter, setChapter] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chapterProgress, setChapterProgress] = useState({ completed: 0, total: 0, percentage: 0 });

  useEffect(() => {
    if (user && chapterId) {
      loadChapterData();
      loadExercises();
    }
  }, [user, chapterId]);

  const loadExercises = async () => {
    try {
      console.log('📚 Chargement exercices du chapitre:', chapterId);

      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .eq('chapter_id', chapterId)
        .eq('hidden', false)
        .order('order', { ascending: true });

      if (error) throw error;
      
      console.log('✅ Exercices chargés:', data?.length || 0);
      setExercises(data || []);
    } catch (error) {
      console.error('❌ Erreur chargement exercices:', error);
      setExercises([]);
    }
  };

  const loadChapterData = async () => {
    try {
      setLoading(true);

      // 1. Charger le chapitre
      const { data: chapterData, error: chapterError } = await getChapter(chapterId);
      
      if (chapterError) {
        console.error('Erreur chargement chapitre:', chapterError);
        setLoading(false);
        return;
      }

      if (!chapterData) {
        console.error('Chapitre non trouvé');
        navigate(`/apprenant/programs/${programId}`);
        return;
      }

      setChapter(chapterData);

      // 2. Charger les leçons avec progression
      const { data: lessonsData, error: lessonsError } = await getLessonsWithProgress(chapterId, user.id);
      
      if (lessonsError) {
        console.error('Erreur chargement leçons:', lessonsError);
        setLoading(false);
        return;
      }

      console.log('[ApprenantChapterDetail] 📊 Lessons received:', lessonsData);
      console.log('[ApprenantChapterDetail] 📊 First lesson data:', lessonsData?.[0]);
      setLessons(lessonsData || []);
      
      // 3. Calculer la progression du chapitre
      console.log('[ApprenantChapterDetail] 📊 Calcul progression du chapitre...');
      console.log('[ApprenantChapterDetail] 📊 Chapter ID:', chapterId);
      console.log('[ApprenantChapterDetail] 📊 User ID (auth.users):', user.id);
      const progressData = await calculateChapterProgress(chapterId, user.id);
      console.log('[ApprenantChapterDetail] 📊 Progression reçue:', progressData);
      console.log('[ApprenantChapterDetail] 📊 Percentage:', progressData.percentage);
      setChapterProgress(progressData);
      
      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      setLoading(false);
    }
  };

  const handleLessonClick = (lessonId) => {
    navigate(`/apprenant/programs/${programId}/chapters/${chapterId}/lessons/${lessonId}`);
  };

  const getCompletionStats = () => {
    // Utiliser les données calculées par le service
    return chapterProgress;
  };

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f5f7fa'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📖</div>
          <div style={{ fontSize: 16, color: '#666' }}>
            Chargement du chapitre...
          </div>
        </div>
      </div>
    );
  }

  if (!chapter) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f5f7fa'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
            Chapitre introuvable
          </div>
          <button
            onClick={() => navigate(`/apprenant/programs/${programId}`)}
            style={{
              marginTop: 16,
              padding: '12px 24px',
              background: '#3b82f6',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Retour au programme
          </button>
        </div>
      </div>
    );
  }

  const stats = getCompletionStats();

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#f5f7fa',
      padding: 24
    }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <button
          onClick={() => navigate(`/apprenant/programs/${programId}`)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 16px',
            background: 'white',
            border: '1px solid #e0e0e0',
            borderRadius: 8,
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 500,
            color: '#333'
          }}
        >
          <ArrowLeft size={18} />
          Retour au programme
        </button>
      </div>

      {/* Chapter Info */}
      <div style={{
        background: 'white',
        borderRadius: 16,
        padding: 32,
        marginBottom: 24,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'flex-start', 
          gap: 24 
        }}>
          <div style={{
            width: 80,
            height: 80,
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <BookOpen size={36} color="white" />
          </div>

          <div style={{ flex: 1 }}>
            <h1 style={{ 
              fontSize: 28, 
              fontWeight: 700, 
              marginBottom: 8,
              color: '#1a1a1a'
            }}>
              {chapter.title}
            </h1>
            
            {chapter.description && (
              <p style={{ 
                fontSize: 15, 
                color: '#666', 
                lineHeight: 1.6,
                marginBottom: 16 
              }}>
                {chapter.description}
              </p>
            )}

            {/* Stats */}
            <div style={{ 
              display: 'flex', 
              gap: 24, 
              alignItems: 'center',
              marginTop: 16 
            }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8 
              }}>
                <BookOpen size={18} color="#666" />
                <span style={{ fontSize: 14, color: '#666' }}>
                  {stats.total} leçon{stats.total > 1 ? 's' : ''}
                </span>
              </div>

              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8 
              }}>
                <CheckCircle size={18} color="#4CAF50" />
                <span style={{ fontSize: 14, color: '#666' }}>
                  {stats.completed} complétée{stats.completed > 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Progression */}
          <div style={{
            textAlign: 'right',
            minWidth: 120
          }}>
            <div style={{ 
              fontSize: 42, 
              fontWeight: 700,
              color: stats.percentage === 100 ? '#4CAF50' : '#3b82f6',
              marginBottom: 4 
            }}>
              {stats.percentage}%
            </div>
            <div style={{ 
              fontSize: 13, 
              color: '#666' 
            }}>
              Complété
            </div>
          </div>
        </div>

        {/* Barre de progression */}
        <div style={{ marginTop: 24 }}>
          <div style={{
            width: '100%',
            height: 12,
            background: '#e0e0e0',
            borderRadius: 6,
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${stats.percentage}%`,
              height: '100%',
              background: stats.percentage === 100 
                ? 'linear-gradient(90deg, #4CAF50, #81C784)'
                : 'linear-gradient(90deg, #f093fb, #f5576c)',
              transition: 'width 0.5s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Leçons */}
      <div>
        <h2 style={{ 
          fontSize: 20, 
          fontWeight: 700, 
          marginBottom: 16,
          color: '#1a1a1a'
        }}>
          Leçons
        </h2>

        {lessons.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: 12,
            padding: 48,
            textAlign: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📖</div>
            <div style={{ fontSize: 16, color: '#666' }}>
              Aucune leçon disponible pour le moment
            </div>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 12 
          }}>
            {lessons.map((lesson) => {
              const progress = lesson.completion_percentage || 0;
              console.log('[Render] Lesson:', lesson.title, 'Progress:', progress, 'Full data:', lesson);
              
              return (
                <div
                  key={lesson.id}
                  onClick={() => handleLessonClick(lesson.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '16px 20px',
                    background: 'white',
                    border: '2px solid #e5e7eb',
                    borderRadius: 12,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
                  }}
                  onMouseEnter={(e) => {
                    const color = progress === 100 ? '#10b981' : progress > 0 ? '#f59e0b' : '#9ca3af';
                    e.currentTarget.style.borderColor = color;
                    e.currentTarget.style.transform = 'translateX(4px)';
                    e.currentTarget.style.boxShadow = `0 4px 12px ${color}40`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.transform = 'translateX(0)';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                  }}
                >
                  {/* Cercle de progression */}
                  <ProgressCircle 
                    progress={progress}
                    size={56}
                    showPercentage={false}
                    showCheckmark={true}
                  />
                  
                  {/* Info leçon */}
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 16,
                      fontWeight: 600,
                      color: '#1f2937',
                      marginBottom: 4
                    }}>
                      {lesson.title}
                    </div>
                    <div style={{
                      fontSize: 13,
                      color: '#6b7280',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap'
                    }}>
                      {/* Durée */}
                      {lesson.duration_minutes && (
                        <div style={{ 
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4
                        }}>
                          <Clock size={14} />
                          <span>{lesson.duration_minutes} min</span>
                        </div>
                      )}
                      
                      {/* Badge progression (si en cours) */}
                      {progress > 0 && progress < 100 && (
                        <>
                          <span>•</span>
                          <span style={{ color: '#f59e0b', fontWeight: 600 }}>
                            {Math.round(progress)}% complété
                          </span>
                        </>
                      )}
                      
                      {/* Badge terminé */}
                      {progress === 100 && (
                        <>
                          <span>•</span>
                          <span style={{ color: '#10b981', fontWeight: 600 }}>
                            ✓ Terminé
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {/* Flèche */}
                  <div style={{ 
                    fontSize: 20, 
                    color: progress === 100 ? '#10b981' : progress > 0 ? '#f59e0b' : '#9ca3af',
                    flexShrink: 0
                  }}>
                    →
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION EXERCICES */}
      {exercises.length > 0 && (
        <div style={{ marginTop: 40 }}>
          <h2 style={{ 
            fontSize: 20, 
            fontWeight: 700, 
            marginBottom: 16,
            color: '#1a1a1a'
          }}>
            🎯 Exercices ({exercises.length})
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {exercises.map((exercise) => (
              <div
                key={exercise.id}
                onClick={() => navigate(`/apprenant/exercise/${exercise.id}`)}
                style={{
                  padding: 24,
                  background: 'white',
                  border: '2px solid #e5e7eb',
                  borderRadius: 12,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#fbbf24';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(251, 191, 36, 0.25)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
                }}
              >
                {/* Icône */}
                <div style={{
                  width: 56,
                  height: 56,
                  background: '#fef3c7',
                  border: '2px solid #fbbf24',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <Target size={28} color="#d97706" strokeWidth={2.5} />
                </div>

                {/* Contenu */}
                <div style={{ flex: 1 }}>
                  <div style={{ 
                    fontSize: 18, 
                    fontWeight: 600, 
                    color: '#1a1a1a',
                    marginBottom: 8
                  }}>
                    {exercise.title}
                  </div>
                  
                  {/* Badge type */}
                  <div style={{
                    display: 'inline-block',
                    padding: '4px 12px',
                    background: '#fef3c7',
                    border: '1px solid #fbbf24',
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#d97706'
                  }}>
                    {exercise.exercise_type === 'flashcard' ? 'Flashcard' :
                     exercise.exercise_type === 'true_false' ? 'Vrai/Faux' :
                     exercise.exercise_type === 'qcm' ? 'QCM' :
                     exercise.exercise_type === 'qcm_selective' ? 'QCM Sélectif' :
                     exercise.exercise_type === 'reorder' ? 'Réorganiser' :
                     exercise.exercise_type === 'drag_drop' ? 'Glisser-Déposer' :
                     exercise.exercise_type === 'match_pairs' ? 'Paires' :
                     'Exercice'}
                  </div>
                </div>

                {/* Flèche */}
                <div style={{ 
                  fontSize: 24, 
                  color: '#9ca3af',
                  flexShrink: 0
                }}>
                  →
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
