# Verity Studio

**Enterprise Event Certification Platform** — a web-based tool for designing, configuring, and running Kafka event validation pipelines through GitLab CI/CD.

---

## Table of Contents

1. [What is Verity Studio?](#what-is-verity-studio)
2. [How It Works](#how-it-works)
3. [Features](#features)
4. [Use Cases](#use-cases)
5. [Pages Overview](#pages-overview)
6. [New Flow Screen — Complete Guide](#new-flow-screen--complete-guide)
   - [Step 1: Select a Validation Flow](#step-1-select-a-validation-flow)
   - [Step 2: Data-In Validation](#step-2-data-in-validation)
   - [Step 3: Full Validation](#step-3-full-validation)
   - [Step 4: Data-Out / REST API Flow](#step-4-data-out--rest-api-flow)
   - [Step 5: Import and Export Flows](#step-5-import-and-export-flows)
   - [Step 6: Summary and Pipeline Configuration](#step-6-summary-and-pipeline-configuration)
   - [Step 7: Run the Pipeline](#step-7-run-the-pipeline)
7. [Understanding Assertions](#understanding-assertions)
8. [Template Expressions Reference](#template-expressions-reference)
9. [Other Pages](#other-pages)
10. [Setup and Configuration](#setup-and-configuration)

---

## What is Verity Studio?

Verity Studio is a testing and quality assurance platform that helps teams verify that Kafka events flow correctly through their applications. Instead of manually checking databases and API responses, Verity Studio automates the entire validation process:

1. You design an event template (what data to send)
2. You define assertions (what to check after the event is processed)
3. Verity Studio triggers a GitLab CI pipeline that spins up a test environment, sends the event, and validates everything automatically
4. You get a certification report showing pass/fail results

**No coding required.** The entire interface is point-and-click with dropdown menus, text fields, and form controls.

---

## How It Works

```
Your Browser (Verity Studio UI)
        │
        ▼
  Click "Run Pipeline"
        │
        ▼
  GitLab CI/CD Pipeline Triggered
        │
        ▼
  Docker Compose Spins Up:
  ├── PostgreSQL Database
  ├── Kafka + Zookeeper
  ├── Redis
  ├── Consumer Service (processes events)
  └── REST API Service
        │
        ▼
  Synthetic Event Published to Kafka
        │
        ▼
  Consumer Processes Event → Writes to Database
        │
        ▼
  Validation Runs:
  ├── Database checks (is the data there?)
  ├── REST API checks (does the API return correct data?)
  └── All assertions evaluated
        │
        ▼
  Certification Report Generated
        │
        ▼
  Results shown in Verity Studio
```

---

## Features

| Feature | Description |
|---------|-------------|
| **Three Validation Flows** | Choose from Data-In, Full Validation, or Data-Out depending on what you need to test |
| **Visual Workflow** | See a graph of each pipeline stage before running |
| **Template Editor** | Full JSON editor with syntax highlighting, validation, and auto-formatting |
| **Dynamic Data Generation** | Use built-in expressions like `${{UUID}}`, `${{RANDOMINT:1:100}}`, or faker functions to generate unique test data |
| **Database Assertions** | Verify data landed in the correct table and column with optional transforms |
| **REST API Assertions** | Verify API responses match expected values using JSONPath |
| **DB-to-REST Mapping** | Directly compare database values against API response fields |
| **Import/Export** | Save and share flow configurations as JSON files |
| **Live Pipeline Monitoring** | Watch pipeline execution in real-time with job logs |
| **Execution History** | Browse, search, and filter all past pipeline runs |
| **Release Certification** | Group pipeline results into release packages for sign-off |
| **Dashboard Metrics** | See pass rates, trends, and top producers/events at a glance |

---

## Use Cases

### QA / Manual Testers
- Verify that a new event type is correctly consumed and persisted
- Confirm API responses return accurate data after event processing
- Generate certification evidence for release sign-offs

### Developers
- Validate that code changes don't break event processing
- Test edge cases with dynamically generated payloads
- Debug database state after event ingestion

### Release Managers
- Bundle multiple pipeline results into a release certification report
- Export HTML reports for stakeholder sign-off
- Track overall pipeline health over time

---

## Pages Overview

| Page | What It Does |
|------|-------------|
| **Dashboard** | Shows pipeline metrics, success rates, pass/fail trends with time filters, top producers and events, and a searchable list of recent executions |
| **New Flow** | Design and configure a new validation pipeline — pick a flow type, select producer/event, edit the event template, define assertions, link a Squash TM test case, and run |
| **Tests** | Browse Squash TM test case hierarchy in a tree view (hidden by default, enable with `NEXT_PUBLIC_SHOW_SQUASH_TESTS=true`) |
| **Executions** | Combined live pipeline monitoring and execution history — track by ID, expand pipelines to see jobs/stages/logs, cancel/retry, auto-polling, search and filter |
| **Release Certification** | Select completed pipelines, group them into named release packages, and export HTML certification reports with artifact links |
| **Settings** | View GitLab and Squash TM configuration (read-only, values sourced from `.env.local`) |

---

## New Flow Screen — Complete Guide

This is the core screen of Verity Studio. Follow these steps to configure and run a validation pipeline.

### Step 1: Select a Validation Flow

When you open the **New Flow** screen, you will see three cards in a row:

| Card | What It Tests | When to Use |
|------|---------------|-------------|
| **Data-In Validation** | Event → Kafka → Consumer → Database | "Did the event data land correctly in the database?" |
| **Full Validation** | Event → Kafka → Consumer → Database → REST API | "Did the event flow through everything AND does the API return correct data?" |
| **Data-Out / REST API Flow** | Database → REST API Response | "Does the API response match what's stored in the database?" |

**Click on one of the three cards** to select it. The card will highlight with a border and a checkmark.

Once a flow is selected, two additional fields appear:

| Field | What to Enter | Example |
|-------|---------------|---------|
| **Squash Test Id** | Link this flow to a Squash TM test case ID for traceability | `SQASH-1234` |
| **Squash Test Case** | Name or description of the test case in Squash TM | `TC-ORDER-001: Validate order creation flow` |

> **Note:** These fields are optional but recommended for traceability. They are included in the exported JSON and can be used to link pipeline results back to your test management system.

The workflow graph and configuration panels will appear below.

> **Tip:** If you are unsure, pick **Data-In Validation** — it is the simplest flow and covers the most common testing need.

---

### Step 2: Data-In Validation

This flow validates that an event was correctly ingested and persisted to the database.

#### 2a. Select Producer

The **Producer** dropdown lists all available event producers. A producer is a service that generates events (e.g., "Customer Producer", "Order Producer").

1. Click the **Producer** dropdown
2. Search by name or Kafka topic
3. Select the producer that generates the event you want to test

#### 2b. Select Event

After selecting a producer, the **Event** dropdown shows only events that belong to that producer.

1. Click the **Event** dropdown
2. Each event shows its ID, version, and category (e.g., "lifecycle", "transaction")
3. Select the event you want to test

#### 2c. Edit Event Template

The **Event Template** editor opens with a pre-filled JSON template for the selected event. This is the event payload that will be sent to Kafka.

**Key things to know:**

- The template contains **expressions** like `${{UUID}}` that will be replaced with real values when the pipeline runs
- You can edit any field in the template
- Click **Validate** to check your JSON is valid
- Click **Beautify** to auto-format the JSON
- Click **Preview** to see what the template will look like with real values filled in
- Click **Expressions** to see all available dynamic expressions

**Example template:**
```json
{
  "eventId": "${{UUID}}",
  "eventType": "ORDER_PLACED",
  "timestamp": "${{NOW}}",
  "data": {
    "orderId": "${{UUID}}",
    "customerId": "${{faker.string.uuid}}",
    "totalAmount": "${{RANDOMDOUBLE:10:5000}}",
    "currency": "USD",
    "status": "PLACED"
  }
}
```

> **Important:** Every time the pipeline runs, the expressions are replaced with fresh values. This ensures each test run uses unique data.

#### 2d. Configure Database Assertions

The **Database Assertions** section lets you define what values should be in the database after the event is processed.

**Each assertion has these fields:**

| Field | What to Enter | Example |
|-------|---------------|---------|
| **Event JSONPath (Source)** | The path in the event JSON where the original value lives | `$.data.orderId` |
| **DB Table.Column (Target)** | The database table and column to check | `orders.id` |
| **Transform** | Any transformation to apply before comparing | "None" for direct match, or "Length", "Round", "Trim", etc. |
| **Operator** | How to compare the values | "Equals", "Contains", "Greater Than", "Exists", etc. |
| **Expected Value** | The value to compare against (leave empty for dynamic comparison) | `${{ref:data.orderId}}` or a literal like `COMPLETED` |

**How assertions work:**

When you set `Event JSONPath` to `$.data.orderId` and `DB Table.Column` to `orders.id`, the pipeline will:
1. Extract the `orderId` value from the generated event
2. Query the database: `SELECT id FROM orders WHERE id = '<extracted value>'`
3. Compare the database result against your expected value using the chosen operator

**Using `${{ref:...}}` for dynamic values:**

Since event data uses random/faker values, you often cannot hardcode expected values. Instead, use the `${{ref:path}}` syntax to reference the exact value that was generated:

- `${{ref:data.orderId}}` — the order ID that was generated in the template
- `${{ref:data.totalAmount}}` — the amount that was generated
- `${{ref:data.status}}` — the literal status value from the template

After clicking **Preview** in the template editor, click **Show Generated Values** in the assertions section to see all available references and their current values.

**Transforms explained:**

Sometimes the value in the event is not directly comparable to what's in the database. For example:
- Event has ISO date `2024-01-15T10:30:00.000Z` but database stores epoch millis `1705312200000`
- Event has full name `John Doe` but database stores lowercase `john doe`
- Event has float `2847.530` but database stores rounded `2848`

Select the appropriate transform:
- **Length** — compare string length instead of value
- **Round (0 decimals)** / **Round (2 decimals)** — round numeric values before comparing
- **Lowercase** / **Uppercase** — normalize text case
- **Trim** — remove leading/trailing whitespace
- **Epoch** — convert ISO date to epoch milliseconds
- **ISO Date** — extract just the date portion (YYYY-MM-DD)
- **Truncate to 10 chars** — compare only the first 10 characters
- **TZ: UTC → Eastern** / **London** / **Tokyo** — convert timezones

---

### Step 3: Full Validation

This flow runs everything from Data-In **plus** REST API assertions. It adds two extra steps:

#### 3a. Producer & Event

Same as Data-In — select a producer and event.

#### 3b. Event Template

Same as Data-In — edit the JSON template with expressions.

#### 3c. Validation Assertions

This section has **two parts**:

**Database Assertions** — same as Data-In (see above)

**REST Response Assertions** — verify what the API returns after the event is processed:

| Field | What to Enter | Example |
|-------|---------------|---------|
| **Endpoint** | The API endpoint to call | `/api/v1/orders/{orderId}` |
| **Method** | HTTP method | GET, POST, PUT, PATCH |
| **JSONPath** | The path in the API response to check | `$.data.status` |
| **Operator** | How to compare | "Equals", "Contains", etc. |
| **Expected Value** | What the response should contain | `${{ref:data.status}}` or `COMPLETED` |

---

### Step 4: Data-Out / REST API Flow

This flow validates that what's in the database matches what the API returns. It does **not** send any events — it checks existing data.

#### 4a. API Endpoint Configuration

Enter the single API endpoint that will be called:

| Field | What to Enter | Example |
|-------|---------------|---------|
| **Method** | HTTP method | GET |
| **Endpoint Path** | The full API path | `/api/v1/orders/{orderId}` |

> Only one API endpoint is called per run. All mappings below validate against its single response.

#### 4b. DB → REST Mapping

Each mapping row defines one comparison between a database field and an API response field:

**Source (Database):**
| Field | What to Enter | Example |
|-------|---------------|---------|
| **Table** | Database table name | `orders` |
| **Column** | Column to read | `status` |
| **Transform** | Any transform to apply | "None" for direct comparison |

**Target (API Response):**
| Field | What to Enter | Example |
|-------|---------------|---------|
| **JSONPath** | Path in the API response | `$.data.status` |
| **Operator** | How to compare | "Equals" |

**Expected Value Override** — leave empty to compare the database value directly against the API response value. Or enter a literal/`ref` value to compare against.

---

### Step 5: Import and Export Flows

At the top of the New Flow screen, you will find:

- **Import Flow** — click to upload a previously saved `.json` flow configuration file. All settings (flow type, producer, event, template, assertions) will be restored.
- **Export Flow** — click to download the current flow configuration as a `.json` file. Share this file with teammates to reuse the same configuration.

---

### Step 6: Summary and Pipeline Configuration

Below the configuration panels, you will always see:

**Summary** — shows the current selections:
- Flow type (e.g., "Data-In Validation")
- Producer name (if applicable)
- Event ID (if applicable)
- Number of assertions configured
- Target Git branch

**Pipeline Configuration** — controls how the pipeline runs:

| Setting | What It Does | Default |
|---------|-------------|---------|
| **Environment** | Target environment (development, staging, production) | staging |
| **Git Branch** | Which branch to run the pipeline on | main |
| **Execution Name** | Optional label for this run | auto-generated |
| **Timeout** | Max seconds before the pipeline times out | 300 |
| **Producer** | Enable/disable the event publishing step | on |
| **Database Validation** | Enable/disable DB assertion checks | on |
| **REST Validation** | Enable/disable API assertion checks | on |
| **Log Collection** | Capture detailed logs during execution | on |

---

### Step 7: Run the Pipeline

1. Review your configuration in the Summary section
2. Click **Run Pipeline**
3. A GitLab pipeline will be created — you will see a link to view it
4. The pipeline will:
   - Spin up the test environment (Docker Compose)
   - Wait for all services to be healthy
   - Publish your event to Kafka
   - Let the consumer process it
   - Run all database assertions
   - Run all REST API assertions (if configured)
   - Generate a certification report
   - Tear down the environment
5. Check results in the **Live Pipeline** or **Execution History** pages

---

## Understanding Assertions

An assertion is a rule that checks whether something is true after the event is processed. There are three types:

### Database Assertion
**"Is this value in the database?"**

- You specify a table, column, and expected value
- The pipeline queries the database and compares
- Example: "Is the order status `COMPLETED` in the `orders` table?"

### REST API Assertion
**"Does the API return this value?"**

- You specify an endpoint, JSONPath in the response, and expected value
- The pipeline calls the API and checks the response
- Example: "Does `GET /api/v1/orders/123` return `status: COMPLETED`?"

### DB-to-REST Mapping
**"Does the database value match the API response?"**

- You specify a database column and an API response JSONPath
- The pipeline reads both and compares them directly
- No expected value needed — it checks if they match each other
- Example: "Is `orders.status` the same as the `status` field in the API response?"

### Operators

| Operator | Meaning | Example |
|----------|---------|---------|
| Equals | Exact match | `COMPLETED` |
| Contains | Value contains substring | `COMPL` |
| Regex | Regular expression match | `^COMPL.*` |
| Exists | Field is present (not null) | (any value) |
| Not Exists | Field is absent or null | (any value) |
| Greater Than | Numeric/string comparison | `100` |
| Less Than | Numeric/string comparison | `500` |
| Between | Value is within range | `100:500` |
| Null | Value is null/empty | (any value) |
| Not Null | Value is not null | (any value) |

---

## Template Expressions Reference

Use these in event templates. They are replaced with real values when the pipeline runs.

### Data Generators

| Expression | Produces | Example Output |
|-----------|----------|----------------|
| `${{UUID}}` | Random UUID v4 | `550e8400-e29b-41d4-a716-446655440000` |
| `${{RANDOMSTRING:8}}` | Random alphanumeric string | `aB3xK9mQ` |
| `${{RANDOMINT:1:100}}` | Random integer in range | `47` |
| `${{RANDOMLONG:0:999999}}` | Random long integer | `583721` |
| `${{RANDOMDOUBLE:10:5000}}` | Random float (2 decimals) | `2847.53` |
| `${{RANDOMBOOLEAN}}` | Random true/false | `true` |
| `${{RANDOMDATE}}` | Random ISO datetime | `2024-03-15T14:23:01.000Z` |

### Date/Time

| Expression | Produces | Example Output |
|-----------|----------|----------------|
| `${{NOW}}` | Current ISO timestamp | `2024-06-15T10:30:00.000Z` |
| `${{TODAY}}` | Current date only | `2024-06-15` |

### Faker Functions

Use any method from the Faker.js library:

| Expression | Produces | Example Output |
|-----------|----------|----------------|
| `${{faker.person.firstName}}` | First name | `John` |
| `${{faker.person.lastName}}` | Last name | `Doe` |
| `${{faker.internet.email}}` | Email address | `john@example.com` |
| `${{faker.phone.number}}` | Phone number | `555-0123` |
| `${{faker.location.city}}` | City name | `New York` |
| `${{faker.location.countryCode}}` | Country code | `US` |
| `${{faker.commerce.productName}}` | Product name | `Sleek Cotton Chair` |
| `${{faker.commerce.price}}` | Price | `49.99` |
| `${{faker.string.uuid}}` | UUID | `550e8400-e29b-41d4-a716-446655440000` |

### Transforms (for Assertions)

| Expression | What It Does | Example |
|-----------|--------------|---------|
| `${{LEN:value}}` | Returns string length | `5` |
| `${{ROUND:2847.53:0}}` | Rounds to decimals | `2848` |
| `${{ROUND:2847.53:2}}` | Rounds to 2 decimals | `2847.53` |
| `${{LOWER:HELLO}}` | Lowercase | `hello` |
| `${{UPPER:hello}}` | Uppercase | `HELLO` |
| `${{TRIM:  text  }}` | Trim whitespace | `text` |
| `${{EPOCH:2024-01-15T10:30:00Z}}` | Convert to epoch millis | `1705312200000` |
| `${{ISO_DATE:2024-01-15T10:30:00Z}}` | Extract date portion | `2024-01-15` |
| `${{TRUNCATE:Hello World:5}}` | Truncate to N chars | `Hello` |
| `${{REPLACE:Hello World:World:JS}}` | Replace substring | `Hello JS` |
| `${{TZ_CONVERT:2024-01-15T10:30:00Z:UTC:America/New_York}}` | Convert timezone | `2024-01-15 05:30:00` |

### References (for Assertions)

| Expression | What It Does |
|-----------|--------------|
| `${{ref:data.orderId}}` | References the value generated at `data.orderId` in the template |
| `${{ref:data.status}}` | References the value generated at `data.status` in the template |
| `${{ref:data.totalAmount}}` | References the value generated at `data.totalAmount` in the template |

> Click **Show Generated Values** in the assertions section after previewing the template to see all available references.

---

## Other Pages

### Tests
- **Tree view** (left panel) shows Squash TM test case hierarchy: folders → subfolders → test cases
- **Split pane** (right panel) shows full test case details when you click a test case
- **Folder expansion**: Click a folder arrow to expand and load its children from Squash TM
- **Test case details** include: name, reference, importance, status, nature, type, description, prerequisite, and all test steps with actions and expected results
- **Search** filters the tree by test case name or reference
- **External link**: Click "Open in Squash" to jump directly to the test case in Squash TM
- **Configuration**: Requires Squash TM URL, token, project ID, and root folder ID in Settings

### Dashboard
- **Metric cards** show total executions, success rate, failed count, and average duration
- **Time filters** (Last Day, Last 7 Days, Last 2 Weeks, Last Month, Last 3 Months, All Time) control which pipelines appear in the charts
- **Pie chart** shows passed vs failed distribution for the selected period
- **Trend chart** shows daily pass/fail counts over time
- **Top Producers / Top Events** shows which producers and events have been tested most
- **Recent Executions** table lists pipelines with links to GitLab, status badges, and search

### Live Pipeline
1. Enter a **Pipeline ID** in the input field
2. Click **Track** to start monitoring
3. The page shows pipeline status, duration, branch, and all jobs with their stages
4. Click **Logs** on any job to see its full output
5. If the pipeline is still running, it polls automatically at the configured interval
6. Use **Cancel** or **Retry** buttons to control the pipeline

### Execution History
- Lists all past pipeline runs with expandable details
- **Search** by pipeline ID, branch, or username
- **Filter** by status (Success, Failed, Running, Canceled) or branch
- Click any pipeline row to expand and see producer, event, trigger user, variables, and a link to GitLab

### Release Certification
1. Select completed pipelines using checkboxes
2. Click **Create Release** to group them into a named package
3. Enter a release name and version
4. Click **Export HTML** to download a formatted certification report
5. Reports include pass/fail summary, pipeline details, and links to GitLab

### Settings
- Configure **GitLab Base URL**, **Project ID**, **Default Branch**
- **Access Token** is configured via the `.env.local` file (not editable in the UI for security)
- **Polling Interval** — how often to check pipeline status (default: 5000ms)
- **Max Pipelines** — how many pipelines to fetch (default: 100)
- **Artifact Paths** — where to find pipeline artifacts
- **HTML Report Path** — path to the certification HTML report
- **Squash TM Base URL** — your Squash TM instance URL (e.g. `https://demo.squashtest.org/squash`)
- **Squash TM Project ID** — numeric project ID from Squash TM (e.g. `14`)
- **Squash TM Root Folder ID** — the folder ID to display in the Tests screen hierarchy (e.g. `5654`)
- **Squash TM Token** — configured via `.env.local` (not editable in UI)

---

## Setup and Configuration

### Prerequisites
- Node.js 18+
- npm
- A GitLab instance with API access

### Installation

```bash
git clone <repository-url>
cd verity-studio-minimal
npm install
```

### Configuration

Edit `.env.local` with your GitLab and Squash TM details:

```env
# GitLab
NEXT_PUBLIC_GITLAB_URL=https://gitlab.com
NEXT_PUBLIC_GITLAB_PROJECT_ID=your-project-id
NEXT_PUBLIC_GITLAB_DEFAULT_BRANCH=main
NEXT_PUBLIC_GITLAB_ACCESS_TOKEN=glpat-your-token-here
NEXT_PUBLIC_GITLAB_POLLING_INTERVAL=5000
NEXT_PUBLIC_GITLAB_MAX_PIPELINES=100

# Squash TM
NEXT_PUBLIC_SQUASH_URL=https://demo.squashtest.org/squash
NEXT_PUBLIC_SQUASH_TOKEN=your-squash-api-token
NEXT_PUBLIC_SQUASH_PROJECT_ID=14
NEXT_PUBLIC_SQUASH_ROOT_FOLDER_ID=5654
```

### Running

```bash
npm run dev      # Development server at http://localhost:3000
node proxy-server.js  # Squash TM proxy at http://localhost:3001 (needed for Tests screen)
npm run build    # Production build (static export to out/)
npm run start    # Serve the production build
```

> **Note:** The Squash TM demo server does not return CORS headers. The proxy server (`proxy-server.js`) runs on port 3001 and forwards requests to Squash TM with proper CORS headers. Both `npm run dev` and `node proxy-server.js` must be running for the Tests screen to work.

### GitLab Access Token

You need a Personal Access Token with `api` scope. To create one:

1. Go to your GitLab profile → **Access Tokens**
2. Click **Add new token**
3. Give it a name (e.g., "Verity Studio")
4. Select **api** scope
5. Set an expiration date
6. Click **Create personal access token**
7. Copy the token and paste it in `.env.local`

### Squash TM API Token

You need a personal API token from Squash TM. To create one:

1. Log in to your Squash TM instance
2. Go to **My Space** → **API Tokens**
3. Click **Create**
4. Give it a name and set permissions (at minimum: read access to test cases)
5. Copy the JWT token and paste it in `.env.local` as `NEXT_PUBLIC_SQUASH_TOKEN`

### Finding Squash TM IDs

- **Project ID**: Visible in the URL when browsing a project, or via the API: `GET /api/rest/latest/projects`
- **Root Folder ID**: Visible in the URL when browsing the test case workspace, e.g. `.../test-case-folder/5654` → folder ID is `5654`

---

## JSON Flow Schema

All flow configurations exported from Verity Studio comply with the JSON schema at `metadata/flow-schema.json`. This enables:
- **Export**: Save any flow as a portable JSON file
- **Import**: Load a previously saved flow or one shared by a teammate
- **Integration**: Automate flow creation from external tools (Squash TM, test runners, CI scripts)
- **Validation**: IDE autocompletion and validation against the schema

### Schema Version

Current version: **1.0.0** — always check `$version` before importing.

### Top-Level Structure

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `$schema` | string | No | Path to this schema file for IDE tooling |
| `$version` | string | Yes | Schema version (`"1.0.0"`) |
| `metadata` | object | Yes | Flow metadata and test tracking identifiers |
| `producer` | object | No | Kafka producer configuration (Data-In, Full Validation only) |
| `event` | object | No | Event type configuration (Data-In, Full Validation only) |
| `eventTemplate` | object | No | Raw event template with resolved values |
| `validation` | object | Yes | Assertion definitions and validation strategy |
| `pipeline` | object | No | GitLab CI/CD pipeline configuration |

### `metadata` — Flow Metadata

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `flowType` | enum | Yes | `"data-in"` \| `"full-validation"` \| `"data-out-rest"` |
| `squashTestId` | string | No | Squash TM test case ID (e.g. `"SQASH-1234"`) |
| `squashTestCase` | string | No | Test case name/description in Squash TM |
| `exportedAt` | string (ISO 8601) | No | Timestamp of when this flow was exported |
| `exportedBy` | string | No | Tool that exported this flow (default: `"Verity Studio"`) |
| `tags` | string[] | No | Custom tags for categorization |

### `producer` — Producer Configuration

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | enum | Yes | Producer ID: `"customer-producer"` \| `"order-producer"` \| `"payment-producer"` \| `"inventory-producer"` \| `"notification-producer"` |
| `name` | string | No | Human-readable producer name |
| `kafkaTopic` | string | No | Kafka topic for publishing events |

### `event` — Event Configuration

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Event identifier (e.g. `"order-placed"`, `"customer-created"`) |
| `version` | string | No | Event schema version (e.g. `"1.2.0"`) |
| `category` | enum | No | `"lifecycle"` \| `"transaction"` \| `"fulfillment"` \| `"financial"` \| `"inventory"` \| `"alert"` \| `"communication"` |

### `eventTemplate` — Event Template

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `raw` | string (JSON) | No | Raw template string with `${{...}}` expression placeholders |
| `resolvedValues` | object | No | Map of JSON paths to their resolved values from the last preview (e.g. `{"data.orderId": "abc-123"}`) |

### `validation` — Validation Configuration

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `type` | enum | Yes | `"database"` (Data-In) \| `"full"` (Full Validation) \| `"db-to-rest"` (Data-Out) |
| `assertions` | array | Yes | Array of `assertionDef` objects |

### `assertionDef` — Individual Assertion

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | Yes | Unique assertion ID |
| `type` | enum | Yes | `"database"` \| `"rest"` \| `"db-to-rest"` |
| `sourceJsonPath` | string | No | JSONPath to a field in the event template (e.g. `$.data.orderId`) |
| `table` | string | No | Database table name (e.g. `"orders"`) |
| `column` | string | No | Database column name (e.g. `"status"`) |
| `transform` | enum | No | Transform applied before comparison. See table below. |
| `operator` | enum | Yes | Comparison operator. See table below. |
| `expectedValue` | string | Yes | Expected value. Supports `${{ref:path}}` for dynamic template values. |
| `endpoint` | string | No | REST API endpoint path (REST assertions only) |
| `method` | enum | No | `"GET"` \| `"POST"` \| `"PUT"` \| `"PATCH"` \| `"DELETE"` |
| `headers` | object | No | Custom HTTP headers for the API request |
| `jsonPath` | string | No | JSONPath in the API response (REST assertions only) |
| `sqlQuery` | string | No | Custom SQL query for advanced database assertions |

#### Transform Options

| Value | Description | Example |
|-------|-------------|---------|
| `""` | No transform — direct comparison | — |
| `"LEN"` | String length | `"abc"` → `3` |
| `"ROUND:0"` | Round to 0 decimals | `2847.53` → `2848` |
| `"ROUND:2"` | Round to 2 decimals | `2847.53` → `2847.53` |
| `"LOWER"` | Lowercase | `"HELLO"` → `"hello"` |
| `"UPPER"` | Uppercase | `"hello"` → `"HELLO"` |
| `"TRIM"` | Trim whitespace | `" text "` → `"text"` |
| `"EPOCH"` | ISO date → epoch millis | `"2024-01-15T10:30:00Z"` → `1705312200000` |
| `"ISO_DATE"` | Extract date portion | `"2024-01-15T10:30:00Z"` → `"2024-01-15"` |
| `"TRUNCATE:10"` | Truncate to N chars | `"Hello World"` → `"Hello Worl"` |
| `"TZ_CONVERT:UTC:America/New_York"` | Convert timezone | UTC → Eastern |
| `"TZ_CONVERT:UTC:Europe/London"` | Convert timezone | UTC → London |
| `"TZ_CONVERT:UTC:Asia/Tokyo"` | Convert timezone | UTC → Tokyo |

#### Operator Options

| Value | Applicable To | Description |
|-------|---------------|-------------|
| `Equals` | All | Exact string/value match |
| `Contains` | All | Value contains substring |
| `Regex` | All | Regular expression match |
| `Exists` | All | Field is present and not null |
| `Not Exists` | All | Field is absent or null |
| `Greater Than` | Numeric | Left value > right value |
| `Less Than` | Numeric | Left value < right value |
| `Between` | Numeric | Value within `min:max` range |
| `Null` | DB | Value is null |
| `Not Null` | DB | Value is not null |
| `Array Length` | REST | Response array has N elements |
| `JSON Schema` | REST | Response matches a JSON schema |
| `Status Code` | REST | HTTP status code check |
| `Response Time` | REST | Response time threshold |

### `pipeline` — Pipeline Configuration

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `environment` | enum | No | `"development"` \| `"staging"` \| `"production"` (default: `"staging"`) |
| `branch` | string | No | Git branch to run on (default: `"main"`) |
| `executionName` | string | No | Human-readable label for this run |
| `timeout` | integer | No | Max duration in seconds (60–3600, default: 300) |
| `stages.producer` | boolean | No | Enable event publishing stage (default: `true`) |
| `stages.databaseValidation` | boolean | No | Enable DB assertion checks (default: `true`) |
| `stages.restValidation` | boolean | No | Enable REST API assertion checks (default: `true`) |
| `stages.logCollection` | boolean | No | Enable log collection (default: `true`) |
| `apiEndpoint` | string | No | Single API endpoint for Data-Out flow (default: `"/api/v1"`) |
| `variables` | object | No | Additional key-value pipeline variables for GitLab CI |

### Example: Data-In Flow (Exported JSON)

```json
{
  "$schema": "./flow-schema.json",
  "$version": "1.0.0",
  "metadata": {
    "flowType": "data-in",
    "squashTestId": "SQASH-1234",
    "squashTestCase": "TC-ORDER-001: Validate order creation persists correctly",
    "exportedAt": "2024-06-15T10:30:00.000Z",
    "exportedBy": "Verity Studio"
  },
  "producer": {
    "id": "order-producer",
    "name": "Order Producer",
    "kafkaTopic": "order-events"
  },
  "event": {
    "id": "order-placed",
    "version": "1.2.0",
    "category": "transaction"
  },
  "eventTemplate": {
    "raw": "{\n  \"eventId\": \"${{UUID}}\",\n  \"eventType\": \"ORDER_PLACED\",\n  \"data\": {\n    \"orderId\": \"${{UUID}}\",\n    \"totalAmount\": \"${{RANDOMDOUBLE:10:5000}}\",\n    \"status\": \"PLACED\"\n  }\n}",
    "resolvedValues": {
      "eventId": "550e8400-e29b-41d4-a716-446655440000",
      "data.orderId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "data.totalAmount": "2847.53",
      "data.status": "PLACED"
    }
  },
  "validation": {
    "type": "database",
    "assertions": [
      {
        "id": "assert-001",
        "type": "database",
        "sourceJsonPath": "$.data.orderId",
        "table": "orders",
        "column": "id",
        "transform": "",
        "operator": "Exists",
        "expectedValue": ""
      },
      {
        "id": "assert-002",
        "type": "database",
        "sourceJsonPath": "$.data.status",
        "table": "orders",
        "column": "status",
        "transform": "UPPER",
        "operator": "Equals",
        "expectedValue": "PLACED"
      }
    ]
  },
  "pipeline": {
    "environment": "staging",
    "branch": "main",
    "executionName": "order-flow-regression",
    "timeout": 300,
    "stages": {
      "producer": true,
      "databaseValidation": true,
      "restValidation": false,
      "logCollection": true
    },
    "variables": {}
  }
}
```

### Example: Data-Out Flow (Exported JSON)

```json
{
  "$schema": "./flow-schema.json",
  "$version": "1.0.0",
  "metadata": {
    "flowType": "data-out-rest",
    "squashTestId": "SQASH-5678",
    "squashTestCase": "TC-API-003: Verify order API matches database"
  },
  "validation": {
    "type": "db-to-rest",
    "assertions": [
      {
        "id": "map-001",
        "type": "db-to-rest",
        "table": "orders",
        "column": "status",
        "transform": "",
        "jsonPath": "$.data.status",
        "operator": "Equals",
        "expectedValue": ""
      },
      {
        "id": "map-002",
        "type": "db-to-rest",
        "table": "orders",
        "column": "total_amount",
        "transform": "ROUND:2",
        "jsonPath": "$.data.totalAmount",
        "operator": "Equals",
        "expectedValue": ""
      }
    ]
  },
  "pipeline": {
    "environment": "staging",
    "branch": "main",
    "timeout": 300,
    "apiEndpoint": "/api/v1/orders/{orderId}",
    "stages": {
      "producer": false,
      "databaseValidation": false,
      "restValidation": true,
      "logCollection": true
    },
    "variables": {
      "API_METHOD": "GET"
    }
  }
}
```

---

## License

Internal use only.
