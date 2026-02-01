import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { saveExerciseAttempt } from '../../services/supabase/exerciseHistory';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { ArrowLeft, Target } from 'lucide-react';

export default function ApprenantExerciseView() {
  const { exerciseId } = useParams();
  const navigate = useNavigate();
  const { user, organizationId } = useSupabaseAuth();
  
  const [exercise, setExercise] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [startedAt] = useState(new Date().toISOString());

  useEffect(() => {
    if (user && organizationId && exerciseId) {
      loadExercise();
    }
  }, [exerciseId, user, organizationId]);

  const loadExercise = async () => {
    try {
      console.log('📚 Chargement exercice:', exerciseId);

      const { data, error } = await supabase
        .from('exercises')
        .select(`
          *,
          chapters!inner (
            id,
            title,
            programs!inner (
              organization_id
            )
          )
        `)
        .eq('id', exerciseId)
        .single();

      if (error) throw error;

      // Vérifier organization_id
      if (data?.chapters?.programs?.organization_id !== organizationId) {
        alert('❌ Vous n\'avez pas accès à cet exercice');
        navigate(-1);
        return;
      }

      console.log('✅ Exercice chargé:', data.title);
      setExercise(data);
    } catch (error) {
      console.error('❌ Erreur chargement exercice:', error);
      alert('Erreur lors du chargement de l\'exercice');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!exercise || !user) return;

    try {
      console.log('💾 Soumission exercice...');

      // Calculer le score
      const calculatedScore = calculateScore(exercise, answers);
      
      // Enregistrer dans exercise_results
      await saveExerciseAttempt({
        user_id: user.id,
        exercise_id: exerciseId,
        answers: answers,
        score: calculatedScore,
        started_at: startedAt,
        completed_at: new Date().toISOString()
      });

      console.log('✅ Résultat enregistré - Score:', calculatedScore);
      
      setScore(calculatedScore);
      setSubmitted(true);
      
      // Scroll vers le haut pour voir le score
      window.scrollTo({ top: 0, behavior: 'smooth' });
      
    } catch (error) {
      console.error('❌ Erreur soumission:', error);
      alert('Erreur lors de l\'enregistrement de vos réponses');
    }
  };

  const calculateScore = (exercise, answers) => {
    const blocks = exercise.exercise_data?.blocks || [];
    if (blocks.length === 0) return 0;

    let correct = 0;
    blocks.forEach((block, index) => {
      const userAnswer = answers[`block_${index}`];
      
      // Logique de vérification selon le type
      if (block.type === 'true_false') {
        const correctAnswer = block.content?.correct ?? block.correct;
        if (userAnswer === correctAnswer) correct++;
      } else if (block.type === 'qcm') {
        const correctIndex = block.content?.correctIndex ?? block.correctIndex;
        if (userAnswer === correctIndex) correct++;
      }
      // Ajouter d'autres types selon besoin
    });

    return Math.round((correct / blocks.length) * 100);
  };

  const handleAnswerChange = (blockIndex, value) => {
    setAnswers({
      ...answers,
      [`block_${blockIndex}`]: value
    });
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#f5f7fa'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
          <div style={{ fontSize: 18, color: '#666' }}>
            Chargement de l'exercice...
          </div>
        </div>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div style={{ padding: 40, background: '#f5f7fa', minHeight: '100vh' }}>
        <h1>Exercice introuvable</h1>
        <button onClick={() => navigate(-1)}>← Retour</button>
      </div>
    );
  }

  const blocks = exercise.exercise_data?.blocks || [];

  return (
    <div style={{ 
      maxWidth: 800, 
      margin: '0 auto', 
      padding: 40,
      background: '#f5f7fa',
      minHeight: '100vh'
    }}>
      {/* Header */}
      <button
        onClick={() => navigate(-1)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 16px',
          background: 'white',
          border: '2px solid #e5e7eb',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 14,
          fontWeight: 600,
          color: '#6b7280',
          marginBottom: 24
        }}
      >
        <ArrowLeft size={16} />
        Retour
      </button>

      {/* Card principale */}
      <div style={{
        background: 'white',
        borderRadius: 16,
        padding: 32,
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        marginBottom: 24
      }}>
        {/* En-tête exercice */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          marginBottom: 24
        }}>
          <div style={{
            width: 64,
            height: 64,
            background: '#fef3c7',
            border: '2px solid #fbbf24',
            borderRadius: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Target size={32} color="#d97706" strokeWidth={2.5} />
          </div>

          <div style={{ flex: 1 }}>
            <h1 style={{ 
              fontSize: 28, 
              fontWeight: 700, 
              marginBottom: 8,
              color: '#1a1a1a'
            }}>
              {exercise.title}
            </h1>

            {/* Type */}
            <div style={{
              display: 'inline-block',
              padding: '6px 16px',
              background: '#fef3c7',
              border: '1px solid #fbbf24',
              borderRadius: 8,
              fontSize: 14,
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
        </div>

        {/* Score (si soumis) */}
        {submitted && score !== null && (
          <div style={{
            padding: 24,
            background: score >= 70 ? '#d1fae5' : '#fee2e2',
            border: `2px solid ${score >= 70 ? '#10b981' : '#ef4444'}`,
            borderRadius: 12,
            marginBottom: 24
          }}>
            <div style={{ 
              fontSize: 32, 
              fontWeight: 700,
              color: score >= 70 ? '#047857' : '#dc2626',
              marginBottom: 8
            }}>
              Score : {score}%
            </div>
            <div style={{ 
              fontSize: 16,
              color: score >= 70 ? '#065f46' : '#991b1b'
            }}>
              {score >= 70 ? '✅ Exercice réussi !' : '❌ Exercice non réussi - Réessayez !'}
            </div>
          </div>
        )}
      </div>

      {/* Blocs/Questions */}
      {blocks.length === 0 ? (
        <div style={{
          padding: 40,
          textAlign: 'center',
          background: 'white',
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          color: '#6b7280'
        }}>
          Cet exercice ne contient aucune question.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {blocks.map((block, index) => (
            <div
              key={index}
              style={{
                padding: 24,
                background: 'white',
                border: '2px solid #e5e7eb',
                borderRadius: 12,
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
              }}
            >
              {/* Titre bloc */}
              <div style={{
                fontSize: 18,
                fontWeight: 600,
                color: '#1a1a1a',
                marginBottom: 16
              }}>
                Question {index + 1}
              </div>

              {/* Rendu selon type de bloc */}
              {block.type === 'true_false' && (
                <div>
                  <div style={{ 
                    fontSize: 16, 
                    color: '#374151',
                    marginBottom: 16,
                    lineHeight: 1.6
                  }}>
                    {block.statement || block.content?.statement}
                  </div>

                  <div style={{ display: 'flex', gap: 12 }}>
                    <button
                      onClick={() => !submitted && handleAnswerChange(index, true)}
                      disabled={submitted}
                      style={{
                        flex: 1,
                        padding: '14px 24px',
                        background: answers[`block_${index}`] === true ? '#d1fae5' : 'white',
                        border: '2px solid',
                        borderColor: answers[`block_${index}`] === true ? '#10b981' : '#e5e7eb',
                        borderRadius: 8,
                        cursor: submitted ? 'not-allowed' : 'pointer',
                        fontSize: 16,
                        fontWeight: 600,
                        color: answers[`block_${index}`] === true ? '#047857' : '#6b7280',
                        transition: 'all 0.2s'
                      }}
                    >
                      ✓ Vrai
                    </button>

                    <button
                      onClick={() => !submitted && handleAnswerChange(index, false)}
                      disabled={submitted}
                      style={{
                        flex: 1,
                        padding: '14px 24px',
                        background: answers[`block_${index}`] === false ? '#fee2e2' : 'white',
                        border: '2px solid',
                        borderColor: answers[`block_${index}`] === false ? '#ef4444' : '#e5e7eb',
                        borderRadius: 8,
                        cursor: submitted ? 'not-allowed' : 'pointer',
                        fontSize: 16,
                        fontWeight: 600,
                        color: answers[`block_${index}`] === false ? '#dc2626' : '#6b7280',
                        transition: 'all 0.2s'
                      }}
                    >
                      ✗ Faux
                    </button>
                  </div>
                </div>
              )}

              {block.type === 'qcm' && (
                <div>
                  <div style={{ 
                    fontSize: 16, 
                    color: '#374151',
                    marginBottom: 16,
                    lineHeight: 1.6
                  }}>
                    {block.question || block.content?.question}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(block.options || block.content?.options || []).map((option, optIndex) => (
                      <button
                        key={optIndex}
                        onClick={() => !submitted && handleAnswerChange(index, optIndex)}
                        disabled={submitted}
                        style={{
                          padding: '14px 20px',
                          background: answers[`block_${index}`] === optIndex ? '#eff6ff' : 'white',
                          border: '2px solid',
                          borderColor: answers[`block_${index}`] === optIndex ? '#3b82f6' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontSize: 15,
                          fontWeight: 500,
                          color: answers[`block_${index}`] === optIndex ? '#1e40af' : '#374151',
                          textAlign: 'left',
                          transition: 'all 0.2s'
                        }}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ajouter d'autres types de blocs si nécessaire */}
            </div>
          ))}
        </div>
      )}

      {/* Bouton Soumettre */}
      {!submitted && blocks.length > 0 && (
        <button
          onClick={handleSubmit}
          style={{
            width: '100%',
            padding: '16px 32px',
            background: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
            border: 'none',
            borderRadius: 12,
            cursor: 'pointer',
            fontSize: 18,
            fontWeight: 700,
            color: 'white',
            marginTop: 32,
            transition: 'all 0.2s',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
          }}
        >
          Soumettre mes réponses
        </button>
      )}

      {/* Bouton Refaire (si soumis) */}
      {submitted && (
        <button
          onClick={() => {
            setAnswers({});
            setSubmitted(false);
            setScore(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{
            width: '100%',
            padding: '16px 32px',
            background: 'white',
            border: '2px solid #3b82f6',
            borderRadius: 12,
            cursor: 'pointer',
            fontSize: 18,
            fontWeight: 700,
            color: '#3b82f6',
            marginTop: 16,
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#eff6ff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'white';
          }}
        >
          🔄 Refaire l'exercice
        </button>
      )}
    </div>
  );
}
