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
    let total = blocks.length;

    blocks.forEach((block, index) => {
      const userAnswer = answers[`block_${index}`];
      
      // Flashcard (auto-évaluation)
      if (block.type === 'flashcard') {
        if (userAnswer === 'yes') correct++;
      }
      
      // Vrai/Faux
      else if (block.type === 'true_false') {
        const correctAnswer = block.content?.correct ?? block.correct;
        if (userAnswer === correctAnswer) correct++;
      }
      
      // QCM simple
      else if (block.type === 'qcm') {
        const correctIndex = block.content?.correctIndex ?? block.correctIndex;
        if (userAnswer === correctIndex) correct++;
      }
      
      // QCM Sélectif (choix multiples)
      else if (block.type === 'qcm_selective') {
        const correctAnswers = block.correctAnswers || block.content?.correctAnswers || [];
        const userAnswers = Array.isArray(userAnswer) ? userAnswer : [];
        
        // Vérifier si les réponses correspondent exactement
        const isCorrect = 
          correctAnswers.length === userAnswers.length &&
          correctAnswers.every(ans => userAnswers.includes(ans));
        
        if (isCorrect) correct++;
      }
      
      // Réorganiser
      else if (block.type === 'reorder') {
        const items = block.items || block.content?.items || [];
        let allCorrect = true;
        
        items.forEach((item, itemIndex) => {
          const userOrder = answers[`${index}_item_${itemIndex}`];
          const correctOrder = block.correctOrder?.[itemIndex] || block.content?.correctOrder?.[itemIndex] || itemIndex + 1;
          if (userOrder !== correctOrder) allCorrect = false;
        });
        
        if (allCorrect) correct++;
      }
      
      // Glisser-Déposer
      else if (block.type === 'drag_drop') {
        const items = block.items || block.content?.items || [];
        let allCorrect = true;
        
        items.forEach((item, itemIndex) => {
          const userZone = answers[`${index}_item_${itemIndex}`];
          const correctZone = (block.correctAssociations?.[itemIndex] || block.content?.correctAssociations?.[itemIndex])?.toString() || '';
          if (userZone !== correctZone) allCorrect = false;
        });
        
        if (allCorrect) correct++;
      }
      
      // Paires
      else if (block.type === 'match_pairs') {
        const leftItems = block.leftItems || block.content?.leftItems || [];
        let allCorrect = true;
        
        leftItems.forEach((item, leftIndex) => {
          const userPair = answers[`${index}_pair_${leftIndex}`];
          const correctPair = (block.correctPairs?.[leftIndex] || block.content?.correctPairs?.[leftIndex])?.toString() || '';
          if (userPair !== correctPair) allCorrect = false;
        });
        
        if (allCorrect) correct++;
      }
    });

    return Math.round((correct / total) * 100);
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
              
              {/* TYPE 1 : FLASHCARD */}
              {block.type === 'flashcard' && (
                <div>
                  {/* Question (recto) */}
                  <div style={{
                    padding: 20,
                    background: '#f9fafb',
                    border: '2px solid #e5e7eb',
                    borderRadius: 8,
                    marginBottom: 16
                  }}>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#6b7280',
                      marginBottom: 8
                    }}>
                      Question (recto de la carte)
                    </div>
                    <div style={{ fontSize: 16, color: '#374151' }}>
                      {block.question || block.content?.question || ''}
                    </div>
                  </div>

                  {/* Réponse (verso) */}
                  <div style={{
                    padding: 20,
                    background: '#eff6ff',
                    border: '2px solid #3b82f6',
                    borderRadius: 8,
                    marginBottom: 16
                  }}>
                    <div style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#1e40af',
                      marginBottom: 8
                    }}>
                      Réponse (verso de la carte)
                    </div>
                    <div style={{ fontSize: 16, color: '#1f2937' }}>
                      {block.answer || block.content?.answer || ''}
                    </div>
                  </div>

                  {/* Indice (optionnel) */}
                  {(block.hint || block.content?.hint) && (
                    <div style={{
                      padding: 16,
                      background: '#fef3c7',
                      border: '2px solid #fbbf24',
                      borderRadius: 8,
                      marginBottom: 16
                    }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#d97706', marginBottom: 8 }}>
                        💡 Indice
                      </div>
                      <div style={{ fontSize: 15, color: '#92400e' }}>
                        {block.hint || block.content?.hint}
                      </div>
                    </div>
                  )}

                  {/* Auto-évaluation */}
                  <div style={{
                    padding: 16,
                    background: '#f9fafb',
                    border: '2px solid #e5e7eb',
                    borderRadius: 8,
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 12 }}>
                      Avez-vous retenu cette information ?
                    </div>
                    <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                      <button
                        onClick={() => !submitted && handleAnswerChange(index, 'yes')}
                        disabled={submitted}
                        style={{
                          padding: '8px 20px',
                          background: answers[`block_${index}`] === 'yes' ? '#d1fae5' : 'white',
                          border: '2px solid',
                          borderColor: answers[`block_${index}`] === 'yes' ? '#10b981' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                          color: answers[`block_${index}`] === 'yes' ? '#047857' : '#6b7280'
                        }}
                      >
                        ✓ Oui
                      </button>
                      <button
                        onClick={() => !submitted && handleAnswerChange(index, 'no')}
                        disabled={submitted}
                        style={{
                          padding: '8px 20px',
                          background: answers[`block_${index}`] === 'no' ? '#fee2e2' : 'white',
                          border: '2px solid',
                          borderColor: answers[`block_${index}`] === 'no' ? '#ef4444' : '#e5e7eb',
                          borderRadius: 8,
                          cursor: submitted ? 'not-allowed' : 'pointer',
                          fontSize: 14,
                          fontWeight: 600,
                          color: answers[`block_${index}`] === 'no' ? '#dc2626' : '#6b7280'
                        }}
                      >
                        ✗ Non
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TYPE 2 : VRAI/FAUX */}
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

              {/* TYPE 3 : QCM */}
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

              {/* TYPE 4 : QCM SÉLECTIF (choix multiples) */}
              {block.type === 'qcm_selective' && (
                <div>
                  <div style={{ fontSize: 16, color: '#374151', marginBottom: 16, lineHeight: 1.6 }}>
                    {block.question || block.content?.question}
                  </div>
                  <div style={{ fontSize: 14, color: '#d97706', marginBottom: 12, fontWeight: 600 }}>
                    ⚠️ Plusieurs réponses possibles
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(block.options || block.content?.options || []).map((option, optIndex) => {
                      const currentAnswers = answers[`block_${index}`] || [];
                      const isSelected = Array.isArray(currentAnswers) && currentAnswers.includes(optIndex);

                      return (
                        <button
                          key={optIndex}
                          onClick={() => {
                            if (submitted) return;
                            const current = Array.isArray(answers[`block_${index}`]) ? [...answers[`block_${index}`]] : [];
                            if (current.includes(optIndex)) {
                              handleAnswerChange(index, current.filter(i => i !== optIndex));
                            } else {
                              handleAnswerChange(index, [...current, optIndex]);
                            }
                          }}
                          disabled={submitted}
                          style={{
                            padding: '14px 20px',
                            background: isSelected ? '#eff6ff' : 'white',
                            border: '2px solid',
                            borderColor: isSelected ? '#3b82f6' : '#e5e7eb',
                            borderRadius: 8,
                            cursor: submitted ? 'not-allowed' : 'pointer',
                            fontSize: 15,
                            fontWeight: 500,
                            color: isSelected ? '#1e40af' : '#374151',
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            transition: 'all 0.2s'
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
                            fontSize: 12,
                            flexShrink: 0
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

              {/* TYPE 5 : RÉORGANISER (ordre) */}
              {block.type === 'reorder' && (
                <div>
                  <div style={{ fontSize: 16, color: '#374151', marginBottom: 16, lineHeight: 1.6 }}>
                    {block.instruction || block.content?.instruction || 'Remettez les éléments dans le bon ordre'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {(block.items || block.content?.items || []).map((item, itemIndex) => (
                      <div
                        key={itemIndex}
                        style={{
                          padding: '12px 16px',
                          background: '#f9fafb',
                          border: '2px solid #e5e7eb',
                          borderRadius: 8,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12
                        }}
                      >
                        <input
                          type="number"
                          min="1"
                          max={block.items?.length || block.content?.items?.length || 10}
                          value={answers[`block_${index}_item_${itemIndex}`] || ''}
                          onChange={(e) => !submitted && handleAnswerChange(`${index}_item_${itemIndex}`, parseInt(e.target.value) || '')}
                          disabled={submitted}
                          placeholder="#"
                          style={{
                            width: 50,
                            padding: '8px 12px',
                            border: '2px solid #e5e7eb',
                            borderRadius: 6,
                            fontSize: 16,
                            textAlign: 'center',
                            flexShrink: 0
                          }}
                        />
                        <div style={{ flex: 1, fontSize: 15, color: '#374151' }}>
                          {item}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TYPE 6 : GLISSER-DÉPOSER (association zones) */}
              {block.type === 'drag_drop' && (
                <div>
                  <div style={{ fontSize: 16, color: '#374151', marginBottom: 16, lineHeight: 1.6 }}>
                    {block.instruction || block.content?.instruction || 'Associez les éléments aux bonnes zones'}
                  </div>
                  
                  {/* Zones de dépôt */}
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280', marginBottom: 12 }}>
                      Zones de dépôt :
                    </div>
                    {(block.zones || block.content?.zones || []).map((zone, zoneIndex) => (
                      <div
                        key={zoneIndex}
                        style={{
                          padding: 16,
                          background: '#eff6ff',
                          border: '2px solid #3b82f6',
                          borderRadius: 8,
                          marginBottom: 8
                        }}
                      >
                        <div style={{ fontSize: 15, fontWeight: 600, color: '#1e40af' }}>
                          {zone.name || zone || `Zone ${zoneIndex + 1}`}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Éléments à associer */}
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#6b7280', marginBottom: 12 }}>
                    Éléments à placer :
                  </div>
                  {(block.items || block.content?.items || []).map((item, itemIndex) => (
                    <div
                      key={itemIndex}
                      style={{
                        padding: '12px 16px',
                        background: '#f9fafb',
                        border: '2px solid #e5e7eb',
                        borderRadius: 8,
                        marginBottom: 8,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12
                      }}
                    >
                      <div style={{ flex: 1, fontSize: 15, color: '#374151' }}>
                        {item.text || item}
                      </div>
                      <select
                        value={answers[`block_${index}_item_${itemIndex}`] || ''}
                        onChange={(e) => !submitted && handleAnswerChange(`${index}_item_${itemIndex}`, e.target.value)}
                        disabled={submitted}
                        style={{
                          padding: '8px 12px',
                          border: '2px solid #e5e7eb',
                          borderRadius: 6,
                          fontSize: 14,
                          minWidth: 150
                        }}
                      >
                        <option value="">Choisir une zone...</option>
                        {(block.zones || block.content?.zones || []).map((zone, zoneIndex) => (
                          <option key={zoneIndex} value={zoneIndex}>
                            {zone.name || zone || `Zone ${zoneIndex + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {/* TYPE 7 : PAIRES (relier) */}
              {block.type === 'match_pairs' && (
                <div>
                  <div style={{ fontSize: 16, color: '#374151', marginBottom: 16, lineHeight: 1.6 }}>
                    {block.instruction || block.content?.instruction || 'Reliez les paires correspondantes'}
                  </div>

                  {/* Liste gauche (fixe) */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(block.leftItems || block.content?.leftItems || []).map((leftItem, leftIndex) => (
                      <div
                        key={leftIndex}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12
                        }}
                      >
                        {/* Élément gauche */}
                        <div style={{
                          flex: 1,
                          padding: '12px 16px',
                          background: '#eff6ff',
                          border: '2px solid #3b82f6',
                          borderRadius: 8,
                          fontSize: 15,
                          color: '#1e40af',
                          fontWeight: 500
                        }}>
                          {leftItem}
                        </div>

                        {/* Sélecteur */}
                        <div style={{ fontSize: 20, color: '#9ca3af', flexShrink: 0 }}>↔</div>

                        {/* Élément droit (sélection) */}
                        <select
                          value={answers[`block_${index}_pair_${leftIndex}`] || ''}
                          onChange={(e) => !submitted && handleAnswerChange(`${index}_pair_${leftIndex}`, e.target.value)}
                          disabled={submitted}
                          style={{
                            flex: 1,
                            padding: '12px 16px',
                            background: 'white',
                            border: '2px solid #e5e7eb',
                            borderRadius: 8,
                            fontSize: 15,
                            color: '#374151'
                          }}
                        >
                          <option value="">Choisir...</option>
                          {(block.rightItems || block.content?.rightItems || []).map((rightItem, rightIndex) => (
                            <option key={rightIndex} value={rightIndex}>
                              {rightItem}
                            </option>
                          ))}
                        </select>
                      </div>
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
