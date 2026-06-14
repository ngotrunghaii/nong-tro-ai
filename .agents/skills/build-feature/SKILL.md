---

name: build-feature
description: Use this skill when implementing one approved feature for the Nông Trợ AI graduation thesis project.
-----------------------------------------------------------------------------------------------------------------

# Build Feature Skill - Nông Trợ AI

## Goal

Implement one approved feature at a time for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

This skill ensures that implementation is careful, scoped, maintainable, and suitable for a graduation thesis defense.

---

## Required Context

Before writing code, always read:

* .agents/rules/GEMINI.md
* docs/PRD.md
* docs/ARCHITECTURE.md
* docs/DATABASE.md
* docs/API_SPEC.md
* docs/UI_DESIGN.md
* docs/CHANGELOG.md

If a required document is empty, missing, or inconsistent with the requested feature, stop and tell the user before coding.

---

## Feature Scope Reminder

The project focuses on farming management for multi-crop households.

Approved feature areas:

* Authentication and authorization
* Cultivation area management
* Crop season management
* Farming diary management
* Farming cost tracking
* Weather-based farming alerts
* AI-assisted pest/disease diagnosis
* Harvest management
* Profit/loss calculation
* Season report export
* Dashboard statistics
* Basic admin management

Do not implement these features unless explicitly requested:

* Marketplace
* Online payment
* Delivery
* Shopping cart
* Social network
* Mobile app
* Real IoT sensor integration
* Blockchain
* Complex GPS map system
* Satellite analysis

---

## Implementation Principles

When implementing a feature:

1. Implement only one feature at a time.
2. Keep the implementation simple and explainable.
3. Do not rewrite unrelated parts of the project.
4. Do not modify architecture without approval.
5. Backend data logic should be implemented before frontend UI if the feature requires stored data.
6. Update documentation when API or database changes are introduced.
7. Handle loading, empty, success, and error states in the frontend.
8. Validate all input on the backend.
9. Protect private APIs with authentication.
10. Check resource ownership before update or delete actions.
11. Never hardcode secrets, API keys, or tokens.
12. Suggest a Git commit message after implementation.

---

## Required Workflow

### Step 1: Restate the Feature

Before coding, briefly restate:

* What feature will be implemented
* Which user role uses it
* Which farming problem it solves
* Why it is important for the thesis system

Example:

"Implement cultivation area management so farmers can manage fields, gardens, or farms for crops such as cassava, rice, corn, and durian."

---

### Step 2: Scope Check

Check whether the feature is included in the approved thesis scope.

Return one of:

* In scope
* Partially in scope
* Out of scope

If out of scope, do not code.

---

### Step 3: List Files to Create or Modify

Before coding, list all expected files.

Group them by:

* Backend files
* Frontend files
* Documentation files
* Configuration files

Example:

Backend:

* backend/src/models/CultivationArea.js
* backend/src/controllers/cultivationAreaController.js
* backend/src/routes/cultivationAreaRoutes.js

Frontend:

* frontend/src/pages/CultivationAreas.jsx
* frontend/src/components/cultivation/CultivationAreaForm.jsx

Documentation:

* docs/DATABASE.md
* docs/API_SPEC.md
* docs/CHANGELOG.md

---

### Step 4: Implement Backend First

If the feature requires database storage or API endpoints:

1. Create or update the database model.
2. Create service logic if needed.
3. Create controller functions.
4. Create routes.
5. Add validation.
6. Add authentication/authorization checks.
7. Update API documentation.

Backend rules:

* Controllers handle request and response.
* Services handle business logic when the feature is complex.
* Models define database structure.
* Routes define API endpoints.
* Middleware handles authentication and authorization.

---

### Step 5: Implement Frontend

After backend API is clear:

1. Create or update pages.
2. Create reusable components only when useful.
3. Connect API calls.
4. Add form validation.
5. Add loading state.
6. Add empty state.
7. Add error state.
8. Add success feedback.
9. Keep UI easy for farmers to understand.

Frontend rules:

* Use React functional components.
* Use Tailwind CSS consistently.
* Use clear labels in Vietnamese for user-facing UI.
* Avoid overly decorative UI.
* Prioritize clarity over visual complexity.

---

### Step 6: Update Documentation

Update documentation when needed:

* If API endpoints are added or changed, update docs/API_SPEC.md.
* If database models are added or changed, update docs/DATABASE.md.
* If UI flow changes, update docs/UI_DESIGN.md if relevant.
* Always update docs/CHANGELOG.md after implementation.

---

### Step 7: Manual Verification

After coding, provide manual test steps.

Manual test steps should include:

* How to run the backend
* How to run the frontend
* Which page or API to test
* What input to use
* Expected result
* Error cases to check

Example:

1. Start backend with npm run dev.
2. Start frontend with npm run dev.
3. Login as a farmer.
4. Open the cultivation area page.
5. Create a new area with crop type "Sầu riêng".
6. Confirm the area appears in the list.
7. Try submitting an empty form and confirm validation appears.

---

## Output Format

Always return implementation results using this format:

```md
# Feature Implementation: [Feature Name]

## 1. Feature Summary

## 2. Scope Check

## 3. Files Created or Modified

### Backend
- ...

### Frontend
- ...

### Documentation
- ...

## 4. Implementation Notes

## 5. Manual Test Steps

## 6. Risks or TODOs

## 7. Suggested Git Commands

## 8. Suggested Commit Message
```

---

## Git Rules

After implementing a feature, suggest Git commands.

Use this pattern:

```bash
git status
git add [specific files]
git commit -m "feat: add [feature name]"
git push
```

Prefer specific git add commands when possible instead of always using git add ..

Good commit examples:

* feat: add cultivation area management
* feat: add farming diary module
* feat: add cost tracking module
* feat: add weather alert service
* feat: add AI diagnosis feature
* feat: add harvest profit calculation
* docs: update API spec for cultivation areas
* fix: handle invalid cost input

Bad commit examples:

* update
* fix
* done
* code
* abc

---

## Important Safety Rules

Stop and ask the user before continuing if:

* The requested feature is not in the thesis scope.
* The requirement is unclear.
* The feature requires changing the architecture.
* The feature requires deleting existing code.
* The feature touches authentication, authorization, secrets, or database migrations.
* The feature could make the project harder to explain during thesis defense.

---

## Final Reminder

This is a graduation thesis project.

The goal is not only to make the system run, but also to make the system understandable, defendable, and maintainable.
