import { AlertTriangle, Clock, Activity, Heart } from 'lucide-react';

const PRIORITY_STYLES = {
  Critical: {
    border: '#ef4444',
    bg: '#fef2f2',
    badge: '#ef4444'
  },
  High: {
    border: '#f97316',
    bg: '#fff7ed',
    badge: '#f97316'
  },
  Medium: {
    border: '#eab308',
    bg: '#fefce8',
    badge: '#eab308'
  },
  Low: {
    border: '#3b82f6',
    bg: '#eff6ff',
    badge: '#3b82f6'
  },
  Stable: {
    border: '#10b981',
    bg: '#ecfdf5',
    badge: '#10b981'
  }
};


function PatientCard({ patient, onStartTreatment }) {
    const styles = PRIORITY_STYLES[patient.priority] || PRIORITY_STYLES.Stable; 
  const arrivalTime = new Date(patient.createdAt).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  const arrivalDate = new Date(patient.createdAt).toLocaleDateString('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric'
});


  return (
    <div
      style={{
    border: `2px solid ${styles.border}`,
    backgroundColor: styles.bg,
    borderRadius: '1rem',
    padding: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem'
  }}
    >
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <AlertTriangle color={styles.border} />
          <div>
            <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>
              {patient.name}
            </div>
            <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
              Age: {patient.age}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              backgroundColor: styles.badge,
              color: 'white',
              padding: '0.25rem 0.6rem',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: '700'
            }}
          >
            {patient.priority.toUpperCase()}
          </div>
          <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
          </div>
        </div>
      </div>

      {/* TIME INFO */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Clock size={16} />
            <strong>Wait:</strong>{' '}
            {patient.priority === 'Critical'
                ? 'IMMEDIATE'
                : `${patient.waitTime ?? 0} min`}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Activity size={16} />
          <strong>Arrived:</strong> {arrivalDate}, {arrivalTime}
        </div>
      </div>

      {/* SYMPTOMS */}
      <div>
        <strong>Symptoms:</strong>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
          {patient.symptoms.map((symptom, i) => (
            <span
              key={i}
              style={{
                backgroundColor: '#fee2e2',
                padding: '0.25rem 0.6rem',
                borderRadius: '999px',
                fontSize: '0.75rem'
              }}
            >
              {symptom}
            </span>
          ))}
        </div>
      </div>

      {/* VITALS */}
<div
  style={{
    backgroundColor: '#f1f5f9',
    padding: '0.5rem',
    borderRadius: '0.5rem',
    fontSize: '0.85rem'
  }}
>
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
    <Heart size={16} />
    <strong>Vitals</strong>
  </div>

  {patient.vitals ? (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
      {patient.vitals.temperature && (
        <div>Temp: {patient.vitals.temperature} °F</div>
      )}
      {patient.vitals.bloodPressure && (
        <div>BP: {patient.vitals.bloodPressure}</div>
      )}
      {patient.vitals.heartRate && (
        <div>HR: {patient.vitals.heartRate} bpm</div>
      )}
      {patient.vitals.o2Saturation && (
        <div>O₂: {patient.vitals.o2Saturation} %</div>
      )}
    </div>
  ) : (
    <div>No vitals recorded</div>
  )}
</div>


      {/* ACTION */}
      <button
        onClick={() => onStartTreatment(patient)}
        style={{
          marginTop: '0.5rem',
          backgroundColor: '#3b82f6',
          color: 'white',
          border: 'none',
          borderRadius: '0.6rem',
          padding: '0.75rem',
          fontWeight: '700',
          cursor: 'pointer'
        }}
      >
        Start Treatment
      </button>
    </div>
  );
}

export default PatientCard;
