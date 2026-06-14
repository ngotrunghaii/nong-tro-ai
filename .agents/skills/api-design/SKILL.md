---

name: api-design
description: Use this skill when designing or updating API endpoints for the Nông Trợ AI graduation thesis project.
-------------------------------------------------------------------------------------------------------------------

# API Design Skill - Nông Trợ AI

## Goal

Design clear, consistent, secure, and thesis-quality APIs for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

This skill ensures that frontend, backend, database, and documentation stay aligned before implementation.

---

## Required Context

Before designing or modifying APIs, always read:

* .agents/rules/GEMINI.md
* docs/PRD.md
* docs/ARCHITECTURE.md
* docs/DATABASE.md
* docs/API_SPEC.md
* docs/CHANGELOG.md

If any document is empty, missing, or inconsistent, mention it before designing the API.

---

## Project Scope Reminder

Only design APIs related to approved thesis modules:

* Authentication and authorization
* User profile management
* Cultivation area management
* Crop season management
* Farming diary management
* Cost tracking
* Weather-based farming alerts
* AI-assisted pest/disease diagnosis
* Harvest management
* Profit/loss calculation
* Season report export
* Dashboard statistics
* Basic admin management

Do not design APIs for these features unless explicitly requested:

* Marketplace
* Online payment
* Delivery
* Shopping cart
* Social network
* Mobile app
* Blockchain
* Complex GPS map system
* Real IoT sensor integration

---

## API Design Principles

Follow these principles:

1. Design APIs before implementing backend code.
2. Keep endpoint names clear and RESTful.
3. Use plural nouns for resources.
4. Keep request and response structures consistent.
5. Validate all input on the backend.
6. Protect private endpoints with authentication.
7. Check resource ownership for update and delete operations.
8. Restrict admin endpoints to admin users.
9. Avoid exposing sensitive fields.
10. Use pagination for list endpoints when the data can grow.
11. Use consistent error response format.
12. Update docs/API_SPEC.md whenever API changes.

---

## Naming Conventions

Use these naming conventions:

### REST endpoint style

Good:

* POST /api/auth/register
* POST /api/auth/login
* GET /api/cultivation-areas
* POST /api/cultivation-areas
* GET /api/cultivation-areas/:id
* PUT /api/cultivation-areas/:id
* DELETE /api/cultivation-areas/:id

Avoid:

* POST /api/createFarm
* GET /api/getAllFarms
* POST /api/deleteArea
* GET /api/data

### Field naming

Use camelCase in JSON:

Good:

```json
{
  "cropType": "durian",
  "areaSize": 1.5,
  "areaUnit": "hectare",
  "startDate": "2026-06-01"
}
```

Avoid:

```json
{
  "crop_type": "durian",
  "area_size": 1.5
}
```

---

## Standard Response Format

Use a consistent response format.

### Success response

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {}
}
```

### List response with pagination

```json
{
  "success": true,
  "message": "Data fetched successfully.",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 35,
    "totalPages": 4
  }
}
```

### Error response

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": [
    {
      "field": "name",
      "message": "Name is required."
    }
  ]
}
```

Do not expose raw stack traces to the client.

---

## Authentication and Authorization Rules

Use JWT authentication for private APIs.

### Public APIs

Public APIs may include:

* POST /api/auth/register
* POST /api/auth/login
* GET /api/health

### Farmer/User APIs

User APIs must require authentication.

Examples:

* GET /api/cultivation-areas
* POST /api/farming-diaries
* POST /api/diagnoses
* GET /api/reports/season/:seasonId

### Admin APIs

Admin APIs must require admin role.

Examples:

* GET /api/admin/users
* PUT /api/admin/users/:id/status
* GET /api/admin/statistics

### Ownership rule

For user-owned resources:

* A farmer can only view, update, or delete their own data.
* Backend must check ownerId before update/delete.
* Never trust ownerId sent from frontend if it can be derived from JWT.

---

## Validation Rules

Every create/update endpoint must validate input.

Validation should check:

* Required fields
* Correct data type
* Valid enum values
* Positive numbers for cost, area, quantity, price
* Valid dates
* File type and file size for uploads
* Resource existence
* User ownership

Example validation for cost:

* amount is required
* amount must be a number
* amount must be greater than or equal to 0
* category must be one of the approved cost categories

---

## API Design Process

### Step 1: Identify the Feature

Explain:

* Feature name
* User role
* Farming problem solved
* Data involved
* Whether the API is public, authenticated, or admin-only

---

### Step 2: Define Resources

Identify the main resources.

Examples:

* User
* CultivationArea
* CropSeason
* FarmingDiary
* FarmingCost
* WeatherAlert
* Diagnosis
* Harvest
* SeasonReport

---

### Step 3: Define Endpoints

For each endpoint, define:

* Method
* URL
* Purpose
* Authentication
* Role requirement
* Request params
* Request query
* Request body
* Response body
* Error cases

---

### Step 4: Define Business Rules

Describe rules such as:

* A cultivation area belongs to one user.
* A crop season belongs to one cultivation area.
* A farming diary belongs to one crop season.
* A cost record belongs to one crop season.
* Profit is calculated from total revenue minus total cost.
* AI diagnosis result is only for reference.
* Weather alert recommendations depend on weather conditions and crop type.

---

### Step 5: Update Documentation

After designing the API:

* Update docs/API_SPEC.md.
* Update docs/DATABASE.md if new models or fields are needed.
* Update docs/CHANGELOG.md with the API design change.

---

## Output Format

When designing APIs, always return:

```md
# API Design: [Feature Name]

## 1. Feature Summary

## 2. User Role and Permission

## 3. Related Database Models

## 4. Endpoint List

### Endpoint 1: [METHOD] [URL]

Purpose:

Authentication:

Role:

Request Params:

Request Query:

Request Body:

Response:

Error Cases:

Business Rules:

## 5. Standard Validation Rules

## 6. Documentation Updates Needed

## 7. Manual API Test Plan

## 8. Suggested Git Commit Message
```

---

## Manual API Test Plan

For each API design, include simple manual testing steps.

Example:

1. Login as a farmer and get JWT token.
2. Send POST request to create a cultivation area.
3. Send GET request to list cultivation areas.
4. Send PUT request to update the area.
5. Send DELETE request to delete the area.
6. Try accessing the API without token and confirm it returns 401.
7. Try updating another user's data and confirm it returns 403.

---

## Suggested Commit Messages

Use commit messages such as:

* docs: add API design for cultivation areas
* docs: update API spec for farming diary
* docs: add API contract for harvest reports
* feat: add cultivation area API
* feat: add farming diary API
* fix: handle invalid API input

Avoid:

* update
* api
* done
* fix
* abc

---

## Important Safety Rules

Stop and ask the user before continuing if:

* The API changes authentication behavior.
* The API changes user roles or permissions.
* The API deletes or migrates existing data.
* The API requires secrets or external service credentials.
* The API introduces a feature outside the thesis scope.
* The API design conflicts with docs/DATABASE.md or docs/PRD.md.

---

## Final Reminder

A good API contract helps the frontend, backend, database, documentation, and thesis report stay consistent.

Do not code the API until the design is clear.
