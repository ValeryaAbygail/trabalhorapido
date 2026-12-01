import { z } from "zod";
import * as taskService from "../services/task-service.js";

const fields = {
  title: z.string().trim().min(1).max(160),
  description: z.string().max(4000).nullable().optional(),
  subject: z.string().max(100).nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional(),
  parentId: z.string().uuid().nullable().optional(),
};
const createSchema = z.object(fields);
const updateSchema = z.object(fields).partial().refine((value) => Object.keys(value).length > 0, "Informe ao menos um campo.");
const idSchema = z.string().uuid();

export async function list(req, res) {
  res.json(await taskService.list(req.user.sub));
}

export async function get(req, res) {
  res.json(await taskService.get(req.user.sub, idSchema.parse(req.params.id)));
}

export async function create(req, res) {
  const task = await taskService.create(req.user.sub, createSchema.parse(req.body));
  res.status(201).json(task);
}

export async function update(req, res) {
  res.json(await taskService.update(req.user.sub, idSchema.parse(req.params.id), updateSchema.parse(req.body)));
}

export async function remove(req, res) {
  await taskService.remove(req.user.sub, idSchema.parse(req.params.id));
  res.status(204).end();
}
