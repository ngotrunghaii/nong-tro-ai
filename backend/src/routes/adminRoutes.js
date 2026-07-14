import express from 'express';
import { protect, authorizeAdmin } from '../middleware/authMiddleware.js';
import { successResponse } from '../utils/apiResponse.js';

import { 
  getDashboardStats, 
  getUsers, 
  getUserDetails, 
  updateUserStatus,
  getCultivationAreas,
  getCultivationAreaDetails,
  getActivities,
  getActivityDetails
} from '../controllers/adminController.js';

const router = express.Router();

router.get('/dashboard', protect, authorizeAdmin, getDashboardStats);
router.get('/health', protect, authorizeAdmin, (req, res) => {
  return successResponse(res, 'Admin API hoạt động', {}, 200);
});

router.get('/users', protect, authorizeAdmin, getUsers);
router.get('/users/:id', protect, authorizeAdmin, getUserDetails);
router.patch('/users/:id/status', protect, authorizeAdmin, updateUserStatus);

router.get('/cultivation-areas', protect, authorizeAdmin, getCultivationAreas);
router.get('/cultivation-areas/:id', protect, authorizeAdmin, getCultivationAreaDetails);

// Activity Logs
router.get('/activities', protect, authorizeAdmin, getActivities);
router.get('/activities/:id', protect, authorizeAdmin, getActivityDetails);

export default router;
