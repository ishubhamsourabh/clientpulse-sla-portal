import { Request, Response } from 'express';
import { clearAuthCookie, setAuthCookie } from '../middleware/auth';
import * as authService from '../services/auth.service';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.registerUser(req.body as RegisterInput);
  setAuthCookie(res, result.token);
  res.status(201).json({ user: result.user });
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.loginUser(req.body as LoginInput);
  setAuthCookie(res, result.token);
  res.status(200).json({ user: result.user });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  clearAuthCookie(res);
  res.status(200).json({ message: 'Logged out successfully' });
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.getCurrentUser(req.user!.userId, req.user!.organizationId);
  res.status(200).json({ user });
}

export async function listUsers(req: Request, res: Response): Promise<void> {
  const users = await authService.listOrganizationUsers(req.user!.organizationId);
  res.status(200).json({ data: users });
}
