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

# Switch to the solution branch
git checkout feat/bug-bounty-fixes

# Install dependencies
npm install

# Start the development server (ts-node)
npm run dev
```

The server listens on `http://localhost:3000`.

## Implemented Tasks

<details>
<summary><b>1. Add a New Job to Calculate Polygon Area</b></summary>
<br>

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
</details>

<details>
<summary><b>2. Add a Job to Generate a Report</b></summary>
<br>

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
       {
         "taskId": "<task-2-id>",
         "type": "dataAnalysis",
         "output": "<analysis result>"
       }
     ],
     "finalReport": "Aggregated data and results"
   }
   ```
4. Save the report as the `output` of the `ReportGenerationJob`.

#### **Requirements:**

- Ensure the job runs only after all preceding tasks are complete.
- Handle cases where tasks fail, and include error information in the report.
</details>

<details>
<summary><b>3. Support Interdependent Tasks in Workflows</b></summary>
<br>

**Objective:**

Modify the system to support workflows with tasks that depend on the outputs of earlier tasks.

#### **Steps:**

1. Update the `Task` entity to include a `dependency` field that references another task
2. Modify the `TaskRunner` to wait for dependent tasks to complete and pass their outputs as inputs to the current task.
3. Extend the workflow YAML format to specify task dependencies (e.g., `dependsOn`).
4. Update the `WorkflowFactory` to parse dependencies and create tasks accordingly.

#### **Requirements:**

- Ensure dependent tasks do not execute until their dependencies are completed.
- Test workflows where tasks are chained through dependencies.
</details>

<details>
<summary><b>4. Ensure Final Workflow Results Are Properly Saved</b></summary>
<br>

**Objective:**

Save the aggregated results of all tasks in the workflow as the `finalResult` field of the `Workflow` entity.

#### **Steps:**

1. Modify the `Workflow` entity to include a `finalResult` field:
2. Aggregate the outputs of all tasks in the workflow after the last task completes.
3. Save the aggregated results in the `finalResult` field.

#### **Requirements:**

- The `finalResult` must include outputs from all completed tasks.
- Handle cases where tasks fail, and include failure information in the final result.
</details>

<details>
<summary><b>5. Create an Endpoint for Getting Workflow Status</b></summary>
<br>

**Objective:**

Implement an API endpoint to retrieve the current status of a workflow.

#### **Endpoint Specification:**

- **URL:** `/workflow/:id/status`
- **Method:** `GET`
- **Response Example:**
  ```json
  {
    "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
    "status": "in_progress",
    "completedTasks": 3,
    "totalTasks": 5
  }
  ```

#### **Requirements:**

- Include the number of completed tasks and the total number of tasks in the workflow.
- Return a `404` response if the workflow ID does not exist.
</details>

<details>
<summary><b>6. Create an Endpoint for Retrieving Workflow Results</b></summary>
<br>

**Objective:**

Implement an API endpoint to retrieve the final results of a completed workflow.

#### **Endpoint Specification:**

- **URL:** `/workflow/:id/results`
- **Method:** `GET`
- **Response Example:**
  ```json
  {
    "workflowId": "3433c76d-f226-4c91-afb5-7dfc7accab24",
    "status": "completed",
    "finalResult": "Aggregated workflow results go here"
  }
  ```

#### **Requirements:**

- Return the `finalResult` field of the workflow if it is completed.
- Return a `404` response if the workflow ID does not exist.
- Return a `400` response if the workflow is not yet completed.

</details>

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

<details>
<summary><b>Expected Output (manually pretty-print JSON)</b></summary>
<br>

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

</details>

**4. Inspect dependency chain after Task 3:**

```bash
sqlite3 data/database.sqlite \
  "SELECT taskType, status, dependencyTaskId, output FROM tasks ORDER BY stepNumber;"
```

<details>
<summary><b>Example Output (manually pretty-print JSON)</b></summary>
<br>

```bash
polygonArea|completed||{"area":8363324.273315565,"unit":"squareMeters"}
analysis|completed|445a1bb0-ac17-4a56-93df-38cb46874f1d|"Brazil"
notification|completed|e8b855cd-4193-4f71-9ec5-128d046c34c3|{}
reportGeneration|completed|2fae5f1a-174c-4963-8d3d-0cfbedcf365c|{
  "workflowId": "5fcd7afd-5de0-4d94-ab13-5602818d3b07",
  "clientId": "client-123",
  "generatedAt": "2025-09-28T08:30:24.246Z",
  "totalTasks": 3,
  "completedTasks": 3,
  "failedTasks": 0,
  "tasks": [
    {
      "taskId": "445a1bb0-ac17-4a56-93df-38cb46874f1d",
      "taskType": "polygonArea",
      "stepNumber": 1,
      "status": "completed",
      "output": { "area": 8363324.273315565, "unit": "squareMeters" }
    },
    {
      "taskId": "e8b855cd-4193-4f71-9ec5-128d046c34c3",
      "taskType": "analysis",
      "stepNumber": 2,
      "status": "completed",
      "output": "Brazil"
    },
    {
      "taskId": "2fae5f1a-174c-4963-8d3d-0cfbedcf365c",
      "taskType": "notification",
      "stepNumber": 3,
      "status": "completed",
      "output": {}
    }
  ],
  "summary": "3 tasks completed, 0 tasks failed"
}
```

</details>

**5. Inspect workflow final result after Task 4:**

```bash
sqlite3 data/database.sqlite \
  "SELECT workflowId, status, finalResult FROM workflows ORDER BY workflowId DESC LIMIT 1;"
