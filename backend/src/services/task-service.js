import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/http-error.js";

const taskSelection = {
  id: true, title: true, description: true, subject: true, dueDate: true,
  priority: true, status: true, parentId: true, createdAt: true, updatedAt: true,
  subtasks: { select: { id: true, title: true, status: true } },
};

export async function list(ownerId) {
  return prisma.task.findMany({
    where: { ownerId, parentId: null },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    select: taskSelection,
  });
}

export async function get(ownerId, id) {
  const task = await prisma.task.findFirst({ where: { id, ownerId }, select: taskSelection });
  if (!task) throw new HttpError(404, "Tarefa não encontrada.");
  return task;
}

export async function create(ownerId, data) {
  if (data.parentId) {
    const parent = await prisma.task.findFirst({ where: { id: data.parentId, ownerId } });
    if (!parent) throw new HttpError(404, "Tarefa principal não encontrada.");
    if (parent.parentId) throw new HttpError(400, "Etapas só podem ser vinculadas a uma tarefa principal.");
    if (parent.status === "COMPLETED") throw new HttpError(409, "Não é possível adicionar pendências a uma tarefa concluída.");
  }
  return prisma.task.create({ data: { ...data, ownerId }, select: taskSelection });
}

export async function update(ownerId, id, data) {
  const existing = await prisma.task.findFirst({ where: { id, ownerId } });
  if (!existing) throw new HttpError(404, "Tarefa não encontrada.");
  if (data.parentId === id) throw new HttpError(400, "Uma tarefa não pode depender dela mesma.");
  if (data.parentId && data.parentId !== existing.parentId) {
    const parent = await prisma.task.findFirst({ where: { id: data.parentId, ownerId } });
    if (!parent) throw new HttpError(404, "Tarefa principal não encontrada.");
    if (parent.parentId) throw new HttpError(400, "Etapas só podem ser vinculadas a uma tarefa principal.");
    if (parent.status === "COMPLETED") throw new HttpError(409, "Não é possível vincular a uma tarefa concluída.");
  }
  if (data.status === "COMPLETED" && existing.status !== "COMPLETED") {
    const unfinished = await prisma.task.count({
      where: { parentId: id, ownerId, status: { not: "COMPLETED" } },
    });
    if (unfinished > 0) throw new HttpError(409, "Conclua as tarefas vinculadas antes de concluir esta tarefa.");
  }
  return prisma.task.update({ where: { id }, data, select: taskSelection });
}

export async function remove(ownerId, id) {
  const existing = await prisma.task.findFirst({ where: { id, ownerId } });
  if (!existing) throw new HttpError(404, "Tarefa não encontrada.");
  await prisma.task.delete({ where: { id } });
}
