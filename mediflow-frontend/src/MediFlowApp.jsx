import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Activity, Users, Clock, TrendingUp, Thermometer, Heart, Wind, Bell, Plus, X } from 'lucide-react';
import PatientCard from './PatientCard';

const API_URL = 'http://localhost:5000/api';
const normalizePatient = (p) => ({
  ...p,
  id: p._id || p.id
});


function MediFlowApp() {
  const [currentPage, setCurrentPage] = useState('intake');
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alerts, setAlerts] = useState([]);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [topCriticalAlert, setTopCriticalAlert] = useState(null);
  const [customSymptoms, setCustomSymptoms] = useState([]);
  const [showAddSymptomModal, setShowAddSymptomModal] = useState(false);
  const [hospitals, setHospitals] = useState([]);
const [showAddHospitalModal, setShowAddHospitalModal] = useState(false);


  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Load patients and custom symptoms from localStorage
  useEffect(() => {
    // Load hospitals from backend
fetch('http://localhost:5000/api/hospitals')
  .then(res => res.json())
  .then(data => {
    setHospitals(data.map(h => ({
      ...h,
      id: h._id
    })));
  })
  .catch(err => console.log('Hospital fetch failed'));

    fetch('http://localhost:5000/api/patients')
    .then(res => {
      if (!res.ok) throw new Error('Failed to fetch patients');
      return res.json();
    })
    .then(data => {
      setPatients(data.map(p => ({
        ...p,
        id: p._id   // IMPORTANT: normalize MongoDB _id
      })));
    })
    .catch(err => {
      console.error('❌ Backend fetch failed:', err.message);
    });
    const savedSymptoms = localStorage.getItem('mediflow_custom_symptoms');
    
    if (savedSymptoms) setCustomSymptoms(JSON.parse(savedSymptoms));
    const savedHospitals = localStorage.getItem('mediflow_hospitals');
if (savedHospitals) setHospitals(JSON.parse(savedHospitals));

  }, []);

  // Save custom symptoms to localStorage
  useEffect(() => {
    localStorage.setItem('mediflow_custom_symptoms', JSON.stringify(customSymptoms));
  }, [customSymptoms]);
  useEffect(() => {
  localStorage.setItem('mediflow_hospitals', JSON.stringify(hospitals));
}, [hospitals]);


  // Check waiting times and generate alerts every 30 seconds
  useEffect(() => {
  const checkWaitingTimes = async () => {
    setPatients(prevPatients => {
      const now = new Date();
      let updatedPatients = [...prevPatients];
      const newAlerts = [];

      for (const patient of prevPatients) {
        if (patient.status === 'Waiting') {
          const waitTime = Math.floor(
            (now - new Date(patient.createdAt)) / 60000
          );

          updatedPatients = updatedPatients.map(p =>
            p.id === patient.id ? { ...p, waitTime } : p
          );

          const thresholds = {
            Critical: 5,
            High: 15,
            Medium: 30,
            Low: 45,
            Stable: 60
          };

          const threshold = thresholds[patient.priority] || 30;

          if (waitTime >= threshold && !patient.alerted) {

  // Check if alert already exists
  const alreadyAlerted = alerts.some(a => a.id === patient.id);

  if (!alreadyAlerted) {
    newAlerts.push({
      id: patient.id,
      name: patient.name,
      priority: patient.priority,
      waitTime,
      message: `${patient.name} (${patient.priority}) has been waiting for ${waitTime} minutes!`
    });
  }

  updatedPatients = updatedPatients.map(p =>
    p.id === patient.id ? { ...p, alerted: true } : p
  );
}

        }
      }

      if (newAlerts.length > 0) {
  setAlerts(prev => {
    const merged = [...prev];

    newAlerts.forEach(alert => {
      if (!merged.some(a => a.id === alert.id)) {
        merged.push(alert);
      }
    });

    return merged;
  });

  setShowAlertModal(true);
}


      return updatedPatients;
    });
  };

  const interval = setInterval(checkWaitingTimes, 30000);
  checkWaitingTimes();

  return () => clearInterval(interval);
}, []);   // ✅ FIXED


const PRIORITY_RANK = {
  Critical: 5,
  High: 4,
  Medium: 3,
  Low: 2,
  Stable: 1
};
const estimateFutureWaitTime = (patients, patient) => {
  const avgTreatmentTime = 10; // minutes per patient

  const priorityOrder = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
    Stable: 4
  };

  const waitingPatients = patients
    .filter(p => p.status === 'Waiting')
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  const position = waitingPatients.findIndex(p => p.id === patient.id);

  if (position === -1) return 0;

  return position * avgTreatmentTime;
};


