// Storage adapter: picks the database from environment variables.
//   AZURE_STORAGE_CONNECTION_STRING  -> Azure Table Storage (Azure deployment)
//   TABLE_NAME                       -> Amazon DynamoDB     (AWS deployment)
//   neither                          -> no storage (local testing)
const crypto = require('crypto');

function azureStore() {
  const { TableClient } = require('@azure/data-tables');
  const client = TableClient.fromConnectionString(
    process.env.AZURE_STORAGE_CONNECTION_STRING,
    process.env.AZURE_TABLE_NAME || 'BMIRecords',
    { allowInsecureConnection: true } // needed only for the local Azurite emulator
  );
  let ready;
  const init = () => ready || (ready = client.createTable().catch((e) => {
    if (e.statusCode !== 409) { ready = undefined; throw e; } // 409 = table already exists
  }));

  return {
    name: 'azure-table-storage',
    async save(record) {
      await init();
      // Reverse timestamp so the newest rows sort first in Table Storage
      const rowKey = String(9999999999999 - Date.now()).padStart(13, '0') + '-' + crypto.randomBytes(2).toString('hex');
      await client.createEntity({ partitionKey: 'bmi', rowKey, ...record });
    },
    async latest(n = 10) {
      await init();
      const out = [];
      for await (const e of client.listEntities()) {
        out.push({ weight: e.weight, height: e.height, bmi: e.bmi, category: e.category, createdAt: e.createdAt });
        if (out.length >= n) break;
      }
      return out;
    }
  };
}

function dynamoStore() {
  const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
  const { DynamoDBDocumentClient, PutCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
  const table = process.env.TABLE_NAME;
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' }));
  return {
    name: 'dynamodb',
    async save(record) {
      await db.send(new PutCommand({ TableName: table, Item: { id: crypto.randomUUID(), ...record } }));
    },
    async latest(n = 10) {
      const out = await db.send(new ScanCommand({ TableName: table, Limit: 100 }));
      return (out.Items || []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, n);
    }
  };
}

function createStore() {
  if (process.env.AZURE_STORAGE_CONNECTION_STRING) return azureStore();
  if (process.env.TABLE_NAME) return dynamoStore();
  return null;
}

module.exports = { createStore };
