import { TicketPriority, TicketStatus } from '@prisma/client';
import { z } from 'zod';

export const listTicketsQuerySchema = z.object({
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  projectId: z.string().trim().min(1).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10)
});

export const createTicketSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
  projectId: z.string().trim().min(1, 'Project is required'),
  assigneeId: z.string().trim().min(1).nullable().optional()
});

export const ticketParamsSchema = z.object({
  id: z.string().trim().min(1, 'Ticket ID is required')
});

export const updateTicketStatusSchema = z.object({
  status: z.nativeEnum(TicketStatus)
});

export type ListTicketsQuery = z.infer<typeof listTicketsQuerySchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
