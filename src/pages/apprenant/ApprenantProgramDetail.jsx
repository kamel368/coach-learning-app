import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { getPrograms } from '../../services/supabase/programs';
import { getChaptersByProgram, countLessonsByChapter } from '../../services/supabase/chapters';
import { calculateProgramProgress } from '../../services/supabase/lessonCompletions';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, BookOpen, Clock, ChevronRight, CheckCircle } from 'lucide-react';
import ProgressCircle from '../../components/ProgressCircle';

export default function ApprenantProgramDetail() {
  const { programId } = useParams();
  const navigate = useNavigate();
  const { user, organizationId } = useSupabaseAuth();

  const [program, setProgram] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [chaptersWithProgress, setChaptersWithProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [programCompletion, setProgramCompletion] = useState(0);

  useEffect(() => {
    if (user && organizationId && programId) {
      loadProgramData();
    }
  }, [user, organizationId, programId]);

  const loadProgramData = async () => {
    try {
      setLoading(true);

      // 1. Charger le programme
      const { data: programs, error: programError } = await getPrograms(organizationId);
      
      if (programError) {
        console.error('Erreur chargement programme:', programError);
        setLoading(false);
        return;
      }

      const foundProgram = programs?.find(p => p.id === programId);
      
      if (!foundProgram) {
        console.error('Programme non trouvé');
        navigate('/apprenant/dashboard');
        return;
      }

      setProgram(foundProgram);

      // 2. Charger les chapitres
      const { data: chaptersData, error: chaptersError } = await getChaptersByProgram(programId);
      
      if (chaptersError) {
        console.error('Erreur chargement chapitres:', chaptersError);
        setLoading(false);
        return;
      }

      setChapters(chaptersData || []);

      // 3. Charger le nombre de leçons et exercices pour chaque chapitre
      const chaptersWithDetails = await Promise.all(
        (chaptersData || []).map(async (chapter) => {
          const { count } = await countLessonsByChapter(chapter.id);
          
          // Charger aussi les exercices pour comptage
          const { data: exercises } = await supabase
            .from('exercises')
            .select('id, exercise_data')
            .eq('chapter_id', chapter.id)
            .eq('hidden', false);
          
          // Charger les leçons du chapitre pour calculer la progression
          const { data: lessons } = await supabase
            .from('lessons')
            .select('id')
            .eq('chapter_id', chapter.id)
            .eq('hidden', false);
          
          const lessonIds = lessons?.map(l => l.id) || [];
          
          // Charger la progression pour ce chapitre
          let completedLessons = 0;
          if (lessonIds.length > 0) {
            // Charger depuis lesson_completions (la vraie table utilisée)
            const { data: completionsData } = await supabase
              .from('lesson_completions')
              .select('lesson_id')
              .eq('user_id', user.id)
              .in('lesson_id', lessonIds);
            
            completedLessons = completionsData?.length || 0;
          }
          
          return {
            ...chapter,
            lessonsCount: count,
            exercises: exercises || [],
            completedLessons,
            chapterPercentage: count > 0 ? Math.round((completedLessons / count) * 100) : 0
          };
        })
      );

      setChaptersWithProgress(chaptersWithDetails);
      setChapters(chaptersWithDetails);

      // 4. Calculer la progression globale
      console.log('[ApprenantProgramDetail] 📊 Calcul progression du programme...');
      console.log('[ApprenantProgramDetail] 📊 Program ID:', programId);
      console.log('[ApprenantProgramDetail] 📊 User ID (auth.users):', user.id);
      const progressData = await calculateProgramProgress(programId, user.id);
      console.log('[ApprenantProgramDetail] 📊 Progression reçue:', progressData);
      console.log('[ApprenantProgramDetail] 📊 Percentage:', progressData.percentage);
      setProgramCompletion(progressData.percentage);

      setLoading(false);
    } catch (error) {
      console.error('Erreur:', error);
      setLoading(false);
    }
  };

  const handleChapterClick = (chapterId) => {
    navigate(`/apprenant/programs/${programId}/chapters/${chapterId}`);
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
          <div style={{ 
            fontSize: 48, 
            marginBottom: 16 
          }}>📚</div>
          <div style={{ 
            fontSize: 16, 
            color: '#666' 
          }}>Chargement du programme...</div>
        </div>
      </div>
    );
  }

  if (!program) {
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
            Programme introuvable
          </div>
          <button
            onClick={() => navigate('/apprenant/dashboard')}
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
            Retour au dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#f5f7fa',
      padding: 24
    }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <button
          onClick={() => navigate('/apprenant/dashboard')}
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
          Retour au dashboard
        </button>
      </div>

      {/* Programme Info */}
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
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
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
              {program.title || program.name}
            </h1>
            
            {program.description && (
              <p style={{ 
                fontSize: 15, 
                color: '#666', 
                lineHeight: 1.6,
                marginBottom: 16 
              }}>
                {program.description}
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
                  {chapters.length} chapitre{chapters.length > 1 ? 's' : ''}
                </span>
              </div>

              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 8 
              }}>
                <Clock size={18} color="#666" />
                <span style={{ fontSize: 14, color: '#666' }}>
                  {program.duration_minutes || 0} min
                </span>
              </div>
            </div>
          </div>

          {/* Progression globale */}
          <div style={{
            textAlign: 'right',
            minWidth: 120
          }}>
            <div style={{ 
              fontSize: 42, 
              fontWeight: 700,
              color: programCompletion === 100 ? '#4CAF50' : '#3b82f6',
              marginBottom: 4 
            }}>
              {programCompletion}%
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
              width: `${programCompletion}%`,
              height: '100%',
              background: programCompletion === 100 
                ? 'linear-gradient(90deg, #4CAF50, #81C784)'
                : 'linear-gradient(90deg, #3b82f6, #60a5fa)',
              transition: 'width 0.5s ease'
            }} />
          </div>
        </div>
      </div>

      {/* Chapitres */}
      <div>
        <h2 style={{ 
          fontSize: 20, 
          fontWeight: 700, 
          marginBottom: 16,
          color: '#1a1a1a'
        }}>
          Chapitres
        </h2>

        {chaptersWithProgress.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: 12,
            padding: 48,
            textAlign: 'center',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📚</div>
            <div style={{ fontSize: 16, color: '#666' }}>
              Aucun chapitre disponible pour le moment
            </div>
          </div>
        ) : (
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: 12 
          }}>
            {chaptersWithProgress.map((chapter, index) => {
              const chapterProgress = chapter.chapterPercentage || 0;
              
              return (
                <div
                  key={chapter.id}
                  onClick={() => handleChapterClick(chapter.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '20px 24px',
                    background: 'white',
                    border: '2px solid #e5e7eb',
                    borderRadius: 12,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
                  }}
                  onMouseEnter={(e) => {
                    const color = chapterProgress === 100 ? '#10b981' : chapterProgress > 0 ? '#3b82f6' : '#9ca3af';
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
                    progress={chapterProgress}
                    size={64}
                    number={index + 1}
                    showCheckmark={true}
                    showPercentage={false}
                  />
                  
                  {/* Info chapitre */}
                  <div style={{ flex: 1 }}>
                    <div style={{
                      fontSize: 18,
                      fontWeight: 700,
                      color: '#1f2937',
                      marginBottom: 6
                    }}>
                      {chapter.title}
                    </div>
                    {chapter.description && (
                      <div style={{
                        fontSize: 14,
                        color: '#6b7280',
                        marginBottom: 6,
                        lineHeight: 1.4
                      }}>
                        {chapter.description}
                      </div>
                    )}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      fontSize: 13,
                      color: '#9ca3af'
                    }}>
                      <span>📖 {chapter.lessonsCount || 0} leçon{(chapter.lessonsCount || 0) > 1 ? 's' : ''}</span>
                      {chapterProgress > 0 && chapterProgress < 100 && (
                        <>
                          <span>•</span>
                          <span style={{ color: '#3b82f6', fontWeight: 600 }}>
                            {chapter.completedLessons || 0}/{chapter.lessonsCount || 0} complétées
                          </span>
                        </>
                      )}
                      {chapterProgress === 100 && (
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
                    fontSize: 24,
                    color: chapterProgress === 100 ? '#10b981' : chapterProgress > 0 ? '#3b82f6' : '#9ca3af',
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

      {/* BOUTON ÉVALUATION FINALE */}
      {(() => {
        // Compter le nombre total d'exercices et questions
        const totalExercises = chapters.reduce((sum, chapter) => {
          return sum + (chapter.exercises?.length || 0);
        }, 0);

        const totalQuestions = chapters.reduce((sum, chapter) => {
          return sum + (chapter.exercises || []).reduce((exSum, exercise) => {
            return exSum + (exercise.exercise_data?.blocks?.length || 0);
          }, 0);
        }, 0);

        if (totalExercises === 0) return null;

        return (
          <div style={{
            marginTop: 40,
            padding: 32,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: 16,
            textAlign: 'center',
            boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)'
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🎓</div>
            <div style={{
              fontSize: 24,
              fontWeight: 700,
              color: 'white',
              marginBottom: 12
            }}>
              Évaluation finale
            </div>
            <div style={{
              fontSize: 16,
              color: 'rgba(255, 255, 255, 0.9)',
              marginBottom: 24
            }}>
              {totalQuestions} questions · Seuil: 70% · Temps: 60 min
            </div>
            <button
              onClick={() => navigate(`/apprenant/evaluation/${programId}`)}
              style={{
                padding: '16px 48px',
                background: 'white',
                border: 'none',
                borderRadius: 12,
                cursor: 'pointer',
                fontSize: 18,
                fontWeight: 700,
                color: '#667eea',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 6px 30px rgba(0, 0, 0, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.2)';
              }}
            >
              🚀 Passer l'évaluation
            </button>
          </div>
        );
      })()}
    </div>
  );
}
