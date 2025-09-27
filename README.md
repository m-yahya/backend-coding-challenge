# Backend Coding Challenge

This repository demonstrates a backend architecture that handles `asynchronous` tasks, workflows, and job execution using `TypeScript`, `Express.js`, and `TypeORM`.

## Setup

### Prerequisites
- Node.js (LTS recommended)
- npm or yarn
- SQLite (or another TypeORM-supported database)

### Installation
```bash
# Clone the repository
git clone https://github.com/m-yahya/backend-coding-challenge.git
cd backend-coding-challenge

# Install dependencies
npm install

# Start the development server (ts-node)
npm run dev
```
The server listens on `http://localhost:3000`.

## Implemented Tasks

### **1. Add a New Job to Calculate Polygon Area**

**Objective:**
Create a new job class to calculate the area of a polygon from the GeoJSON provided in the task.

#### **Steps:**

1. Create a new job file `PolygonAreaJob.ts` in the `src/jobs/` directory.
2. Implement the `Job` interface in this new class.
3. Use `@turf/area` to calculate the polygon area from the `geoJson` field in the task.
4. Save the result in the `output` field of the task.

#### **Requirements:**

- The `output` should include the calculated area in square meters.
- Ensure that the job handles invalid GeoJSON gracefully and marks the task as failed.

### Testing Commands
Happy-path request:
```bash
curl -X POST http://localhost:3000/analysis \
  -H "Content-Type: application/json" \
  -d '{
    "clientId": "client-123",
    "geoJson": {
      "type": "Polygon",
      "coordinates": [
        [
          [-63.624885020050996, -10.311050368263523],
          [-63.624885020050996, -10.367865108370523],
          [-63.61278302732815, -10.367865108370523],
          [-63.61278302732815, -10.311050368263523],
          [-63.624885020050996, -10.311050368263523]
        ]
      ]
    }
  }'
```

Negative test (missing GeoJSON input):
```bash
curl -X POST http://localhost:3000/analysis \
  -H "Content-Type: application/json" \
  -d '{ "clientId": "client-123" }'
```

## Next Tasks
- Add a job to generate a report from prior task outputs.
- Support interdependent tasks within workflows.
- Persist aggregated final workflow results.
- Expose workflow status via API.
- Expose workflow results via API once complete.

## References Used

- [Turf Area Function](https://turfjs.org/docs/api/area#description) - Polygon area calculation
- [IETF specification](https://datatracker.ietf.org/doc/html/rfc7946#section-3) - GeoJSON Object