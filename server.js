const path = require('path');
const express = require('express');
const cors = require('cors');
const { calculateBmi } = require('./bmi');
const { createStore } = require('./store');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // web UI at /

const store = createStore(); // Azure Table Storage, DynamoDB, or null (local)

// Health check (used by Kubernetes probes)
app.get('/health', (req, res) => {
  res.json({ service: 'BMI Calculator API', status: 'ok', storage: store ? store.name : 'none' });
});

// Calculate BMI: GET /api/bmi?weight=80&height=1.8   (also accepts POST JSON)
async function handleBmi(req, res) {
  const src = req.method === 'POST' ? req.body : req.query;
  let result;
  try {
    result = calculateBmi(src.weight, src.height);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  try {
    if (store) await store.save({ createdAt: new Date().toISOString(), ...result });
    res.json(result);
  } catch (err) {
    console.error('Storage error:', err.message);
    res.status(500).json({ error: 'could not save the result: ' + err.message });
  }
}
app.get('/api/bmi', handleBmi);
app.post('/api/bmi', handleBmi);

// Last 10 calculations from the database
app.get('/api/history', async (req, res) => {
  if (!store) return res.json([]);
  try {
    res.json(await store.latest(10));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8080;
if (require.main === module) {
  app.listen(PORT, () => console.log(`BMI API listening on ${PORT}`));
}
module.exports = app;
