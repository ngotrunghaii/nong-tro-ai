import aiDiagnosisRoutes from './aiDiagnosisRoutes.js';

// Tương thích ngược: /api/diagnoses sử dụng chung router với /api/ai-diagnosis (bao gồm rate limit và auth)
export default aiDiagnosisRoutes;
