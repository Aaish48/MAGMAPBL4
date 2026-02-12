const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  age: {
    type: Number,
    required: true
  },
  symptoms: [{
    type: String
  }],
  additionalDetails: {
    type: String,
    default: ''
  },
  vitals: {
    temperature: String,
    bloodPressure: String,
    heartRate: String,
    o2Saturation: String
  },
  priority: {
    type: String,
    enum: ['Critical', 'High', 'Medium', 'Low', 'Stable'],
    required: true
  },
  status: {
    type: String,
    enum: ['Waiting', 'In Treatment', 'Completed'],
    default: 'Waiting'
  },
  medicalHistory: [{
    diagnosis: String,
    medicines: String,
    tests: String,
    notes: String,
    doctorName: String,
    date: {
      type: Date,
      default: Date.now
    }
  }],
  waitTime: {
    type: Number,
    default: 0
  },
  alerted: {
  type: Boolean,
  default: false
},
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

patientSchema.index({ status: 1, priority: 1 });
patientSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Patient', patientSchema);