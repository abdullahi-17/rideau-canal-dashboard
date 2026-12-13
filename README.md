# Rideau Canal Skateway dashboard

The dashboard shows simulated conditions at Dow's Lake, Fifth Avenue and the NAC. Express reads the five-minute results from Azure Cosmos DB. The browser requests updates every 30 seconds, so several refreshes can show the same values before Stream Analytics finishes the next window.

## Run locally

Install Node.js 22 and npm. The database must contain the `SensorAggregations` container in `RideauCanalDB`, partitioned by `/location`. See the [main project](https://github.com/abdullahi-17/cst8916-final-project) for the Stream Analytics query.

From the repository root, run these commands for a new installation.

```sh
npm ci
cp .env.example .env
```

In the Azure portal, open the Cosmos DB account and select Keys. Copy the account URI into `COSMOS_ENDPOINT` and a read-only key into `COSMOS_KEY` in the local `.env` file. Keep this file private. Only the Express server needs these values.

Run `npm start` and open [localhost:3000](http://localhost:3000). The server uses the PORT environment variable when supplied.

## Reading the dashboard

Each card shows the latest safety status, average ice thickness, average air and surface temperatures and maximum snow accumulation. The overall status uses the least safe of the three locations. If any reading is missing or over ten minutes old, the dashboard withholds the overall rating. The last known readings remain visible with their window times.

The two Chart.js graphs show average ice thickness and surface temperature over the past hour. Times use Ottawa local time. The measurements come from the [sensor simulator](https://github.com/abdullahi-17/rideau-canal-sensor-simulation).

## API

`GET /api/readings` returns the latest reading for each available location and the last hour of history. See the [request and response examples](docs/api-documentation.md).

## Azure App Service setup

The [deployed dashboard](https://rideau-8916-ao.azurewebsites.net/) uses the free F1 plan in Sweden Central. The student subscription had no F1 quota in France Central.

1. Create a Linux web app with Node.js 22 LTS and HTTPS enabled. This project uses `rideau-8916-ao` in the `cst8916-final` resource group.
2. Under Environment variables, set COSMOS_ENDPOINT and COSMOS_KEY using the same read-only credentials as the local server. Set SCM_DO_BUILD_DURING_DEPLOYMENT to `true` so Azure installs dependencies. Save the settings.
3. Sign in with Azure CLI. From the dashboard repository, package the committed application files and deploy the ZIP. These commands target the existing project app.

```sh
git archive --format zip -o /tmp/dashboard8916.zip HEAD server.js package.json package-lock.json public
az webapp deploy -g cst8916-final -n rideau-8916-ao --src-path /tmp/dashboard8916.zip --type zip
```

4. Open the app and check [the API](https://rideau-8916-ao.azurewebsites.net/api/readings). During a live run, compare each card's window time with the newest result in Cosmos DB.

## Troubleshooting

- If startup reports a missing variable, check the spelling in the local .env file or App Service settings and restart the server.
- If the API returns 503, verify the account URI, read-only key and database access. Check the server log for the error code.
- If charts are empty, check the latest window time in Cosmos DB. Run the simulator with Stream Analytics running and wait for a five-minute window to close.

## AI assistance

OpenAI Codex drafted the dashboard code and instructions and tested the local and deployed dashboards using the project's stored readings. The browser tests also used temporary responses to check empty data and request failures.
