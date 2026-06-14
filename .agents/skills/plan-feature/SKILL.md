---
name: plan-feature
description: Use this skill when planning a new feature or module for the Nông Trợ AI graduation thesis project before writing code.
---

# Plan Feature Skill - Nông Trợ AI

## Goal

Create a clear implementation plan before coding any feature for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

This skill ensures that every feature is implemented carefully, in small steps, and stays aligned with the thesis scope.

---

## Required Context

Before planning, always read:

- .agents/rules/GEMINI.md
- docs/PRD.md
- docs/ARCHITECTURE.md
- docs/DATABASE.md
- docs/API_SPEC.md
- docs/UI_DESIGN.md
- docs/CHANGELOG.md

If any required document is empty or missing, mention it before planning.

---

## Project Scope Reminder

The system focuses on helping farming households manage:

- Cultivation areas
- Crop seasons
- Farming diary activities
- Farming costs
- Weather-based farming alerts
- AI-assisted pest/disease diagnosis
- Harvest records
- Profit/loss calculation
- Season reports
- Dashboard statistics

Do not plan features outside the approved thesis scope, such as:

- Marketplace
- Online payment
- Delivery management
- Shopping cart
- Social network
- Mobile app
- Real IoT sensor integration
- Blockchain
- Complex GPS map system

---

## Planning Principles

When planning a feature:

1. Understand the real farming use case first.
2. Keep the feature practical for Vietnamese farming households.
3. Break the feature into small, verifiable tasks.
4. Prefer simple and maintainable implementation.
5. Separate backend, frontend, database, and documentation tasks clearly.
6. Avoid implementing multiple unrelated features in one plan.
7. Make sure the feature can be explained during thesis defense.
8. Include acceptance criteria for each task.
9. Include manual test steps.
10. Include suggested Git commit points.

---

## Planning Process

Follow this process:

### Step 1: Restate the Feature

Briefly explain:

- What feature is being planned
- Why it exists
- Which user role uses it
- Which farming problem it solves

Example:

"The cultivation area management feature allows farmers to create and manage fields, gardens, or farms for different crops such as cassava, rice, corn, and durian."

---

### Step 2: Check Scope

Confirm whether the feature is:

- In scope
- Partially in scope
- Out of scope

If out of scope, stop and explain why.

---

### Step 3: Identify Data Requirements

List required data fields.

Example for cultivation area:

- name
- cropType
- areaSize
- areaUnit
- location
- startDate
- currentStage
- note
- ownerId

Mention whether database schema changes are needed.

---

### Step 4: Identify API Requirements

List required API endpoints.

For each endpoint, include:

- Method
- URL
- Purpose
- Authentication requirement
- Request body summary
- Response summary

Example:

- POST /api/cultivation-areas
- GET /api/cultivation-areas
- GET /api/cultivation-areas/:id
- PUT /api/cultivation-areas/:id
- DELETE /api/cultivation-areas/:id

---

### Step 5: Identify Frontend Requirements

List required screens, components, and UI states.

Always include:

- Loading state
- Empty state
- Error state
- Success state
- Form validation
- Mobile-friendly layout if reasonable

---

### Step 6: Break Into Tasks

Break the feature into small tasks.

Each task must include:

- Task name
- Description
- Files likely affected
- Acceptance criteria
- Verification steps
- Suggested Git commit message

Example task format:

#### Task 1: Create backend model

Description:
Create the database model for cultivation areas.

Files:
- backend/src/models/CultivationArea.js
- docs/DATABASE.md

Acceptance criteria:
- Model has required fields.
- Model references the owner user.
- Timestamps are enabled.

Verification:
- Check model compiles without syntax errors.
- Confirm docs/DATABASE.md is updated.

Suggested commit:
feat: add cultivation area model

---

## Output Format

Always return the plan using this structure:

```md
# Feature Plan: [Feature Name]

## 1. Feature Summary

## 2. Scope Check

## 3. User Role

## 4. Farming Problem Solved

## 5. Data Requirements

## 6. API Requirements

## 7. Frontend Requirements

## 8. Implementation Tasks

### Task 1: [Task Name]
- Description:
- Files:
- Acceptance criteria:
- Verification:
- Suggested commit:

### Task 2: [Task Name]
- Description:
- Files:
- Acceptance criteria:
- Verification:
- Suggested commit:

## 9. Manual Test Flow

## 10. Risks or Open Questions

## 11. Recommended Next Step