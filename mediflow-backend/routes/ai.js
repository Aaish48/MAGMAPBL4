// Add this new file: routes/ai.js

const express = require('express');
const router = express.Router();

// AI-powered priority calculation endpoint
router.post('/calculate-priority', async (req, res) => {
  try {
    const { symptoms, vitals, additionalDetails, age } = req.body;
    
    // Advanced scoring system with weighted factors
    let score = 0;
    let factors = [];
    
    let alerts = [];
let forcedPriority = null;

// HARD LIFE-THREATENING OVERRIDES
const o2 = vitals?.o2Saturation ? parseInt(vitals.o2Saturation) : null;
const hr = vitals?.heartRate ? parseInt(vitals.heartRate) : null;
const temp = vitals?.temperature ? parseFloat(vitals.temperature) : null;

if (
  symptoms?.includes('Cardiac arrest') ||
  symptoms?.includes('Loss of consciousness') ||
  additionalDetails?.toLowerCase().includes('unconscious')
) {
  forcedPriority = 'Critical';
  alerts.push('Immediate life-threatening condition detected');
}
    // 1. Symptom Analysis with severity weights
    const symptomWeights = {
      // Critical symptoms (10 points)
      'Chest pain': 10,
      'Difficulty breathing': 10,
      'Severe bleeding': 10,
      'Loss of consciousness': 10,
      'Stroke symptoms': 10,
      'Severe head injury': 10,
      'Cardiac arrest': 10,
      
      // High severity (7-9 points)
      'High fever': 7,
      'Broken bone': 7,
      'Severe burns': 8,
      'Seizure': 9,
      'Uncontrolled bleeding': 9,
      
      // Medium severity (4-6 points)
      'Abdominal pain': 5,
      'Vomiting': 4,
      'Dehydration': 5,
      'Deep wound': 6,
      'Severe allergic reaction': 8,
      
      // Low severity (2-3 points)
      'Cough': 2,
      'Headache': 2,
      'Sore throat': 2,
      'Dizziness': 4,
      'Nausea': 3,
      'Fever': 3,
      
      // Stable (1 point)
      'Minor ache': 1,
      'Common cold': 1,
      'Minor cut': 1,
      'Bruise': 1
    };
    
    // Calculate symptom score
    (symptoms || []).forEach(symptom => {
      const weight = symptomWeights[symptom] || 3; // Default weight for custom symptoms
      score += weight;
      factors.push(`${symptom}: +${weight} points`);
    });
    // SYMPTOM DOMINANCE FLAGS
    const hasCriticalSymptom = (symptoms || []).some(
    s => symptomWeights[s] >= 10
    );

const hasHighSymptom = (symptoms || []).some(
  s => symptomWeights[s] >= 7
);

    
// 2. Vital Signs Analysis
// Only run scoring if no forced critical condition
if (vitals && !forcedPriority) {

  // Oxygen Saturation
  if (o2 !== null) {
    if (o2 < 85) {
      score += 10;
      factors.push(`O2 < 85%: +10 points (CRITICAL)`);
    } else if (o2 < 90) {
      score += 7;
      factors.push(`O2 < 90%: +7 points`);
    } else if (o2 < 95) {
      score += 3;
      factors.push(`O2 < 95%: +3 points`);
    }
  }
}


// Age-based risk adjustment (score boost, not forced priority)
if (age) {
  const patientAge = parseInt(age);

  if (patientAge < 5) {
    score += 4;
    alerts.push('High-risk pediatric patient (<5 yrs)');
  } else if (patientAge < 12) {
    score += 2;
    alerts.push('Pediatric patient (<12 yrs)');
  } else if (patientAge > 75) {
    score += 3;
    alerts.push('High-risk elderly patient (>75 yrs)');
  }
}


    // 3. Natural Language Processing of Additional Details
    const lowerDetails = (additionalDetails || '').toLowerCase();
if (lowerDetails.length > 0) {

      
      // Emergency keywords
      const emergencyKeywords = {
        'severe': 3,
        'intense': 3,
        'unbearable': 4,
        'sudden': 3,
        'acute': 3,
        'emergency': 5,
        'critical': 5,
        'rapid': 2,
        'worsening': 3,
        'spreading': 2,
        'cannot breathe': 8,
        'chest tightness': 5,
        'crushing': 5,
        'radiating': 4,
        'unconscious': 10,
        'unresponsive': 10,
        'dizzy': 2,
        'weak': 2,
        'collapsed': 8
      };
            // Symptom combination intelligence
      const symptomSet = new Set(symptoms || []);

      if (symptomSet.has('Chest pain') && symptomSet.has('Difficulty breathing')) {
        score += 6;
        alerts.push('Possible acute cardiac event');
      }

      if (symptomSet.has('High fever') && additionalDetails?.toLowerCase().includes('confused')) {
        score += 6;
        alerts.push('Possible CNS infection');
      }

      if (symptomSet.has('Vomiting') && symptomSet.has('Abdominal pain')) {
        score += 4;
        alerts.push('Possible abdominal emergency');
      }

      
      Object.entries(emergencyKeywords).forEach(([keyword, points]) => {
        if (lowerDetails.includes(keyword)) {
          score += points;
          factors.push(`Keyword "${keyword}": +${points} points`);
        }
      });
      
      // Duration analysis
      if (lowerDetails.includes('sudden') || lowerDetails.includes('minutes ago')) {
        score += 3;
        factors.push(`Sudden onset: +3 points`);
      }
      
      // Pain scale analysis
      const painMatch = lowerDetails.match(/pain (\d+)\/10|(\d+)\/10 pain/i);
      if (painMatch) {
        const painLevel = parseInt(painMatch[1] || painMatch[2]);
        if (painLevel >= 8) {
          score += 5;
          factors.push(`Severe pain (${painLevel}/10): +5 points`);
        } else if (painLevel >= 6) {
          score += 3;
          factors.push(`Moderate pain (${painLevel}/10): +3 points`);
        }
      }
    }
    
    // 4. Multiple symptom multiplier (comorbidity factor)
    if ((symptoms || []).length >= 4) {
      const bonus = Math.min((symptoms||[]).length - 3, 5);
      score += bonus;
      factors.push(`Multiple symptoms (${(symptoms||[]).length}): +${bonus} points`);
    }
    
    // 5. Determine priority based on total score
    let priority;
    let reasoning;
    
    // FINAL PRIORITY DECISION (CLINICAL ORDER)

// 1️⃣ Absolute life-threatening override
if (forcedPriority) {
  priority = forcedPriority;
  reasoning = 'Critical red-flag condition detected';
}

// 2️⃣ Symptom dominance override
else if (hasCriticalSymptom && score >= 10) {
  priority = 'Critical';
  reasoning = 'Critical symptoms with high risk score';
}

else if (hasHighSymptom && score >= 7) {
  priority = 'High';
  reasoning = 'High-severity symptoms present';
}

// 3️⃣ Score-based fallback
else if (score >= 15) {
  priority = 'Critical';
  reasoning = 'High aggregated risk score';
}
else if (score >= 10) {
  priority = 'High';
  reasoning = 'Elevated risk score';
}
else if (score >= 6) {
  priority = 'Medium';
  reasoning = 'Moderate risk score';
}
else if (score >= 3) {
  priority = 'Low';
  reasoning = 'Low risk score';
}
else {
  priority = 'Stable';
  reasoning = 'Stable condition';
}

    
    // Return detailed analysis
    res.json({
  priority,
  triageLevelColor: getTriageColor(priority),
  score,
  reasoning,
  factors,
  alerts,
  clinicalAdvice: getClinicalAdvice(priority),
  confidence: calculateConfidence(symptoms, vitals, additionalDetails),
  recommendedWaitTime: getRecommendedWaitTime(priority),
  aiEngine: 'MediFlow Hybrid Triage v2.0',
  timestamp: new Date().toISOString()
});

    
  } catch (error) {
    console.error('AI Priority Calculation Error:', error);
    res.status(500).json({ error: 'Failed to calculate priority' });
  }
});

