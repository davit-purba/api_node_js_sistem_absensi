import express from 'express';
import {
    createBranch,
    deleteBranch,
    getBranchById,
    getBranchByUserId,
    getBranches,
    updateBranch
} from '../controllers/branch.controller.js';
const router = express.Router();

router.get('/', getBranches);
router.get('/:id', getBranchById);
router.get('/user/:userId', getBranchByUserId);

router.post('/', createBranch);
router.put('/:id', updateBranch);
router.delete('/:id', deleteBranch);

export default router;