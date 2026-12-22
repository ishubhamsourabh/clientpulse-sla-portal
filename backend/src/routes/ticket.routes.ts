import { Router } from 'express';
import { Role } from '@prisma/client';
import * as ticketController from '../controllers/ticket.controller';
import { asyncHandler } from '../lib/asyncHandler';
import { authenticate, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createTicketSchema,
  listTicketsQuerySchema,
  ticketParamsSchema,
  updateTicketStatusSchema
} from '../validators/ticket.validator';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validate(listTicketsQuerySchema, 'query'),
  asyncHandler(ticketController.getTickets)
);
router.post('/', validate(createTicketSchema), asyncHandler(ticketController.createTicket));
router.patch(
  '/:id/status',
  requireRole(Role.ADMIN, Role.MANAGER),
  validate(ticketParamsSchema, 'params'),
  validate(updateTicketStatusSchema),
  asyncHandler(ticketController.patchTicketStatus)
);

export default router;
