import { Router } from 'express';
import {
  getDomains,
  getSkills,
  getRoles,
  getRoleById,
  createDomain,
  updateDomain,
  deleteDomain,
  createSkill,
  updateSkill,
  deleteSkill,
  createRole,
  updateRole,
  deleteRole
} from '../../controllers/competencyController';
import { authenticate } from '../../middleware/auth';
import { requireAdmin } from '../../middleware/rbac';
import { validateBody } from '../../middleware/validation';
import { createDomainSchema, createSkillSchema, createRoleSchema } from '@skill-setu/shared';
import { asyncHandler } from '../../utils/asyncHandler';

const router = Router();

// Public / Learner reads
router.get('/domains', asyncHandler(getDomains));
router.get('/skills', asyncHandler(getSkills));
router.get('/roles', asyncHandler(getRoles));
router.get('/roles/:id', asyncHandler(getRoleById));

// Admin operations (strictly admin only — trainers cannot manage competencies/roles)
router.post('/domains', authenticate, requireAdmin, validateBody(createDomainSchema), asyncHandler(createDomain));
router.put('/domains/:id', authenticate, requireAdmin, asyncHandler(updateDomain));
router.delete('/domains/:id', authenticate, requireAdmin, asyncHandler(deleteDomain));

router.post('/skills', authenticate, requireAdmin, validateBody(createSkillSchema), asyncHandler(createSkill));
router.put('/skills/:id', authenticate, requireAdmin, asyncHandler(updateSkill));
router.delete('/skills/:id', authenticate, requireAdmin, asyncHandler(deleteSkill));

router.post('/roles', authenticate, requireAdmin, validateBody(createRoleSchema), asyncHandler(createRole));
router.put('/roles/:id', authenticate, requireAdmin, asyncHandler(updateRole));
router.delete('/roles/:id', authenticate, requireAdmin, asyncHandler(deleteRole));

export default router;
