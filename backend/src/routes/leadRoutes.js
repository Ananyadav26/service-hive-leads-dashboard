"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const leadController_1 = require("../controllers/leadController");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
// Apply protect middleware to all routes
router.use(authMiddleware_1.protect);
router.route('/export/csv')
    .get(leadController_1.exportLeadsCSV);
router.route('/')
    .get(leadController_1.getLeads)
    .post(leadController_1.createLead);
router.route('/:id')
    .get(leadController_1.getLead)
    .put(leadController_1.updateLead)
    .delete(leadController_1.deleteLead);
exports.default = router;
//# sourceMappingURL=leadRoutes.js.map