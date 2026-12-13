require('dotenv').config({ quiet: true });
const express = require('express');
const { CosmosClient } = require('@azure/cosmos');
const path = require('node:path');

const endpoint = process.env.COSMOS_ENDPOINT;
const key = process.env.COSMOS_KEY;
if (!endpoint || !key) throw new Error('Set COSMOS_ENDPOINT and COSMOS_KEY before starting.');

const client = new CosmosClient({ endpoint, key });
const container = client.database('RideauCanalDB').container('SensorAggregations');
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.get('/chart.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'node_modules/chart.js/dist/chart.umd.js'));
});

const locations = ['Dows Lake', 'Fifth Avenue', 'NAC'];
const fields = 'c.location, c.timestamp, c.avgIceThickness, c.avgSurfaceTemperature, c.maxSnowAccumulation, c.avgExternalTemperature, c.safetyStatus';

app.get('/api/readings', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    // Query each partition so a quiet sensor still has a last known reading.
    const latest = [];
    for (const location of locations) {
      const query = 'SELECT TOP 1 ' + fields + ' FROM c ORDER BY c.timestamp DESC';
      const { resources } = await container.items.query(query, { partitionKey: location }).fetchAll();
      if (resources.length) latest.push(resources[0]);
    }

    const now = Date.now();
    const { resources: history } = await container.items.query({
      query: 'SELECT ' + fields + ' FROM c WHERE c.timestamp >= @start AND c.timestamp <= @end ORDER BY c.timestamp',
      parameters: [
        { name: '@start', value: new Date(now - 3600000).toISOString() },
        { name: '@end', value: new Date(now).toISOString() }
      ]
    }).fetchAll();
    res.json({ latest, history });
  } catch (error) {
    console.error('Cosmos DB query failed', error.code || error.name);
    res.status(503).json({ error: 'Sensor readings are unavailable.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Dashboard listening on port ' + port));
