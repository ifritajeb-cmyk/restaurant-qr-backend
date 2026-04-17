import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types';
import * as authService from '../services/auth.service';

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(6),
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await authService.login(email, password);
  res.json(result);
});

export const me = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  // JWT is stateless — client discards token.
  // Add token to a Redis blocklist here if needed in the future.
  res.json({ message: 'Logged out' });
});
