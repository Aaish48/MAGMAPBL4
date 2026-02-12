const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  name: String,
  distance: String,
  contact: String
}, { timestamps: true });

module.exports = mongoose.model('Hospital', hospitalSchema);
