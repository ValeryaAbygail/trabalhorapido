import { Prisma } from "../generated/prisma/index.js";
import { HttpError } from "../utils/http-error.js";

export function errorHandler(error, _req, res, _next) {
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ message: "O corpo da requisição contém JSON inválido." });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return res.status(409).json({ message: "Já existe um registro com esses dados." });
  }
  if (error.name === "ZodError") {
    return res.status(400).json({ message: "Dados inválidos.", errors: error.issues });
  }
  console.error(error);
  return res.status(500).json({ message: "Erro interno do servidor." });
}
