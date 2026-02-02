import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';

export default function EvaluationView() {
  const { programId } = useParams();
  const navigate = useNavigate();
  const { user, organizationId } = useSupabaseAuth();
  
  const [program, setProgram] = useState(null);
  const [allQuestions, setAllQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);
  const [passed, setPassed] = useState(false);
  const [startTime] = useState(new Date());

  useEffect(() => {
    loadEvaluation();
  }, [programId]);

  const loadEvaluation = async () => {
    try {
      console.log('📚 Chargement évaluation programme:', programId);

      // 1. Charger le programme
      const { data: programData, error: programError } = await supabase
        .from('programs')
        .select('*')
        .eq('id', programId)
        .eq('organization_id', organizationId)
        .single();

      if (programError) throw programError;
      setProgram(programData);

      // 2. Charger tous les chapitres du programme
      const { data: chapters, error: chaptersError } = await supabase
        .from('chapters')
        .select('id, title')
        .eq('program_id', programId)
        .order('order', { ascending: true });

      if (chaptersError) throw chaptersError;

      // 3. Pour chaque chapitre, charger les exercices
      const questions = [];
      
      for (const chapter of chapters) {
        const { data: exercises, error: exercisesError } = await supabase
          .from('exercises')
          .select('*')
          .eq('chapter_id', chapter.id)
          .eq('hidden', false)
          .order('order', { ascending: true });

        if (exercisesError) throw exercisesError;

        // 4. Extraire les questions de chaque exercice
        exercises.forEach((exercise, exIndex) => {
          const blocks = exercise.exercise_data?.blocks || [];
          
          blocks.forEach((block, blockIndex) => {
            questions.push({
              id: `${exercise.id}_${blockIndex}`,
              exerciseId: exercise.id,
              exerciseTitle: exercise.title,
              chapterTitle: chapter.title,
              blockIndex,
              type: block.type,
              content: block,
              points: block.points || 10
            });
          });
        });
      }

      console.log('✅ Questions compilées:', questions.length);
      setAllQuestions(questions);

    } catch (error) {
      console.error('❌ Erreur chargement évaluation:', error);
      alert('Erreur lors du chargement de l\'évaluation');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (questionId, value) => {
    setAnswers({
      ...answers,
      [questionId]: value
    });
  };

  const handleSubmit = async () => {
    if (!user || !program) return;

    try {
      console.log('💾 Soumission évaluation...');

      // Calculer le score
      let correctCount = 0;
      const totalQuestions = allQuestions.length;

      allQuestions.forEach(question => {
        const userAnswer = answers[question.id];
        const block = question.content;

        // Vérifier selon le type
        if (block.type === 'flashcard') {
          if (userAnswer === 'yes') correctCount++;
        } else if (block.type === 'true_false') {
          if (userAnswer === block.correctAnswer) correctCount++;
        } else if (block.type === 'qcm') {
          if (userAnswer === block.correctAnswer) correctCount++;
        } else if (block.type === 'qcm_selectif') {
          const correct = block.correctAnswers || [];
          const user = Array.isArray(userAnswer) ? userAnswer : [];
          const isCorrect = 
            correct.length === user.length &&
            correct.every(ans => user.includes(ans));
          if (isCorrect) correctCount++;
        }
        // Ajouter autres types si nécessaire
      });

      const finalScore = Math.round((correctCount / totalQuestions) * 100);
      const hasPassed = finalScore >= 70;

      setScore(finalScore);
      setPassed(hasPassed);
      setSubmitted(true);

      // Enregistrer dans evaluation_results
      const { error } = await supabase
        .from('evaluation_results')
        .insert([{
          user_id: user.id,
          program_id: programId,
          answers: answers,
          score: finalScore,
          total_questions: totalQuestions,
          passed: hasPassed,
          completed_at: new Date().toISOString()
        }]);

      if (error) throw error;

      console.log('✅ Résultat enregistré - Score:', finalScore);
      
      // Scroll en haut
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (error) {
      console.error('❌ Erreur soumission:', error);
      alert('Erreur lors de l\'enregistrement');
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh'
      }}>
        <div style={{ fontSize: 18, color: '#6b7280' }}>
          Chargement de l'évaluation...
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      maxWidth: 900, 
      margin: '0 auto', 
      padding: 40 
    }}>
      {/* Header */}
      <button
        onClick={() => navigate(-1)}
        style={{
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
        ← Retour
      </button>

      {/* Titre */}
      <div style={{
        textAlign: 'center',
        marginBottom: 40
      }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🎓</div>
        <h1 style={{ 
          fontSize: 32, 
          fontWeight: 700, 
          marginBottom: 8,
          color: '#1f2937'
        }}>
          Évaluation finale
        </h1>
        <div style={{
          fontSize: 18,
          color: '#6b7280'
        }}>
          {program?.title}
        </div>
        <div style={{
          fontSize: 14,
          color: '#9ca3af',
          marginTop: 8
        }}>
          {allQuestions.length} questions · Seuil: 70% · Temps: 60 min
        </div>
      </div>

      {/* Score (si soumis) */}
      {submitted && score !== null && (
        <div style={{
          padding: 32,
          background: passed ? '#d1fae5' : '#fee2e2',
          border: `3px solid ${passed ? '#10b981' : '#ef4444'}`,
          borderRadius: 16,
          textAlign: 'center',
          marginBottom: 40
        }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>
            {passed ? '🎉' : '📚'}
          </div>
          <div style={{ 
            fontSize: 48, 
            fontWeight: 700,
            color: passed ? '#047857' : '#dc2626',
            marginBottom: 12
          }}>
            {score}%
          </div>
          <div style={{ 
            fontSize: 24,
            fontWeight: 600,
            color: passed ? '#065f46' : '#991b1b',
            marginBottom: 16
          }}>
            {passed ? 'Félicitations ! Évaluation réussie !' : 'Évaluation non réussie'}
          </div>
          <div style={{
            fontSize: 16,
            color: passed ? '#047857' : '#dc2626'
          }}>
            {passed 
              ? `Vous avez obtenu ${score}% (seuil: 70%)`
              : `Vous avez obtenu ${score}% (seuil requis: 70%)`}
          </div>
        </div>
      )}

      {/* Questions */}
      {allQuestions.length === 0 ? (
        <div style={{
          padding: 60,
          textAlign: 'center',
          background: '#f9fafb',
          borderRadius: 12
        }}>
          Aucune question disponible
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {allQuestions.map((question, index) => {
            const block = question.content;

            return (
              <div
                key={question.id}
                style={{
                  padding: 28,
                  background: 'white',
                  border: '2px solid #e5e7eb',
                  borderRadius: 12
                }}
              >
                {/* Numéro + Chapitre */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 16
                }}>
                  <div style={{
                    width: 36,
                    height: 36,
                    background: '#3b82f6',
                    color: 'white',
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                    fontWeight: 700
                  }}>
                    {index + 1}
                  </div>
                  <div style={{
                    fontSize: 13,
                    color: '#6b7280'
                  }}>
                    {question.chapterTitle} · {question.exerciseTitle}
                  </div>
                </div>

                {/* RENDU SELON TYPE */}
                {/* Flashcard */}
                {block.type === 'flashcard' && (
                  <div>
                    <div style={{
                      padding: 20,
                      background: '#f9fafb',
                      borderRadius: 8,
                      marginBottom: 12,
                      fontSize: 16,
                      color: '#374151'
                    }}>
                      <strong>Q:</strong> {block.question}
                    </div>
                    <div style={{
                      padding: 20,
                      background: '#eff6ff',
                      borderRadius: 8,
                      marginBottom: 16,
                      fontSize: 16,
                      color: '#1f2937'
                    }}>
                      <strong>R:</strong> {block.answer}
                    </div>
                    <div style={{
                      textAlign: 'center',
                      fontSize: 14,
                      color: '#6b7280',
                      marginBottom: 12
                    }}>
                      Avez-vous retenu cette information ?
                    </div>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                      <button
                        onClick={() => !submitted && handleAnswerChange(question.id, 'yes')}
                        disabled={submitted}
                        style={{
                          padding: '10px 24px',
                          background: answers[question.id] === 'yes' ? '#d1fae5' : 'white',
                          border: '2px solid',
                          borderColor: answers[question.id] === 'yes' ? '#10b981' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          color: answers[question.id] === 'yes' ? '#047857' : '#6b7280'
                        }}
                      >
                        ✓ Oui
                      </button>
                      <button
                        onClick={() => !submitted && handleAnswerChange(question.id, 'no')}
                        disabled={submitted}
                        style={{
                          padding: '10px 24px',
                          background: answers[question.id] === 'no' ? '#fee2e2' : 'white',
                          border: '2px solid',
                          borderColor: answers[question.id] === 'no' ? '#ef4444' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          color: answers[question.id] === 'no' ? '#dc2626' : '#6b7280'
                        }}
                      >
                        ✗ Non
                      </button>
                    </div>
                  </div>
                )}

                {/* Vrai/Faux */}
                {block.type === 'true_false' && (
                  <div>
                    <div style={{ fontSize: 16, color: '#374151', marginBottom: 16 }}>
                      {block.question}
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button
                        onClick={() => !submitted && handleAnswerChange(question.id, true)}
                        disabled={submitted}
                        style={{
                          flex: 1,
                          padding: '12px',
                          background: answers[question.id] === true ? '#d1fae5' : 'white',
                          border: '2px solid',
                          borderColor: answers[question.id] === true ? '#10b981' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          color: answers[question.id] === true ? '#047857' : '#6b7280'
                        }}
                      >
                        ✓ Vrai
                      </button>
                      <button
                        onClick={() => !submitted && handleAnswerChange(question.id, false)}
                        disabled={submitted}
                        style={{
                          flex: 1,
                          padding: '12px',
                          background: answers[question.id] === false ? '#fee2e2' : 'white',
                          border: '2px solid',
                          borderColor: answers[question.id] === false ? '#ef4444' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontWeight: 600,
                          color: answers[question.id] === false ? '#dc2626' : '#6b7280'
                        }}
                      >
                        ✗ Faux
                      </button>
                    </div>
                  </div>
                )}

                {/* QCM */}
                {block.type === 'qcm' && (
                  <div>
                    <div style={{ fontSize: 16, color: '#374151', marginBottom: 16 }}>
                      {block.question}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {(block.options || []).map((option, optIndex) => (
                        <button
                          key={optIndex}
                          onClick={() => !submitted && handleAnswerChange(question.id, optIndex)}
                          disabled={submitted}
                          style={{
                            padding: '12px 20px',
                            background: answers[question.id] === optIndex ? '#eff6ff' : 'white',
                            border: '2px solid',
                            borderColor: answers[question.id] === optIndex ? '#3b82f6' : '#e5e7eb',
                            borderRadius: 8,
                            cursor: submitted ? 'not-allowed' : 'pointer',
                            fontWeight: 500,
                            color: answers[question.id] === optIndex ? '#1e40af' : '#374151',
                            textAlign: 'left'
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* QCM Sélectif */}
                {block.type === 'qcm_selectif' && (
                  <div>
                    <div style={{ fontSize: 16, color: '#374151', marginBottom: 12 }}>
                      {block.question}
                    </div>
                    <div style={{ fontSize: 13, color: '#d97706', marginBottom: 16 }}>
                      ⚠️ Plusieurs réponses possibles
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {(block.options || []).map((option, optIndex) => {
                        const current = answers[question.id] || [];
                        const isSelected = Array.isArray(current) && current.includes(optIndex);

                        return (
                          <button
                            key={optIndex}
                            onClick={() => {
                              if (submitted) return;
                              const curr = Array.isArray(answers[question.id]) ? [...answers[question.id]] : [];
                              if (curr.includes(optIndex)) {
                                handleAnswerChange(question.id, curr.filter(i => i !== optIndex));
                              } else {
                                handleAnswerChange(question.id, [...curr, optIndex]);
                              }
                            }}
                            disabled={submitted}
                            style={{
                              padding: '12px 20px',
                              background: isSelected ? '#eff6ff' : 'white',
                              border: '2px solid',
                              borderColor: isSelected ? '#3b82f6' : '#e5e7eb',
                              borderRadius: 8,
                              cursor: submitted ? 'not-allowed' : 'pointer',
                              fontWeight: 500,
                              color: isSelected ? '#1e40af' : '#374151',
                              textAlign: 'left',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12
                            }}
                          >
                            <div style={{
                              width: 20,
                              height: 20,
                              border: '2px solid',
                              borderColor: isSelected ? '#3b82f6' : '#d1d5db',
                              borderRadius: 4,
                              background: isSelected ? '#3b82f6' : 'white',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontSize: 12
                            }}>
                              {isSelected && '✓'}
                            </div>
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bouton Soumettre */}
      {!submitted && allQuestions.length > 0 && (
        <button
          onClick={handleSubmit}
          style={{
            width: '100%',
            padding: '20px',
            background: '#3b82f6',
            border: 'none',
            borderRadius: 12,
            cursor: 'pointer',
            fontSize: 20,
            fontWeight: 700,
            color: 'white',
            marginTop: 40,
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#2563eb'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#3b82f6'}
        >
          📝 Soumettre l'évaluation
        </button>
      )}

      {/* Bouton Retour */}
      {submitted && (
        <button
          onClick={() => navigate(-1)}
          style={{
            width: '100%',
            padding: '16px',
            background: 'white',
            border: '2px solid #3b82f6',
            borderRadius: 12,
            cursor: 'pointer',
            fontSize: 18,
            fontWeight: 600,
            color: '#3b82f6',
            marginTop: 24
          }}
        >
          ← Retour au programme
        </button>
      )}
    </div>
  );
}
