# Dashboard API

## GET /api/readings

The endpoint takes no parameters. The server queries each location for its latest result and retrieves all windows from the last 60 minutes in chronological order.

```sh
curl http://localhost:3000/api/readings
```

A successful request returns HTTP 200. This example shows one location with a last known reading outside the requested hour.

```json
{
  "latest": [
    {
      "location": "NAC",
      "timestamp": "2026-12-13T04:25:00.0000000Z",
      "avgIceThickness": 20.169333333333334,
      "avgSurfaceTemperature": 1.2719999999999996,
      "maxSnowAccumulation": 9.76,
      "avgExternalTemperature": -6.529333333333333,
      "safetyStatus": "Unsafe"
    }
  ],
  "history": []
}
```

Both arrays use the same fields. The timestamp marks the end of the five-minute window in UTC. Ice and snow measurements use centimetres. Temperatures use degrees Celsius. An empty container returns two empty arrays.

If the database query fails, the API returns HTTP 503.

```json
{"error":"Sensor readings are unavailable."}
```
