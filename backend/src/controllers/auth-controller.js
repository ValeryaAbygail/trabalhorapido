import { z } from "zod";
import * as authService from "../services/auth-service.js";

const credentials = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres.").max(72),
});
const registration = credentials.extend({ name: z.string().trim().min(2).max(100) });

export async function register(req, res) {
  const data = registration.parse(req.body);
  res.status(201).json(await authService.register(data));
}

export async function login(req, res) {
  const data = credentials.parse(req.body);
  res.json(await authService.login(data));
}
