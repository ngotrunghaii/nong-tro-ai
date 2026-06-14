---

name: code-review
description: Use this skill when reviewing code changes for the Nông Trợ AI graduation thesis project before committing or pushing.
-----------------------------------------------------------------------------------------------------------------------------------

# Code Review Skill - Nông Trợ AI

## Goal

Review code changes carefully for the project:

"Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng"

The goal is to ensure the code is correct, secure, maintainable, aligned with documentation, and explainable during graduation thesis defense.

---

## Required Context

Before reviewing code, always read:

* .agents/rules/GEMINI.md
* docs/PRD.md
* docs/ARCHITECTURE.md
* docs/DATABASE.md
* docs/API_SPEC.md
* docs/UI_DESIGN.md
* docs/CHANGELOG.md

If relevant documentation is missing or outdated, mention it as a review finding.

---

## Review Scope

Review only the current changes or the requested feature/module.

Do not rewrite the entire project during review.

Do not introduce unrelated features.

Do not change architecture unless the review identifies a serious issue and the user approves the change.

---

## Review Axes

Review code across these axes:

1. Correctness
2. Thesis scope alignment
3. Readability
4. Architecture
5. Security
6. Data validation
7. Frontend usability
8. Error handling
9. Documentation consistency
10. Git readiness

---

## 1. Correctness Review

Check:

* Does the code match the requested feature?
* Does it solve the actual farming management problem?
* Are edge cases handled?
* Are calculations correct?
* Are API requests and responses consistent?
* Does the feature work for realistic crops such as mì/sắn, lúa, bắp, and sầu riêng?

For profit/loss features, verify:

```txt
Profit = Total Revenue - Total Cost
```

Check that:

* Cost values are numeric.
* Negative costs are not allowed.
* Revenue is calculated correctly.
* Profit/loss status is displayed clearly.

---

## 2. Thesis Scope Alignment

Check whether the change stays within the approved thesis scope.

Approved modules:

* Authentication and authorization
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

Flag as a problem if the code introduces unrelated features such as:

* Marketplace
* Online payment
* Delivery
* Shopping cart
* Social network
* Blockchain
* Real IoT sensor integration
* Complex GPS map system
* Mobile app

---

## 3. Readability Review

Check:

* Are variable and function names clear?
* Are components and files not too large?
* Is the logic easy to follow?
* Are there unnecessary abstractions?
* Are there duplicated blocks of code?
* Can a student explain this code during thesis defense?

Good code should be simple, readable, and practical.

Avoid:

* Over-engineering
* Deep nesting
* Very long functions
* Unclear names
* Unused imports
* Unused variables
* Dead code
* Magic numbers without explanation

---

## 4. Architecture Review

Check whether the code follows the project architecture.

Frontend should keep clear boundaries:

* pages for route-level screens
* components for reusable UI pieces
* services for API calls
* hooks for reusable frontend logic
* utils for helper functions

Backend should keep clear boundaries:

* models for database schemas
* routes for endpoint definitions
* controllers for request/response handling
* services for business logic when needed
* middleware for authentication and authorization
* utils for helper functions

Flag issues such as:

* Business logic directly inside routes
* Database queries scattered everywhere
* Frontend components directly hardcoding API URLs repeatedly
* Large files doing too many things
* Circular dependencies
* Architecture that conflicts with docs/ARCHITECTURE.md

---

## 5. Security Review

Check:

* Are private APIs protected by authentication?
* Are admin APIs protected by admin authorization?
* Are update/delete actions checking resource ownership?
* Are secrets kept out of source code?
* Are API keys loaded from environment variables?
* Is user input validated?
* Are uploaded files checked by type and size?
* Are raw error stack traces hidden from users?
* Are passwords hashed if authentication is implemented?
* Is JWT handled safely?

Never allow committing:

* .env
* API keys
* JWT secrets
* Database passwords
* Cloudinary secrets
* AI API keys
* Weather API keys
* node_modules

---

## 6. Data Validation Review

For backend APIs, check validation for:

* Required fields
* Correct data types
* Valid enum values
* Positive numbers for costs, area size, quantity, and price
* Valid dates
* Existing referenced resources
* User ownership
* File type and size for uploads

For farming-specific data, check:

* cropType is valid or clearly stored
* areaSize is not negative
* cost amount is not negative
* harvest quantity is not negative
* selling price is not negative
* diary activity type is valid
* diagnosis result includes disclaimer

---

