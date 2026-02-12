# 🏥 MediFlow – Intelligent Priority-Based Queue Management System

<p align="center">
  <b>AI-powered hospital triage and queue optimization platform</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React-blue?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Backend-Node.js-green?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Database-MongoDB-darkgreen?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-Triage%20Engine-red?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge" />
</p>

---

## 📌 Overview

**MediFlow** is an AI-based hospital triage and queue management system that automatically prioritizes patients based on symptoms, vital signs, and risk factors.

It helps hospitals:
- Detect critical cases faster
- Reduce waiting time
- Improve emergency response
- Optimize doctor workload

---

## 🚀 Key Features

### 🤖 AI-Based Triage
- Priority calculated using:
  - Symptoms
  - Vital signs
  - Age-based risk
  - Additional clinical details
- Life-threatening overrides
- Scoring-based triage engine

### 🧑‍⚕️ Smart Queue System
- Automatic priority sorting:
  - Critical
  - High
  - Medium
  - Low
  - Stable
- Real-time patient status updates
- Doctor treatment workflow

### ⏱ Intelligent Wait-Time Prediction
- Future wait-time estimation
- Based on:
  - Queue position
  - Priority level
  - Treatment duration

### 🚨 Alert System
- Critical delay alerts
- Visual notifications
- Immediate treatment option

### 🏥 Hospital Management
- Add nearby hospitals
- Store distance and contact
- Emergency referral support

### 📊 Dashboard & Insights
- Total patients
- Critical cases
- Average wait time
- Priority distribution

---

## 🛠 Tech Stack

| Layer | Technology |
|------|------------|
| Frontend | React.js |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Logic | Custom triage scoring engine |
| Icons | Lucide React |

---

## 📂 Project Structure

MediFlow/
│
├── client/ # React frontend
│ ├── src/
│ │ ├── MediFlowApp.jsx
│ │ ├── PatientCard.jsx
│ │ └── components/
│
├── server/ # Node.js backend
│ ├── routes/
│ │ ├── patients.js
│ │ ├── ai.js
│ │ └── hospitals.js
│ │
│ ├── models/
│ │ ├── Patient.js
│ │ └── Hospital.js
│ │
│ └── server.js
│
└── README.md


---

## ⚙️ Installation & Setup

### 1️⃣ Clone the repository
```bash
git clone https://github.com/your-username/mediflow.git
cd mediflow

2️⃣ Install backend dependencies
cd server
npm install

3️⃣ Install frontend dependencies
cd ../client
npm install

4️⃣ Configure environment variables

Create a .env file inside the server folder:

MONGO_URI=your_mongodb_connection_string
PORT=5000

5️⃣ Run the backend
cd server
npm start

6️⃣ Run the frontend
cd client
npm start


Frontend will run on:

http://localhost:3000


Backend will run on:

http://localhost:5000

🌐 API Endpoints
Patients
Method	Endpoint	Description
GET	/api/patients	Get all patients
POST	/api/patients	Add new patient
PUT	/api/patients/:id/status	Update status
DELETE	/api/patients/:id	Delete patient
AI Priority
Method	Endpoint	Description
POST	/api/ai/calculate-priority	AI triage calculation
Hospitals
Method	Endpoint	Description
GET	/api/hospitals	Get hospitals
POST	/api/hospitals	Add hospital
DELETE	/api/hospitals/:id	Remove hospital
🧠 AI Priority Logic

Priority is determined using:

Symptom severity scoring

Vital sign abnormalities

Age-based risk adjustment

NLP-based symptom description analysis

Emergency override rules

Priority Levels
Priority	Meaning	Color
Critical	Immediate attention required	🔴 Red
High	Urgent case	🟠 Orange
Medium	Moderate condition	🟡 Yellow
Low	Minor issue	🔵 Blue
Stable	Non-urgent	🟢 Green
📸 Screens (Suggested)

Add screenshots in a /screenshots folder and link them:

![Dashboard](screenshots/dashboard.png)
![Queue](screenshots/queue.png)
![Doctor View](screenshots/doctor.png)

💡 Use Cases

Emergency rooms

Clinics and urgent care

Telemedicine triage

Smart ambulance routing

Disaster response systems

🔮 Future Enhancements

IoT vital monitoring devices

Multi-doctor queue simulation

Mobile patient app

GPS-based hospital routing

AI workload prediction

Voice-based symptom input

👨‍💻 Author

Aaish
AI & Full Stack Developer

📜 License

This project is for academic and research purposes.
You may modify and use it with proper attribution.


---

If you want, I can also:

- Add **real screenshots** into the README
- Create a **patent abstract** for MediFlow
- Write a **resume-ready project description**
- Generate a **GitHub project banner image**.
