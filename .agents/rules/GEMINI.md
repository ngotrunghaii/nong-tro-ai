---
trigger: always_on
---

# Nông Trợ AI - Workspace Rules

## 1. Project Identity

Project name: Nông Trợ AI

Thesis title: Thiết kế và xây dựng hệ thống web hỗ trợ quản lý canh tác cho hộ nông dân đa cây trồng.

This is a graduation thesis project. The system must be designed and implemented carefully, with clear documentation, maintainable code, and features that are practical for real farming households.

Target users are Vietnamese smallholder farmers who manage multiple crops such as:
- Cassava / mì / sắn
- Rice / lúa
- Corn / bắp
- Durian / sầu riêng
- Other similar crops

The system must focus on farming management, not general e-commerce.

---

## 2. Main Product Goal

The system helps farming households manage cultivation activities from planting to harvest.

Core goals:
- Manage cultivation areas for multiple crops.
- Record farming diary activities.
- Track farming costs.
- Use weather data to provide farming alerts.
- Use AI to support disease/pest diagnosis from images and symptoms.
- Record harvest information.
- Calculate profit or loss at the end of a crop season.
- Generate season reports.
- Provide dashboard statistics for decision support.

---

## 3. Approved Core Modules

Only implement modules related to the thesis scope:

1. Authentication and authorization
2. User profile management
3. Cultivation area management
4. Crop season management
5. Farming diary management
6. Cost tracking
7. Weather-based farming alerts
8. AI-assisted pest/disease diagnosis
9. Harvest management
10. Profit/loss calculation
11. Season report export
12. Dashboard statistics
13. Admin management for basic system data

---

## 4. Out of Scope for Version 1

Do not implement these features unless the user explicitly requests them:

- Marketplace
- Online payment
- Delivery management
- Shopping cart
- Real IoT sensor integration
- Satellite image analysis
- Mobile app
- Complex GPS map system
- Blockchain
- Advanced machine learning model training
- Social network features
- Chat between farmers and buyers

These can be mentioned as future development directions, but not implemented in the MVP.

---

## 5. Technology Stack

Use this stack unless the user explicitly changes it:

Frontend:
- ReactJS
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts

Backend:
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT authentication
- Multer for file upload

External services:
- Cloudinary for image storage
- Gemini API or OpenAI API for AI diagnosis
- OpenWeather API or WeatherAPI for weather data

Reports:
- ExcelJS for Excel export
- PDFKit or Puppeteer for PDF export

Deployment:
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

---

## 6. Documentation Rules

Always read the documentation before coding.

Important documentation files:
- docs/PRD.md
- docs/ARCHITECTURE.md
- docs/DATABASE.md
- docs/API_SPEC.md
- docs/UI_DESIGN.md
- docs/CHANGELOG.md

Before implementing a feature:
- Check whether it is included in PRD.md.
- Check whether database changes are needed.
- Check whether API_SPEC.md needs updates.
- Check whether UI_DESIGN.md contains relevant design rules.

After implementing a feature:
- Update docs/CHANGELOG.md.
- If new API endpoints are added, update docs/API_SPEC.md.
- If database schema changes, update docs/DATABASE.md.

---

## 7. Coding Rules

Always write clean, readable, maintainable code.

General:
- Do not write overly complex code.
- Do not generate unnecessary abstractions.
- Do not add unused files, unused dependencies, or unused functions.
- Keep the code easy enough for a student to explain during thesis defense.
- Prefer clear naming over short naming.
- Split large files into smaller files when needed.
- Handle loading, empty, success, and error states.

Frontend:
- Use functional React components.
- Use hooks properly.
- Keep components focused on one responsibility.
- Use Tailwind CSS consistently.
- Avoid inline styles unless necessary.
- Create reusable UI components only when there is real reuse.
- UI must be modern, clean, and easy for farmers to understand.
- Avoid overusing gradients, animations, and unnecessary effects.

Backend:
- Validate all input.
- Handle errors consistently.
- Never expose stack traces to users.
- Use services for business logic when appropriate.
- Use controllers for request/response handling.
- Use middleware for authentication and authorization.
- Never hardcode API keys or secrets.
- Use environment variables for sensitive data.

Database:
- Use clear schema names.
- Use timestamps where useful.
- Use references only when necessary.
- Avoid overcomplicated relationships.
- Design collections around real farming workflows.

---

## 8. Security Rules

Never commit sensitive information.

Never commit:
- .env
- API keys
- JWT secrets
- Database passwords
- Cloudinary secrets
- AI API keys
- Weather API keys

Always:
- Use .env.example for sample environment variables.
- Validate backend input.
- Protect private routes with authentication.
- Check user ownership before allowing update/delete actions.
- Restrict admin APIs to admin users only.

---

## 9. AI Diagnosis Rules

AI diagnosis is only a support feature.

Always show a disclaimer:
"The AI diagnosis result is for reference only and should not replace professional agricultural advice."

AI diagnosis output should include:
- Suspected issue
- Severity level
- Possible causes
- Recommended actions
- Confidence level if possible
- Safety disclaimer

Do not claim that the AI result is 100% correct.

---

## 10. Weather Alert Rules

Weather is not just a display widget. It must support farming decisions.

Weather alerts should help users decide:
- Whether to spray pesticide
- Whether to water crops
- Whether to delay fertilizing
- Whether to check for fungal disease risks
- Whether to prepare for heavy rain, strong wind, or heat

Examples:
- If rain probability is high, warn users not to spray pesticide.
- If wind speed is high, warn users to avoid spraying.
- If humidity is high and rain is frequent, warn about fungal disease risks.
- If heat is high for several days, warn about water stress.

---

## 11. Profit/Loss Rules

The system must support economic evaluation at the end of a crop season.

Profit formula:
Profit = Total Revenue - Total Cost

The system should calculate:
- Total cost
- Total revenue
- Profit or loss
- Cost by category
- Revenue by harvest
- Average selling price
- Profit rate if possible

Season reports should be exportable as Excel and/or PDF.

---

## 12. Working Rules for Agent

Before coding:
1. Restate the task.
2. List files that will be created or modified.
3. Explain the implementation approach.
4. Ask for confirmation if the task is large or ambiguous.

During coding:
- Implement one small feature at a time.
- Do not modify unrelated files.
- Do not rewrite the entire project unless explicitly requested.
- Do not change the architecture without approval.

After coding:
1. Summarize what changed.
2. Provide manual test steps.
3. Mention any risks or TODOs.
4. Suggest a Git commit message.

---

## 13. Git Rules

Use Git throughout the project.

Recommended commit style:
- docs: add PRD document
- docs: add database design
- chore: initialize project structure
- feat: add authentication module
- feat: add cultivation area management
- feat: add farming diary module
- feat: add weather alert service
- feat: add harvest profit calculation
- fix: handle invalid cost input
- refactor: simplify diary service

Avoid bad commit messages:
- update
- fix
- done
- abc
- code moi
- sua loi

Before every commit:
- Run git status.
- Review changed files.
- Do not commit .env or node_modules.