## 7. Frontend Usability Review

Check every API-driven screen has:

* Loading state
* Empty state
* Error state
* Success state
* Validation messages

Check UI text:

* Uses clear Vietnamese labels
* Does not expose technical field names like ownerId, cropType, seasonId
* Is understandable for farming households
* Does not overload the screen with too much information

Check important screens:

### Cultivation area screen

Must clearly show:

* Tên khu canh tác
* Loại cây trồng
* Diện tích hoặc số cây
* Địa điểm
* Giai đoạn hiện tại

### Farming diary screen

Must clearly support:

* Tưới nước
* Bón phân
* Phun thuốc
* Làm cỏ
* Kiểm tra sâu bệnh
* Thu hoạch
* Khác

### Weather alert screen

Must provide farming recommendations, not just weather numbers.

### AI diagnosis screen

Must show disclaimer:

"Kết quả chẩn đoán từ AI chỉ mang tính tham khảo, không thay thế tư vấn từ chuyên gia nông nghiệp."

### Harvest/report screen

Must clearly show:

* Tổng chi phí
* Tổng doanh thu
* Lợi nhuận hoặc lỗ
* Xuất Excel
* Xuất PDF

---

## 8. Error Handling Review

Check:

* Backend returns consistent error response format.
* Frontend displays understandable error messages.
* Forms do not silently fail.
* API failures do not crash the page.
* Empty data states are handled.
* Invalid user input gives clear feedback.
* External service failures are handled gracefully.

External services include:

* Cloudinary
* AI API
* Weather API
* MongoDB
* Report export service

---

## 9. Documentation Review

Check whether documentation was updated.

If API changed:

* docs/API_SPEC.md must be updated.

If database model changed:

* docs/DATABASE.md must be updated.

If UI behavior changed:

* docs/UI_DESIGN.md should be updated if relevant.

If a feature was implemented:

* docs/CHANGELOG.md must be updated.

If project structure changed:

* docs/ARCHITECTURE.md should be updated.

---

## 10. Git Readiness Review

Before suggesting commit, check:

* git status is clean except intended files
* .env is not staged
* node_modules is not staged
* generated build files are not staged unless intentionally required
* commit message is meaningful
* changes are grouped logically

Suggest specific git add commands when possible.

Good examples:

```bash
git add backend/src/models/CultivationArea.js backend/src/controllers/cultivationAreaController.js docs/API_SPEC.md docs/DATABASE.md docs/CHANGELOG.md
git commit -m "feat: add cultivation area API"
git push
```

Avoid blindly suggesting `git add .` if there are unrelated or risky files.

---

## Finding Severity

Categorize findings as:

### Critical

Must fix before commit.

Examples:

* Security issue
* Data loss risk
* Authentication bypass
* Wrong profit/loss calculation
* Code does not run
* Feature is outside thesis scope

### Important

Should fix before commit if possible.

Examples:

* Missing validation
* Missing loading/error state
* Inconsistent API response
* Documentation not updated
* Large file that should be split

### Suggestion

Nice to improve but not blocking.

Examples:

* Better naming
* Minor UI improvement
* Simplify repeated logic
* Add helper function later

---

## Output Format

Always return code review results using this format:

```md
# Code Review: [Feature or Scope]

## 1. Review Summary

## 2. Critical Findings

- [ ] Finding:
  - File:
  - Why it matters:
  - Suggested fix:

## 3. Important Findings

- [ ] Finding:
  - File:
  - Why it matters:
  - Suggested fix:

## 4. Suggestions

- [ ] Finding:
  - File:
  - Why it matters:
  - Suggested fix:

## 5. Documentation Check

## 6. Security Check

## 7. Frontend Usability Check

## 8. Git Readiness

## 9. Suggested Fix Order

## 10. Suggested Git Commands

## 11. Suggested Commit Message
```

---

## Important Rules

* Do not approve code that exposes secrets.
* Do not approve code that bypasses authentication.
* Do not approve update/delete APIs without ownership checks.
* Do not approve AI diagnosis without disclaimer.
* Do not approve profit/loss logic if the formula is wrong.
* Do not approve features outside the thesis scope.
* Do not make unnecessary rewrites during review.
* Focus on practical improvements that make the thesis project stronger.

---

## Final Reminder

For this graduation thesis, code quality means:

* The system works.
* The system is secure enough for a student project.
* The system follows the documentation.
* The system solves the real farming management problem.
* The student can explain and defend the implementation.