// Calculate confidence level based on data completeness
function calculateConfidence(symptoms, vitals, additionalDetails) {
  let confidence = 0;
  
  // Symptom data
  if (symptoms && symptoms.length > 0) confidence += 40;
  if (symptoms && symptoms.length >= 2) confidence += 10;
  
  // Vital signs data
  const vitalCount = vitals ? Object.values(vitals).filter(v => v && v !== '').length : 0;
  confidence += vitalCount * 10;
  
  // Additional details
  if (additionalDetails && additionalDetails.length > 20) confidence += 10;
  if (additionalDetails && additionalDetails.length > 50) confidence += 10;
  
  return Math.min(confidence, 100);
}

// Get recommended wait time based on priority
function getRecommendedWaitTime(priority) {
  const waitTimes = {
    'Critical': { max: 0, target: 0 },
    'High': { max: 15, target: 5 },
    'Medium': { max: 30, target: 15 },
    'Low': { max: 60, target: 30 },
    'Stable': { max: 120, target: 60 }
  };
  return waitTimes[priority];
}
function getTriageColor(priority) {
  return {
    Critical: 'RED',
    High: 'ORANGE',
    Medium: 'YELLOW',
    Low: 'GREEN',
    Stable: 'BLUE'
  }[priority];
}

function getClinicalAdvice(priority) {
  return {
    Critical: 'Immediate emergency intervention required',
    High: 'Urgent doctor evaluation recommended',
    Medium: 'Medical review advised',
    Low: 'Can safely wait with monitoring',
    Stable: 'Outpatient or home care appropriate'
  }[priority];
}


// Health check for AI service
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'MediFlow AI Priority Engine',
    version: '1.0.0',
    uptime: process.uptime()
  });
});

module.exports = router;