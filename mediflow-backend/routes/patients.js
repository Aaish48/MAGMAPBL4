const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');

router.get('/', async (req, res) => {
  try {
    const { status, priority } = req.query;
    let query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    const patients = await Patient.find(query).sort({ createdAt: -1 });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, age, symptoms, additionalDetails, vitals, priority } = req.body;

    if (!name || !age || !symptoms || symptoms.length === 0) {
      return res.status(400).json({ error: 'Name, age, and symptoms are required' });
    }
    if (!priority) {
  return res.status(400).json({ error: 'Priority is required (AI)' });
}
    const patient = new Patient({
      name,
      age,
      symptoms,
      additionalDetails,
      vitals,
      priority,
      status: 'Waiting'
    });
    const savedPatient = await patient.save();
    res.status(201).json(savedPatient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Waiting', 'In Treatment', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.put('/:id/wait-time', async (req, res) => {
  try {
    const { waitTime , alerted } = req.body;

    if (typeof waitTime !== 'number') {
      return res.status(400).json({ error: 'waitTime must be a number' });
    }

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { waitTime , ...(typeof alerted === 'boolean' && { alerted })},
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.post('/:id/history', async (req, res) => {
  try {
    const { diagnosis, medicines, tests, notes, doctorName } = req.body;
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    patient.medicalHistory.push({
      diagnosis,
      medicines,
      tests,
      notes,
      doctorName,
      date: new Date()
    });
    await patient.save();
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const patient = await Patient.findByIdAndDelete(req.params.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;