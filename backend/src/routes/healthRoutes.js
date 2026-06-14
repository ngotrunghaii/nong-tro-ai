import express from 'express';
import { successResponse } from '../utils/apiResponse.js';

const router = express.Router();

router.get('/', (req, res) => {
  const data = {
    status: 'ok',
    timestamp: new Date().toISOString()
  };
  return successResponse(res, 'Nong Tro AI API is running.', data, 200);
});

export default router;
