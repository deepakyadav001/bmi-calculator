const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const { calculateBmi } = require('./bmi');

const app = express();
app.use(cors());
app.use(express.json());

const TABLE = process.env.TABLE_NAME;                 // set in Elastic Beanstalk environment properties
const REGION = process.env.AWS_REGION || 'us-east-1';
const db = TABLE ? DynamoDBDocumentClient.from(new DynamoDBClient({ region: REGION })) : null;

// Health check
app.get('/', (req, res) => {
  res.json({ service: 'BMI Calculator API', status: 'ok', storage: TABLE ? 'dynamodb' : 'none' });
});

// Calculate BMI: GET /api/bmi?weight=80&height=1.8   (also accepts POST JSON)
async function handleBmi(req, res) {
  const src = req.method === 'POST' ? req.body : req.query;
  try {
    const result = calculateBmi(src.weight, src.height);
    if (db) {
      await db.send(new PutCommand({
        TableName: TABLE,
        Item: { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...result }
      }));
    }
    res.json(result);
  } catch (err) {
    const isInput = /must be|out of range/.test(err.message);
    res.status(isInput ? 400 : 500).json({ error: err.message });
  }
}
app.get('/api/bmi', handleBmi);
app.post('/api/bmi', handleBmi);

// Last 10 calculations from DynamoDB
app.get('/api/history', async (req, res) => {
  if (!db) return res.json([]);
  try {
    const out = await db.send(new ScanCommand({ TableName: TABLE, Limit: 100 }));
    const items = (out.Items || [])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 8080;
if (require.main === module) {
  app.listen(PORT, () => console.log(`BMI API listening on ${PORT}`));
}
module.exports = app;
