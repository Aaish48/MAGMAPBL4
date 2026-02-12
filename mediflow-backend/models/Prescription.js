const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  diagnosis: {
    type: String,
    required: true
  },
  medicines: {
    type: String,
    required: true
  },
  tests: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  },
  doctorName: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

prescriptionSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);