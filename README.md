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

### **2. Add a Job to Generate a Report**
**Objective:**
Create a new job class to generate a report by aggregating the outputs of multiple tasks in the workflow.

#### **Steps:**
1. Create a new job file `ReportGenerationJob.ts` in the `src/jobs/` directory.
2. Implement the `Job` interface in this new class.
3. Aggregate outputs from all preceding tasks in the workflow into a JSON report. For example:
   ```json
   {
       "workflowId": "<workflow-id>",
       "tasks": [
           { "taskId": "<task-1-id>", "type": "polygonArea", "output": "<area>" },
           { "taskId": "<task-2-id>", "type": "dataAnalysis", "output": "<analysis result>" }
       ],
       "finalReport": "Aggregated data and results"
   }
   ```
4. Save the report as the `output` of the `ReportGenerationJob`.

#### **Requirements:**
- Ensure the job runs only after all preceding tasks are complete.
- Handle cases where tasks fail, and include error information in the report.

## Testing Commands

**1. Happy-path request:**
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

**2. Negative test (missing GeoJSON input):**
```bash
curl -X POST http://localhost:3000/analysis \
  -H "Content-Type: application/json" \
  -d '{ "clientId": "client-123" }'
```

**3. Inspect report output stored in SQLite:**
```bash
sqlite3 data/database.sqlite \
  "SELECT taskId, output FROM tasks WHERE taskType = 'reportGeneration';"
```

**Expected Output (manually pretty-print JSON):**
```bash
afe7195c-2103-475d-985b-8fa66e719cfc|{
  "workflowId": "d83c9715-7b01-4e33-bcf7-f4b82b5cb728",
  "clientId": "client-123",
  "generatedAt": "2025-09-27T18:34:28.127Z",
  "totalTasks": 3,
  "completedTasks": 3,
  "failedTasks": 0,
  "tasks": [
    {
      "taskId": "971c36e7-8ec8-49df-9579-0900fba0701f",
      "taskType": "polygonArea",
      "stepNumber": 1,
      "status": "completed",
      "output": { "area": 8363324.273315565, "unit": "squareMeters" }
    },
    {
      "taskId": "1d243960-0c2e-4254-896a-36429ff1c390",
      "taskType": "analysis",
      "stepNumber": 2,
      "status": "completed",
      "output": "Brazil"
    },
    {
      "taskId": "163489f0-695e-4b47-b819-486f92af1f57",
      "taskType": "notification",
      "stepNumber": 3,
      "status": "completed",
      "output": {}
    }
  ],
  "summary": "3 tasks completed, 0 tasks failed"
}
```

## Next Tasks
- Support interdependent tasks within workflows.
- Persist aggregated final workflow results.
- Expose workflow status via API.
- Expose workflow results via API once complete.

## References Used

- [Turf Area Function](https://turfjs.org/docs/api/area#description) - Polygon area calculation
- [IETF specification](https://datatracker.ietf.org/doc/html/rfc7946#section-3) - GeoJSON Object
- [SQLite Documentation](https://www.sqlite.org/cli.html) - Official SQLite documentation for the command-line interface