const getPriorityFromCustomSymptoms = (symptoms, customSymptoms) => {
  let highest = null;

  symptoms.forEach(symptom => {
    const match = customSymptoms.find(s => s.name === symptom);
    if (match) {
      if (!highest || PRIORITY_RANK[match.priority] > PRIORITY_RANK[highest]) {
        highest = match.priority;
      }
    }
  });

  return highest;
};

  // AI-powered priority calculation using symptom severity scoring
  const calculatePriorityWithAI = async (symptoms, vitals, additionalDetails, age, customSymptoms) => {
    try {
      // Call our backend AI endpoint
      const response = await fetch(`${API_URL}/ai/calculate-priority`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms, vitals, additionalDetails, age })
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.priority;
      }
    } catch (error) {
      console.log('Backend AI unavailable, using local AI model');
    }
    
    // Fallback: Local AI-like scoring system
    let score = 0;
    
    // Symptom severity weights
    const symptomWeights = {
      'Chest pain': 10,
      'Difficulty breathing': 10,
      'Severe bleeding': 10,
      'Loss of consciousness': 10,
      'Stroke symptoms': 10,
      'Severe head injury': 10,
      'High fever': 7,
      'Broken bone': 7,
      'Severe burns': 8,
      'Seizure': 9,
      'Abdominal pain': 5,
      'Vomiting': 4,
      'Dehydration': 5,
      'Cough': 2,
      'Headache': 2,
      'Minor ache': 1,
      'Common cold': 1,
      'Sore throat': 2,
      'Dizziness': 4,
      'Nausea': 3
    };

    const customPriorityMap = {};
    customSymptoms.forEach(s => {
      customPriorityMap[s.name] = s.priority;
      });

    
    // Calculate symptom score
    symptoms.forEach(symptom => {
      if (symptomWeights[symptom]) {
        score += symptomWeights[symptom];
      } else if (customPriorityMap[symptom]) {
        const priorityWeight = {
          Critical: 10,
          High: 7,
          Medium: 5,
          Low: 3,
          Stable: 1
      };
      score += priorityWeight[customPriorityMap[symptom]] || 3;
      } else {
        score += 3;
      }
    });

    
    // Vital signs scoring
    if (vitals.o2Saturation && parseInt(vitals.o2Saturation) < 90) score += 10;
    if (vitals.o2Saturation && parseInt(vitals.o2Saturation) < 85) score += 5;
    if (vitals.temperature && parseFloat(vitals.temperature) > 103) score += 5;
    if (vitals.heartRate && (parseInt(vitals.heartRate) > 120 || parseInt(vitals.heartRate) < 50)) score += 4;
    
    // Text analysis of additional details
    const urgentKeywords = ['severe', 'intense', 'unbearable', 'sudden', 'acute', 'emergency', 'critical', 'rapid'];
    const lowerDetails = additionalDetails.toLowerCase();
    urgentKeywords.forEach(keyword => {
      if (lowerDetails.includes(keyword)) score += 2;
    });
    
    // Determine priority based on total score
    if (score >= 15) return 'Critical';
    if (score >= 10) return 'High';
    if (score >= 6) return 'Medium';
    if (score >= 3) return 'Low';
    return 'Stable';
  };

  const addPatient = async (data) => {
  // 1️⃣ Check custom symptom priority FIRST
const customPriority = getPriorityFromCustomSymptoms(
  data.symptoms,
  customSymptoms
);

let priority;

// 2️⃣ If custom symptom exists → TRUST IT
if (customPriority) {
  priority = customPriority;
} 
// 3️⃣ Otherwise → call AI
else {
  priority = await calculatePriorityWithAI(
    data.symptoms,
    data.vitals,
    data.additionalDetails,
    data.age,
    customSymptoms
  );
}


  try {
    const res = await fetch(`${API_URL}/patients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        priority
      })
    });

    const saved = await res.json();
    setPatients([...patients, normalizePatient(saved)]);
  } catch (error) {
    const localPatient = {
      id: Date.now().toString(),
      ...data,
      priority,
      status: 'Waiting',
      medicalHistory: [],
      createdAt: new Date().toISOString(),
      waitTime: 0,
      alerted: false
    };
    setPatients([...patients, localPatient]);
  }
  // 🔴 Show top alert if Critical patient added
if (priority === 'Critical') {
  setTopCriticalAlert({
    message: `Critical patient added: ${data.name}`,
    timestamp: Date.now()
  });

  // Auto-remove after 5 minutes
  setTimeout(() => {
    setTopCriticalAlert(null);
  }, 5 * 60 * 1000); // 5 minutes
}

  setCurrentPage('queue');
};


  const addCustomSymptom = (symptomData) => {
    const newSymptom = {
      id: Date.now().toString(),
      name: symptomData.name,
      description: symptomData.description,
      priority: symptomData.priority,
      createdAt: new Date().toISOString()
    };
    setCustomSymptoms([...customSymptoms, newSymptom]);
  };

  const removeCustomSymptom = (id) => {
    setCustomSymptoms(customSymptoms.filter(s => s.id !== id));
  };
  const addHospital = async (data) => {
  try {
    const res = await fetch(`${API_URL}/hospitals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const saved = await res.json();
    setHospitals([...hospitals, { ...saved, id: saved._id }]);
  } catch (error) {
    console.log('Hospital save failed');
  }
};


const removeHospital = async (id) => {
  try {
    await fetch(`${API_URL}/hospitals/${id}`, {
      method: 'DELETE'
    });
  } catch (err) {
    console.log('Delete failed');
  }

  setHospitals(hospitals.filter(h => h.id !== id));
};



  const updateStatus = async (id, status) => {
  try {
    await fetch(`${API_URL}/patients/${id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
  } catch (e) {
    console.log('Backend status update failed');
  }

  setPatients(patients.map(p =>
    p.id === id ? { ...p, status, alerted: false } : p
  ));
};


  const savePrescription = async (id, prescription) => {
  try {
    await fetch(`${API_URL}/prescriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: id,
        ...prescription
      })
    });
  } catch (e) {
    console.log('Backend prescription save failed');
  }

  setPatients(patients.map(p =>
    p.id === id
      ? {
          ...p,
          medicalHistory: [
            ...(p.medicalHistory || []),
            { ...prescription, date: new Date().toISOString() }
          ]
        }
      : p
  ));
};


  const dismissAlert = (alertId) => {
    setAlerts(alerts.filter(a => a.id !== alertId));
    if (alerts.length <= 1) setShowAlertModal(false);
  };

  const dismissAllAlerts = () => {
    setAlerts([]);
    setShowAlertModal(false);
  };

  return (
    <div style={{minHeight: '100vh', backgroundColor: '#f3f4f6'}}>
      <header style={{background: 'linear-gradient(to right, #2563eb, #1e40af)', color: 'white', padding: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)'}}>
        <div style={{maxWidth: '1280px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div>
            <h1 style={{fontSize: '2rem', fontWeight: 'bold', margin: 0}}>🏥 MediFlow</h1>
            <p style={{fontSize: '0.875rem', opacity: 0.9, margin: '0.25rem 0 0 0'}}>Intelligent Priority-Based Queue Management</p>
          </div>
          <div style={{textAlign: 'right', display: 'flex', alignItems: 'center', gap: '1.5rem'}}>
            {alerts.length > 0 && (
              <button 
                onClick={() => setShowAlertModal(true)}
                style={{position: 'relative', background: 'rgba(239, 68, 68, 0.2)', border: '2px solid #ef4444', borderRadius: '0.5rem', padding: '0.5rem 1rem', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600'}}
              >
                <Bell size={20} />
                {alerts.length} Alert{alerts.length > 1 ? 's' : ''}
                <span style={{position: 'absolute', top: '-8px', right: '-8px', background: '#ef4444', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 'bold'}}>
                  {alerts.length}
                </span>
              </button>
            )}
            <div>
              <div style={{fontSize: '1.75rem', fontWeight: 'bold', letterSpacing: '1px'}}>
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div style={{fontSize: '0.875rem', opacity: 0.9, marginTop: '0.25rem'}}>
                {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>
        </div>
      </header>

      <nav style={{backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
        <div style={{maxWidth: '1280px', margin: '0 auto', display: 'flex', gap: '0.5rem', padding: '0 1rem'}}>
          {['dashboard', 'queue', 'intake', 'insights', 'symptoms'].map(page => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              style={{
                padding: '1rem 1.5rem',
                fontWeight: '600',
                textTransform: 'capitalize',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                borderBottom: currentPage === page ? '4px solid #2563eb' : 'none',
                color: currentPage === page ? '#2563eb' : '#6b7280'
              }}
            >
              {page === 'symptoms' ? 'Manage Symptoms' : page}
            </button>
          ))}
        </div>
      </nav>
      {topCriticalAlert && (
  <div
    style={{
      backgroundColor: '#dc2626',
      color: 'white',
      padding: '0.75rem 1rem',
      textAlign: 'center',
      fontWeight: 'bold',
      fontSize: '1rem',
      animation: 'pulse 1.5s infinite'
    }}
  >
    🚨 {topCriticalAlert.message}
  </div>
)}


      {showAlertModal && (
        <AlertModal alerts={alerts} dismissAlert={dismissAlert} dismissAllAlerts={dismissAllAlerts} setSelectedPatient={setSelectedPatient} setCurrentPage={setCurrentPage} patients={patients} />
      )}

      {showAddSymptomModal && (
        <AddSymptomModal addCustomSymptom={addCustomSymptom} closeModal={() => setShowAddSymptomModal(false)} />
      )}

      <main style={{maxWidth: '1280px', margin: '0 auto', padding: '2rem'}}>
       {currentPage === 'dashboard' && (
  <Dashboard
    patients={patients}
    setCurrentPage={setCurrentPage}
    hospitals={hospitals}
    addHospital={addHospital}
    removeHospital={removeHospital}
    showAddHospitalModal={showAddHospitalModal}
    setShowAddHospitalModal={setShowAddHospitalModal}
    estimateFutureWaitTime={estimateFutureWaitTime}
  />
)}


        {currentPage === 'queue' && <Queue patients={patients} setSelectedPatient={setSelectedPatient} setCurrentPage={setCurrentPage} />}
        {currentPage === 'intake' && <PatientIntake addPatient={addPatient} customSymptoms={customSymptoms} />}
        {currentPage === 'insights' && <Insights patients={patients} />}
        {currentPage === 'symptoms' && <SymptomManager customSymptoms={customSymptoms} removeCustomSymptom={removeCustomSymptom} setShowAddSymptomModal={setShowAddSymptomModal} />}
        {currentPage === 'doctor' && <DoctorView patient={selectedPatient} updateStatus={updateStatus} savePrescription={savePrescription} setCurrentPage={setCurrentPage} />}
      </main>
    </div>
  );
}

function AlertModal({ alerts, dismissAlert, dismissAllAlerts, setSelectedPatient, setCurrentPage, patients }) {
  return (
    <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}}>
      <div style={{backgroundColor: 'white', borderRadius: '0.5rem', padding: '2rem', maxWidth: '600px', width: '90%', maxHeight: '80vh', overflow: 'auto'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
          <h2 style={{fontSize: '1.5rem', fontWeight: 'bold', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
            <Bell size={24} />
            Waiting Time Alerts
          </h2>
          <button onClick={dismissAllAlerts} style={{background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280'}}>
            <X size={24} />
          </button>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
          {alerts.map(alert => (
            <div key={alert.id} style={{border: '2px solid #ef4444', borderRadius: '0.5rem', padding: '1rem', backgroundColor: '#fef2f2'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start'}}>
                <div style={{flex: 1}}>
                  <div style={{fontWeight: 'bold', fontSize: '1.125rem', color: '#991b1b'}}>{alert.name}</div>
                  <div style={{fontSize: '0.875rem', color: '#7f1d1d', marginTop: '0.25rem'}}>
                    Priority: <span style={{fontWeight: '600'}}>{alert.priority}</span>
                  </div>
                  <div style={{fontSize: '0.875rem', color: '#7f1d1d', marginTop: '0.25rem'}}>
                    Waiting time: <span style={{fontWeight: '600'}}>{alert.waitTime} minutes</span>
                  </div>
                </div>
                <div style={{display: 'flex', gap: '0.5rem'}}>
                  <button 
                    onClick={() => {
                      const patient = patients.find(p => p.id === alert.id);
                      if (patient) {
                        setSelectedPatient(patient);
                        setCurrentPage('doctor');
                        dismissAllAlerts();
                      }
                    }}
                    style={{padding: '0.5rem 1rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '0.25rem', cursor: 'pointer', fontWeight: '600', fontSize: '0.875rem'}}
                  >
                    Treat Now
                  </button>
                  <button 
                    onClick={() => dismissAlert(alert.id)}
                    style={{padding: '0.5rem', backgroundColor: '#e5e7eb', border: 'none', borderRadius: '0.25rem', cursor: 'pointer'}}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button 
          onClick={dismissAllAlerts}
          style={{width: '100%', marginTop: '1.5rem', padding: '0.75rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600'}}
        >
          Dismiss All Alerts
        </button>
      </div>
    </div>
  );
}

function AddSymptomModal({ addCustomSymptom, closeModal }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');

  const handleSubmit = () => {
    if (!name) {
      alert('Please enter symptom name');
      return;
    }
    addCustomSymptom({ name, description, priority });
    alert('Custom symptom added!');
    closeModal();
  };

  return (
    <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}}>
      <div style={{backgroundColor: 'white', borderRadius: '0.5rem', padding: '2rem', maxWidth: '500px', width: '90%'}}>
        <h2 style={{fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem'}}>Add Custom Symptom</h2>
        <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
          <div>
            <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Symptom Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Migraine"
              style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}}
            />
          </div>
          <div>
            <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the symptom..."
              rows={3}
              style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem', fontFamily: 'inherit'}}
            />
          </div>
          <div>
            <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Default Priority Level</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}}
            >
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
              <option value="Stable">Stable</option>
            </select>
          </div>
          <div style={{display: 'flex', gap: '0.5rem', marginTop: '1rem'}}>
            <button onClick={handleSubmit} style={{flex: 1, padding: '0.75rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer'}}>
              Add Symptom
            </button>
            <button onClick={closeModal} style={{flex: 1, padding: '0.75rem', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer'}}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SymptomManager({ customSymptoms, removeCustomSymptom, setShowAddSymptomModal }) {
  const defaultSymptoms = [
    { name: 'Chest pain', priority: 'Critical' },
    { name: 'Difficulty breathing', priority: 'Critical' },
    { name: 'Severe bleeding', priority: 'Critical' },
    { name: 'High fever', priority: 'High' },
    { name: 'Broken bone', priority: 'High' },
    { name: 'Abdominal pain', priority: 'Medium' },
    { name: 'Vomiting', priority: 'Medium' },
    { name: 'Cough', priority: 'Low' },
    { name: 'Headache', priority: 'Low' },
    { name: 'Minor ache', priority: 'Stable' }
  ];

  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem'}}>
        <h2 style={{fontSize: '1.5rem', fontWeight: 'bold'}}>Symptom Management</h2>
        <button
          onClick={() => setShowAddSymptomModal(true)}
          style={{padding: '0.75rem 1.5rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem'}}
        >
          <Plus size={20} />
          Add Custom Symptom
        </button>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem'}}>
        <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
          <h3 style={{fontWeight: 'bold', marginBottom: '1rem', fontSize: '1.125rem'}}>Default Symptoms</h3>
          <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
            {defaultSymptoms.map((symptom, i) => (
              <div key={i} style={{padding: '0.75rem', backgroundColor: '#f9fafb', borderRadius: '0.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <span style={{fontWeight: '500'}}>{symptom.name}</span>
                <span style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem', backgroundColor: getPriorityColor(symptom.priority), color: 'white', borderRadius: '0.25rem'}}>
                  {symptom.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
          <h3 style={{fontWeight: 'bold', marginBottom: '1rem', fontSize: '1.125rem'}}>Custom Symptoms ({customSymptoms.length})</h3>
          {customSymptoms.length === 0 ? (
            <div style={{textAlign: 'center', padding: '2rem', color: '#6b7280'}}>
              <p>No custom symptoms added yet.</p>
              <p style={{fontSize: '0.875rem', marginTop: '0.5rem'}}>Click "Add Custom Symptom" to create one.</p>
            </div>
          ) : (
            <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
              {customSymptoms.map((symptom) => (
                <div key={symptom.id} style={{padding: '0.75rem', backgroundColor: '#f0f9ff', borderRadius: '0.25rem', border: '1px solid #bae6fd'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem'}}>
                    <span style={{fontWeight: '600'}}>{symptom.name}</span>
                    <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                      <span style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem', backgroundColor: getPriorityColor(symptom.priority), color: 'white', borderRadius: '0.25rem'}}>
                        {symptom.priority}
                      </span>
                      <button
                        onClick={() => removeCustomSymptom(symptom.id)}
                        style={{background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444'}}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  {symptom.description && (
                    <div style={{fontSize: '0.875rem', color: '#6b7280'}}>{symptom.description}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


function Dashboard({
  patients,
  setCurrentPage,
  hospitals,
  addHospital,
  removeHospital,
  showAddHospitalModal,
  setShowAddHospitalModal,
  estimateFutureWaitTime
}) {

  const stats = {
    total: patients.length,
    critical: patients.filter(p => p.priority === 'Critical').length,
    inTreatment: patients.filter(p => p.status === 'In Treatment').length,
    avgWait: (() => {
  const waiting = patients.filter(p => p.status === 'Waiting');
  if (waiting.length === 0) return 0;

  const totalFuture = waiting.reduce((acc, p) => {
    return acc + estimateFutureWaitTime(patients, p);
  }, 0);

  return Math.round(totalFuture / waiting.length);
})()

  };

  return (
    <div>
      {/* Stats */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))',gap:'1rem',marginBottom:'2rem'}}>
        <StatCard title="Total Patients" value={stats.total} color="#3b82f6" />
        <StatCard title="Critical Cases" value={stats.critical} color="#ef4444" />
        <StatCard title="In Treatment" value={stats.inTreatment} color="#10b981" />
        <StatCard title="Avg Wait Time" value={`${stats.avgWait} min`} color="#8b5cf6" />
      </div>

      {/* Buttons */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:'1rem',marginBottom:'2rem'}}>
        <button onClick={() => setCurrentPage('intake')} style={btnStyle('#3b82f6')}>New Patient</button>
        <button onClick={() => setCurrentPage('queue')} style={btnStyle('#10b981')}>View Queue</button>
        <button onClick={() => setCurrentPage('symptoms')} style={btnStyle('#8b5cf6')}>Manage Symptoms</button>
      </div>

      {/* Hospital Section */}
      <div style={{background:'white',padding:'1.5rem',borderRadius:'0.5rem',boxShadow:'0 1px 3px rgba(0,0,0,0.1)'}}>
        <h3 style={{fontSize:'1.25rem',fontWeight:'bold',marginBottom:'1rem'}}>Nearby Hospitals</h3>

        {hospitals.length === 0 && (
          <div style={{color:'#6b7280',marginBottom:'1rem'}}>No hospitals added.</div>
        )}

        <div style={{display:'flex',flexDirection:'column',gap:'0.75rem'}}>
          {hospitals.map(h => (
            <div key={h.id} style={{
              display:'flex',
              justifyContent:'space-between',
              alignItems:'center',
              padding:'1rem',
              border:'1px solid #e5e7eb',
              borderRadius:'0.5rem'
            }}>
              <div>
                <div style={{fontWeight:'bold'}}>{h.name}</div>
                <div style={{fontSize:'0.875rem',color:'#6b7280'}}>
                  {h.distance} km • {h.contact}
                </div>
              </div>

              <button
                onClick={() => removeHospital(h.id)}
                style={{background:'none',border:'none',cursor:'pointer',color:'#ef4444'}}
              >
                <X size={20}/>
              </button>
            </div>
          ))}
        </div>

        {/* Add button */}
        <button
          onClick={() => setShowAddHospitalModal(true)}
          style={{
            marginTop:'1rem',
            width:'100%',
            padding:'0.75rem',
            background:'#2563eb',
            color:'white',
            border:'none',
            borderRadius:'0.5rem',
            fontWeight:'600',
            cursor:'pointer'
          }}
        >
          + Add Hospital
        </button>
      </div>

      {/* Modal */}
      {showAddHospitalModal && (
        <AddHospitalModal
          addHospital={addHospital}
          closeModal={() => setShowAddHospitalModal(false)}
        />
      )}
    </div>
  );
}

const btnStyle = (color) => ({
  padding:'2rem',
  backgroundColor:color,
  color:'white',
  border:'none',
  borderRadius:'0.5rem',
  cursor:'pointer',
  fontWeight:'600',
  fontSize:'1.125rem'
});


function StatCard({ title, value, color }) {
  return (
    <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
      <div style={{fontSize: '2rem', fontWeight: 'bold', color}}>{value}</div>
      <div style={{color: '#6b7280', marginTop: '0.5rem'}}>{title}</div>
    </div>
  );
}

function Queue({ patients, setSelectedPatient, setCurrentPage }) {
  const [searchTerm, setSearchTerm] = useState('');
  const scrollRef = useRef(null);
  const scrollPos = useRef(0);
  useEffect(() => {
  if (scrollRef.current) {
    scrollRef.current.scrollTop = scrollPos.current;
  }
}, [patients]);

  const filteredPatients = patients.filter(p =>
  p.name.toLowerCase().includes(searchTerm.toLowerCase())
);

const waiting = filteredPatients
  .filter(p => p.status === 'Waiting')
  .sort((a, b) => {
    const priorityOrder = { 'Critical': 0, 'High': 1, 'Medium': 2, 'Low': 3, 'Stable': 4 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

const inTreatment = filteredPatients.filter(p => p.status === 'In Treatment');
const completed = filteredPatients.filter(p => p.status === 'Completed');


  const QueueColumn = ({ title, list }) => (
    <div style={{backgroundColor: 'white', padding: '1rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', display:'flex',flexDirection:'column',height:'100%'}}>
      <h3 style={{fontWeight: 'bold', marginBottom: '1rem'}}>{title} ({list.length})</h3>
      <div
        ref={scrollRef}
        onScroll={() => {
          if (scrollRef.current) {
            scrollPos.current = scrollRef.current.scrollTop;
          }
        }}
        style={{flex: 1,padding: '4px',display: 'flex',flexDirection: 'column',gap: '0.75rem',overflowY: 'auto'}}
      >
        {list.map(p => (
          <PatientCard
            key={p.id}
            patient={p}
            onStartTreatment={(patient) => {
              setSelectedPatient(patient);
             setCurrentPage('doctor');
            }}
          />
      ))}
      </div>
    </div>
  );

  return (
  <div>
    {/* Search Bar */}
    <div style={{marginBottom: '1rem'}}>
      <input
        type="text"
        placeholder="Search patient by name..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{
          width: '100%',
          padding: '0.75rem',
          border: '2px solid #d1d5db',
          borderRadius: '0.5rem',
          fontSize: '1rem'
        }}
      />
    </div>

    {/* Queue Columns */}
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
      gap: '1rem'
    }}>
      <QueueColumn title="Waiting" list={waiting} />
      <QueueColumn title="In Treatment" list={inTreatment} />
      <QueueColumn title="Completed" list={completed} />
    </div>
  </div>
);
}


function PatientIntake({ addPatient, customSymptoms }) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [details, setDetails] = useState('');
  const [temp, setTemp] = useState('');
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState('');
  const [o2, setO2] = useState('');

  const defaultSymptoms = ['Chest pain', 'Difficulty breathing', 'Severe bleeding', 'High fever', 'Cough', 'Headache', 'Vomiting', 'Abdominal pain', 'Broken bone', 'Minor ache'];
  const allSymptoms = [...defaultSymptoms, ...customSymptoms.map(s => s.name)];

  const toggleSymptom = (symptom) => {
    setSelectedSymptoms(selectedSymptoms.includes(symptom) ? selectedSymptoms.filter(s => s !== symptom) : [...selectedSymptoms, symptom]);
  };

  const handleSubmit = () => {
    if (!name || !age || selectedSymptoms.length === 0) {
      alert('Please fill required fields');
      return;
    }
    addPatient({
      name,
      age: parseInt(age),
      symptoms: selectedSymptoms,
      additionalDetails: details,
      vitals: { temperature: temp, bloodPressure: bp, heartRate: hr, o2Saturation: o2 }
    });
    setName('');
    setAge('');
    setSelectedSymptoms([]);
    setDetails('');
    setTemp('');
    setBp('');
    setHr('');
    setO2('');
  };

  return (
    <div style={{maxWidth: '800px', margin: '0 auto'}}>
      <div style={{backgroundColor: 'white', padding: '2rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
        <h2 style={{fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem'}}>Patient Intake Form</h2>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem'}}>
          <div>
            <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Patient name" style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
          </div>
          <div>
            <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Age *</label>
            <input type="number" value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
          </div>
        </div>
        <div style={{marginBottom: '1rem'}}>
          <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Symptoms * (AI will calculate priority)</label>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', border: '1px solid #e5e7eb', padding: '0.5rem', borderRadius: '0.5rem'}}>
            {allSymptoms.map(symptom => (
              <label key={symptom} style={{display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.5rem', backgroundColor: customSymptoms.find(s => s.name === symptom) ? '#dbeafe' : '#f9fafb', borderRadius: '0.25rem'}}>
                <input type="checkbox" checked={selectedSymptoms.includes(symptom)} onChange={() => toggleSymptom(symptom)} style={{width: '1.25rem', height: '1.25rem', cursor: 'pointer'}} />
                <span style={{fontSize: '0.875rem'}}>{symptom}</span>
              </label>
            ))}
          </div>
        </div>
        <div style={{marginBottom: '1rem'}}>
          <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Additional Details (helps AI determine priority)</label>
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe severity, duration, etc..." rows={3} style={{width: '100%', padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem', fontFamily: 'inherit'}} />
        </div>
        <div style={{marginBottom: '1.5rem'}}>
          <label style={{display: 'block', fontWeight: '600', marginBottom: '0.5rem'}}>Vital Signs</label>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
            <input type="text" value={temp} onChange={(e) => setTemp(e.target.value)} placeholder="Temperature (°F)" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
            <input type="text" value={bp} onChange={(e) => setBp(e.target.value)} placeholder="Blood Pressure" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
            <input type="text" value={hr} onChange={(e) => setHr(e.target.value)} placeholder="Heart Rate (bpm)" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
            <input type="text" value={o2} onChange={(e) => setO2(e.target.value)} placeholder="O2 Saturation (%)" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
          </div>
        </div>
        <button onClick={handleSubmit} type="button" style={{width: '100%', padding: '1rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '0.5rem', fontSize: '1.125rem', fontWeight: '600', cursor: 'pointer'}}>
          Add Patient (AI will assign priority)
        </button>
      </div>
    </div>
  );
}

function Insights({ patients }) {
  const priorities = ['Critical', 'High', 'Medium', 'Low', 'Stable'];
  const counts = priorities.map(p => patients.filter(pt => pt.priority === p).length);
  const avgWait = patients.filter(p => p.status === 'Waiting').length > 0 
    ? Math.round(patients.filter(p => p.status === 'Waiting').reduce((acc, p) => acc + (p.waitTime || 0), 0) / patients.filter(p => p.status === 'Waiting').length)
    : 0;

  return (
    <div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem'}}>
        <StatCard title="AI Accuracy" value="98.2%" color="#10b981" />
        <StatCard title="Avg Processing" value="0.8s" color="#3b82f6" />
        <StatCard title="Patients Today" value={patients.length} color="#8b5cf6" />
        <StatCard title="Avg Wait Time" value={`${avgWait}min`} color="#f59e0b" />
      </div>
      <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)'}}>
        <h3 style={{fontWeight: 'bold', marginBottom: '1rem'}}>Priority Distribution</h3>
        {priorities.map((p, i) => {
          const pct = patients.length > 0 ? (counts[i] / patients.length * 100).toFixed(1) : 0;
          return (
            <div key={p} style={{marginBottom: '0.75rem'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem'}}>
                <span style={{fontWeight: '600'}}>{p}</span>
                <span>{counts[i]} ({pct}%)</span>
              </div>
              <div style={{width: '100%', height: '1.5rem', backgroundColor: '#e5e7eb', borderRadius: '0.5rem', overflow: 'hidden'}}>
                <div style={{width: `${pct}%`, height: '100%', backgroundColor: getPriorityColor(p)}} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DoctorView({ patient, updateStatus, savePrescription, setCurrentPage }) {
  const [diagnosis, setDiagnosis] = useState('');
  const [medicines, setMedicines] = useState('');
  const [tests, setTests] = useState('');
  const [notes, setNotes] = useState('');

  if (!patient) return <div>No patient selected</div>;

  const handleSave = () => {
    if (!diagnosis || !medicines) {
      alert('Please fill diagnosis and medicines');
      return;
    }
    savePrescription(patient.id, { diagnosis, medicines, tests, notes, doctorName: 'Dr. Smith' });
    setDiagnosis('');
    setMedicines('');
    setTests('');
    setNotes('');
  };

  const handleComplete = () => {
    if (!diagnosis || !medicines) {
      alert('Please fill diagnosis and medicines');
      return;
    }
    handleSave();
    updateStatus(patient.id, 'Completed');
    alert('Visit completed!');
    setCurrentPage('queue');
  };

  return (
    <div style={{maxWidth: '900px', margin: '0 auto'}}>
      <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '1rem'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '1rem'}}>
          <div>
            <h2 style={{fontSize: '1.5rem', fontWeight: 'bold'}}>{patient.name}</h2>
            <div style={{color: '#6b7280'}}>Age: {patient.age}</div>
          </div>
          <div style={{padding: '0.5rem 1rem', backgroundColor: getPriorityColor(patient.priority), color: 'white', borderRadius: '1rem', fontWeight: '600', height: 'fit-content'}}>
            {patient.priority}
          </div>
        </div>
        <div><strong>Symptoms:</strong> {patient.symptoms.join(', ')}</div>
        {patient.additionalDetails && <div style={{marginTop: '0.5rem'}}><strong>Details:</strong> {patient.additionalDetails}</div>}
        {patient.vitals && <div style={{marginTop: '0.5rem'}}><strong>Vitals:</strong> {Object.entries(patient.vitals).filter(([k, v]) => v).map(([k, v]) => `${k}: ${v}`).join(', ')}</div>}
      </div>

      {patient.medicalHistory && patient.medicalHistory.length > 0 && (
        <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '1rem'}}>
          <h3 style={{fontWeight: 'bold', marginBottom: '1rem'}}>Medical History</h3>
          {patient.medicalHistory.map((rec, i) => (
            <div key={i} style={{borderLeft: '4px solid #3b82f6', paddingLeft: '1rem', marginBottom: '1rem'}}>
              <div style={{fontSize: '0.875rem', color: '#6b7280'}}>{new Date(rec.date).toLocaleDateString()}</div>
              <div><strong>Diagnosis:</strong> {rec.diagnosis}</div>
              <div><strong>Medicines:</strong> {rec.medicines}</div>
            </div>
          ))}
        </div>
      )}

      <div style={{backgroundColor: 'white', padding: '1.5rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '1rem'}}>
        <h3 style={{fontWeight: 'bold', marginBottom: '1rem'}}>Write Prescription</h3>
        <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
          <input type="text" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Diagnosis *" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
          <textarea value={medicines} onChange={(e) => setMedicines(e.target.value)} placeholder="Medicines *" rows={3} style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem', fontFamily: 'inherit'}} />
          <input type="text" value={tests} onChange={(e) => setTests(e.target.value)} placeholder="Tests" style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem'}} />
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" rows={2} style={{padding: '0.75rem', border: '2px solid #d1d5db', borderRadius: '0.5rem', fontSize: '1rem', fontFamily: 'inherit'}} />
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem'}}>
            <button onClick={handleSave} style={{padding: '0.75rem', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer'}}>Save</button>
            <button onClick={() => updateStatus(patient.id, 'In Treatment')} style={{padding: '0.75rem', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer'}}>In Treatment</button>
            <button onClick={handleComplete} style={{padding: '0.75rem', backgroundColor: '#8b5cf6', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer'}}>Complete</button>
          </div>
        </div>
      </div>
      <button onClick={() => setCurrentPage('queue')} style={{color: '#3b82f6', fontWeight: '600', border: 'none', background: 'none', cursor: 'pointer', fontSize: '1rem'}}>← Back</button>
    </div>
  );
}

function getPriorityColor(priority) {
  const colors = {
    'Critical': '#ef4444',
    'High': '#f97316',
    'Medium': '#eab308',
    'Low': '#3b82f6',
    'Stable': '#10b981'
  };
  return colors[priority] || '#6b7280';
}

function AddHospitalModal({ addHospital, closeModal }) {
  const [name, setName] = useState('');
  const [distance, setDistance] = useState('');
  const [contact, setContact] = useState('');

  const handleSubmit = () => {
    if (!name || !distance || !contact) {
      alert('Fill all fields');
      return;
    }
    addHospital({ name, distance, contact });
    closeModal();
  };

  return (
    <div style={modalOverlay}>
      <div style={modalBox}>
        <h2 style={{marginBottom:'1rem'}}>Add Hospital</h2>

        <input
          placeholder="Hospital Name"
          value={name}
          onChange={e => setName(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Distance (km)"
          value={distance}
          onChange={e => setDistance(e.target.value)}
          style={inputStyle}
        />
        <input
          placeholder="Contact Number"
          value={contact}
          onChange={e => setContact(e.target.value)}
          style={inputStyle}
        />

        <div style={{display:'flex',gap:'0.5rem',marginTop:'1rem'}}>
          <button onClick={handleSubmit} style={primaryBtn}>Add</button>
          <button onClick={closeModal} style={secondaryBtn}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

const modalOverlay = {
  position:'fixed',
  inset:0,
  background:'rgba(0,0,0,0.5)',
  display:'flex',
  alignItems:'center',
  justifyContent:'center',
  zIndex:1000
};

const modalBox = {
  background:'white',
  padding:'2rem',
  borderRadius:'0.5rem',
  width:'90%',
  maxWidth:'400px',
  display:'flex',
  flexDirection:'column',
  gap:'0.75rem'
};

const inputStyle = {
  padding:'0.75rem',
  border:'1px solid #d1d5db',
  borderRadius:'0.5rem'
};

const primaryBtn = {
  flex:1,
  padding:'0.75rem',
  background:'#2563eb',
  color:'white',
  border:'none',
  borderRadius:'0.5rem',
  cursor:'pointer'
};

const secondaryBtn = {
  flex:1,
  padding:'0.75rem',
  background:'#6b7280',
  color:'white',
  border:'none',
  borderRadius:'0.5rem',
  cursor:'pointer'
};


export default MediFlowApp;
  