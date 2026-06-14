---
name: write-docs
description: Use this skill when creating or updating documentation for the Nông Trợ AI graduation thesis project.
---

# Write Docs Skill - Nông Trợ AI

## Goal

Create clear, structured, thesis-quality documentation for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

Documentation must help both:
- Human developers understand the project
- AI coding agents implement the system without going off-scope

---

## Required Context

Before writing or updating documentation, always read:

- .agents/rules/GEMINI.md
- docs/PRD.md
- docs/ARCHITECTURE.md
- docs/DATABASE.md
- docs/API_SPEC.md
- docs/UI_DESIGN.md
- docs/CHANGELOG.md

If a document is empty, create it carefully based on the thesis scope.

---

## Documentation Principles

Always write documentation with these principles:

1. Clear and practical
2. Suitable for a graduation thesis
3. Focused on farming household use cases
4. Easy for a student to explain during thesis defense
5. Structured with headings and bullet points
6. No unnecessary enterprise complexity
7. No features outside the approved project scope

---

## Project Scope Reminder

The system focuses on:

- Multi-crop cultivation management
- Farming diary
- Farming costs
- Weather-based farming alerts
- AI-assisted pest/disease diagnosis
- Harvest management
- Profit/loss calculation
- Final season reports
- Dashboard statistics

Do not turn the project into:
- Marketplace
- E-commerce platform
- Delivery system
- Social network
- IoT platform
- Mobile app

---

## Recommended Documents

### PRD.md

Must include:

- Project overview
- Problem statement
- Target users
- Goals
- Core features
- Out-of-scope features
- User roles
- Main user flows
- Success criteria

### ARCHITECTURE.md

Must include:

- System overview
- Frontend architecture
- Backend architecture
- Database architecture
- External service integrations
- Folder structure
- Data flow

### DATABASE.md

Must include:

- Collections
- Fields
- Relationships
- Index suggestions if needed
- Explanation of why each collection exists

### API_SPEC.md

Must include:

- Endpoint
- Method
- Purpose
- Request body
- Response format
- Authentication requirement
- Error cases

### UI_DESIGN.md

Must include:

- Design style
- Color direction
- Layout rules
- Component rules
- Dashboard design direction
- Accessibility notes for farmers

### CHANGELOG.md

Must record:

- Date
- Change summary
- Files or modules affected
- Notes or known issues

---

## Output Format

When asked to write documentation, return:

1. File name
2. Purpose of the document
3. Full markdown content
4. Notes about what should be updated later

---

## Important Rules

- Never invent unnecessary features.
- Never remove core farming features.
- Always keep language formal enough for thesis documentation.
- Prefer Vietnamese for thesis-facing content.
- Use English only for code-related names, file names, variables, and technical conventions.
- When unsure, ask before changing project scope.