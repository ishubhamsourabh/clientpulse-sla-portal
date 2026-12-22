import { Request, Response } from 'express';
import * as ticketService from '../services/ticket.service';
import {
  CreateTicketInput,
  ListTicketsQuery,
  UpdateTicketStatusInput
} from '../validators/ticket.validator';

export async function getTickets(req: Request, res: Response): Promise<void> {
  const result = await ticketService.listTickets(
    req.user!.organizationId,
    req.query as unknown as ListTicketsQuery
  );
  res.status(200).json(result);
}

export async function createTicket(req: Request, res: Response): Promise<void> {
  const ticket = await ticketService.createTicket(req.user!, req.body as CreateTicketInput);
  res.status(201).json({ data: ticket });
}

export async function patchTicketStatus(req: Request, res: Response): Promise<void> {
  const ticket = await ticketService.updateTicketStatus(
    req.user!,
    req.params.id,
    req.body as UpdateTicketStatusInput
  );
  res.status(200).json({ data: ticket });
}
