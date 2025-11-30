const mongoose = require("mongoose");

// Step 1: Define structure of a cycle
const cycleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: "Available"  // Available | Rented | Maintenance
  },
  pricePerHour: {
    type: Number,
    required: true
  }
}, { timestamps: true });

// Step 2: Create a model (table-like)
const Cycle = mongoose.model("Cycle", cycleSchema);

module.exports = Cycle;
