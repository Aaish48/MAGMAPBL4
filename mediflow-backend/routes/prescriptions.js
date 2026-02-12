const express = require('express');
const router = express.Router();
const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');

router.get('/:patientId', async (req, res) => {
  try {
    const prescriptions = await Prescription.find({ 
      patientId: req.params.patientId 
    }).sort({ date: -1 });
    res.json(prescriptions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { patientId, diagnosis, medicines, tests, notes, doctorName } = req.body;
    if (!patientId || !diagnosis || !medicines || !doctorName) {
      return res.status(400).json({ 
        error: 'Patient ID, diagnosis, medicines, and doctor name are required' 
      });
    }
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    const prescription = new Prescription({
      patientId,
      diagnosis,
      medicines,
      tests,
      notes,
      doctorName
    });
    const savedPrescription = await prescription.save();
    patient.medicalHistory.push({
      diagnosis,
      medicines,
      tests,
      notes,
      doctorName,
      date: new Date()
    });
    await patient.save();
    res.status(201).json(savedPrescription);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/single/:id', async (req, res) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patientId', 'name age');
    if (!prescription) {
      return res.status(404).json({ error: 'Prescription not found' });
    }
    res.json(prescription);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;