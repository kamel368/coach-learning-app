import React from 'react';

/**
 * Composant cercle de progression animé
 * @param {number} progress - Pourcentage de progression (0-100)
 * @param {number} size - Taille du cercle en pixels
 * @param {number} strokeWidth - Épaisseur du trait
 * @param {boolean} showPercentage - Afficher le pourcentage au centre (si en cours)
 * @param {boolean} showCheckmark - Afficher ✓ quand terminé
 * @param {number} number - Numéro à afficher (ex: numéro de chapitre)
 */
const ProgressCircle = ({ 
  progress = 0, 
  size = 64, 
  strokeWidth = 4,
  showPercentage = false,
  showCheckmark = true,
  number = null
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress / 100);
  
  // Couleur en fonction de la progression
  const getColor = () => {
    if (progress === 100) return '#10b981'; // Vert
    if (progress > 0) return '#3b82f6';     // Bleu
    return '#d1d5db';                        // Gris
  };
  
  // Contenu à afficher au centre
  const getContent = () => {
    if (progress === 100 && showCheckmark) return '✓';
    if (showPercentage && progress > 0 && progress < 100) return `${Math.round(progress)}%`;
    if (number !== null) return number;
    return '○';
  };
  
  const getFontSize = () => {
    if (progress === 100) return size * 0.4;
    if (showPercentage && progress > 0 && progress < 100) return size * 0.25;
    return size * 0.3;
  };
  
  return (
    <div style={{ 
      position: 'relative', 
      width: size, 
      height: size, 
      flexShrink: 0 
    }}>
      {/* SVG pour le cercle de progression */}
      <svg 
        width={size} 
        height={size} 
        style={{ transform: 'rotate(-90deg)' }}
      >
        {/* Cercle de fond gris */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />
        {/* Cercle de progression coloré */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ 
            transition: 'stroke-dashoffset 0.6s ease, stroke 0.3s ease' 
          }}
        />
      </svg>
      
      {/* Contenu au centre du cercle */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: getFontSize(),
        fontWeight: 700,
        color: getColor()
      }}>
        {getContent()}
      </div>
    </div>
  );
};

export default ProgressCircle;
