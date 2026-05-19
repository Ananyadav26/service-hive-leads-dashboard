import { Router } from 'express';
import { 
    createLead, 
    getLeads, 
    getLead, 
    updateLead, 
    deleteLead, 
    exportLeadsCSV 
} from '../controllers/leadController';
import { protect, authorize } from '../middlewares/authMiddleware';

const router = Router();

// Apply protect middleware to all routes
router.use(protect);

router.route('/export/csv')
    .get(exportLeadsCSV);

router.route('/')
    .get(getLeads)
    .post(createLead);

router.route('/:id')
    .get(getLead)
    .put(updateLead)
    .delete(deleteLead);

export default router;