```

<details>
<summary><b>Expected Output (manually pretty-print JSON)</b></summary>
<br>

```bash
8dc99aca-7fcf-4517-8e44-c264fc01595d|completed|{
  "workflowId": "8dc99aca-7fcf-4517-8e44-c264fc01595d",
  "clientId": "client-123",
  "status": "completed",
  "finalizedAt": "2025-09-28T09:52:10.127Z",
  "totalTasks": 4,
  "completedTasks": 4,
  "failedTasks": 0,
  "tasks": [
    {
      "taskId": "d43ec697-ecf2-40d2-8afc-63d93c61a927",
      "taskType": "polygonArea",
      "status": "completed",
      "output": { "area": 8363324.273315565, "unit": "squareMeters" }
    },
    {
      "taskId": "3422be4e-c44d-47af-b776-59b550882914",
      "taskType": "analysis",
      "status": "completed",
      "output": "Brazil"
    },
    {
      "taskId": "b334d9f1-c244-4431-9ccf-2cf2dfb68e3d",
      "taskType": "notification",
      "status": "completed",
      "output": {}
    },
    {
      "taskId": "e50e5c04-f8ba-4a70-8715-580e0f9785c7",
      "taskType": "reportGeneration",
      "status": "completed",
      "output": {
        "workflowId": "8dc99aca-7fcf-4517-8e44-c264fc01595d",
        "clientId": "client-123",
        "generatedAt": "2025-09-28T09:52:10.105Z",
        "totalTasks": 3,
        "completedTasks": 3,
        "failedTasks": 0,
        "tasks": [
          {
            "taskId": "d43ec697-ecf2-40d2-8afc-63d93c61a927",
            "taskType": "polygonArea",
            "stepNumber": 1,
            "status": "completed",
            "output": { "area": 8363324.273315565, "unit": "squareMeters" }
          },
          {
            "taskId": "3422be4e-c44d-47af-b776-59b550882914",
            "taskType": "analysis",
            "stepNumber": 2,
            "status": "completed",
            "output": "Brazil"
          },
          {
            "taskId": "b334d9f1-c244-4431-9ccf-2cf2dfb68e3d",
            "taskType": "notification",
            "stepNumber": 3,
            "status": "completed",
            "output": {}
          }
        ],
        "summary": "3 tasks completed, 0 tasks failed"
      }
    }
  ]
}
```

</details>

**5. Inspect endpoints after Tasks 5 and 6:**

Note: Replace `566bb15b-b8d3-46e9-8aca-7524de5d16c6` with workflow ID.

**5.1. Inspect `status` endpoint**

```bash
curl http://localhost:3000/workflow/566bb15b-b8d3-46e9-8aca-7524de5d16c6/status
```

**Expected Output:**

```json
{
  "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
  "status": "completed",
  "completedTasks": 4,
  "totalTasks": 4
}
```

**5.2. Inspect `results` endpoint**

```bash
curl http://localhost:3000/workflow/566bb15b-b8d3-46e9-8aca-7524de5d16c6/results
```

<details>
<summary><b>Expected Output (manually pretty-print JSON)</b></summary>
<br>

```json
{
  "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
  "status": "completed",
  "finalResult": {
    "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
    "clientId": "client-123",
    "status": "completed",
    "finalizedAt": "2025-09-28T14:31:20.051Z",
    "totalTasks": 4,
    "completedTasks": 4,
    "failedTasks": 0,
    "tasks": [
      {
        "taskId": "269cb38f-9cb9-402e-a9c9-e7c86f04ac92",
        "taskType": "polygonArea",
        "status": "completed",
        "output": { "area": 8363324.273315565, "unit": "squareMeters" }
      },
      {
        "taskId": "b29dfb3e-e00b-4e3c-bb50-7491a9fbc041",
        "taskType": "analysis",
        "status": "completed",
        "output": "Brazil"
      },
      {
        "taskId": "3c7ca258-5cef-4993-9273-1346d8625822",
        "taskType": "notification",
        "status": "completed",
        "output": {}
      },
      {
        "taskId": "6b809e65-1a55-4331-a766-bdf015ff96fd",
        "taskType": "reportGeneration",
        "status": "completed",
        "output": {
          "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
          "clientId": "client-123",
          "generatedAt": "2025-09-28T14:31:20.032Z",
          "totalTasks": 3,
          "completedTasks": 3,
          "failedTasks": 0,
          "tasks": [
            {
              "taskId": "269cb38f-9cb9-402e-a9c9-e7c86f04ac92",
              "taskType": "polygonArea",
              "stepNumber": 1,
              "status": "completed",
              "output": { "area": 8363324.273315565, "unit": "squareMeters" }
            },
            {
              "taskId": "b29dfb3e-e00b-4e3c-bb50-7491a9fbc041",
              "taskType": "analysis",
              "stepNumber": 2,
              "status": "completed",
              "output": "Brazil"
            },
            {
              "taskId": "3c7ca258-5cef-4993-9273-1346d8625822",
              "taskType": "notification",
              "stepNumber": 3,
              "status": "completed",
              "output": {}
            }
          ],
          "summary": "3 tasks completed, 0 tasks failed"
        }
      }
    ]
  }
}
```

</details>

## API Endpoints

### Create Workflow

- **POST** `/analysis`
- **Description**: Create a workflow and tasks, and queue them for processing.
- **Request Body**:

  ```json
  {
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
  }
  ```

- **Response**: Returns workflow creation confirmation with workflow ID
  ```json
  {
    "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
    "message": "Workflow created and tasks queued from YAML definition."
  }
  ```

<details>
<summary><b>Example</b></summary>
<br>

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

</details>

### Get Workflow Status

- **GET** `/workflow/:id/status`
- **Description**: Retrieves current status of a workflow
- **Parameters**:

  - `id` (string): Workflow ID

- **Response**:
  ```json
  {
    "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
    "status": "completed",
    "completedTasks": 4,
    "totalTasks": 4
  }
  ```
- **Status Codes**:

  - `200`: Success
  - `404`: Workflow not found
  - `500`: Failed to fetch workflow status

- **Example**:

```bash
curl http://localhost:3000/workflow/566bb15b-b8d3-46e9-8aca-7524de5d16c6/status
```

### Get Workflow Results

- **GET** `/workflow/:id/results`
- **Description**: Retrieves final results of a completed workflow
- **Parameters**:
  - `id` (string): Workflow ID

<details>
<summary><b>Response</b></summary>
<br>

```json
{
  "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
  "status": "completed",
  "finalResult": {
    "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
    "clientId": "client-123",
    "status": "completed",
    "finalizedAt": "2025-09-28T14:31:20.051Z",
    "totalTasks": 4,
    "completedTasks": 4,
    "failedTasks": 0,
    "tasks": [
      {
        "taskId": "269cb38f-9cb9-402e-a9c9-e7c86f04ac92",
        "taskType": "polygonArea",
        "status": "completed",
        "output": { "area": 8363324.273315565, "unit": "squareMeters" }
      },
      {
        "taskId": "b29dfb3e-e00b-4e3c-bb50-7491a9fbc041",
        "taskType": "analysis",
        "status": "completed",
        "output": "Brazil"
      },
      {
        "taskId": "3c7ca258-5cef-4993-9273-1346d8625822",
        "taskType": "notification",
        "status": "completed",
        "output": {}
      },
      {
        "taskId": "6b809e65-1a55-4331-a766-bdf015ff96fd",
        "taskType": "reportGeneration",
        "status": "completed",
        "output": {
          "workflowId": "566bb15b-b8d3-46e9-8aca-7524de5d16c6",
          "clientId": "client-123",
          "generatedAt": "2025-09-28T14:31:20.032Z",
          "totalTasks": 3,
          "completedTasks": 3,
          "failedTasks": 0,
          "tasks": [
            {
              "taskId": "269cb38f-9cb9-402e-a9c9-e7c86f04ac92",
              "taskType": "polygonArea",
              "stepNumber": 1,
              "status": "completed",
              "output": { "area": 8363324.273315565, "unit": "squareMeters" }
            },
            {
              "taskId": "b29dfb3e-e00b-4e3c-bb50-7491a9fbc041",
              "taskType": "analysis",
              "stepNumber": 2,
              "status": "completed",
              "output": "Brazil"
            },
            {
              "taskId": "3c7ca258-5cef-4993-9273-1346d8625822",
              "taskType": "notification",
              "stepNumber": 3,
              "status": "completed",
              "output": {}
            }
          ],
          "summary": "3 tasks completed, 0 tasks failed"
        }
      }
    ]
  }
}
```

</details>

- **Status Codes**:

  - `200`: Success
  - `400`: Workflow is not yet completed
  - `404`: Workflow ID does not exist or Final results not available
  - `500`: Failed to fetch workflow results

- **Example**:

```bash
curl http://localhost:3000/workflow/566bb15b-b8d3-46e9-8aca-7524de5d16c6/results
```

### Error Response Format

All endpoints return errors in this format:

```json
{
  "message": "Error description"
}
```

## References Used

- [Turf Area Function](https://turfjs.org/docs/api/area#description) - Polygon area calculation
- [IETF specification](https://datatracker.ietf.org/doc/html/rfc7946#section-3) - GeoJSON Object
- [SQLite Documentation](https://www.sqlite.org/cli.html) - Official SQLite documentation for the command-line interface
