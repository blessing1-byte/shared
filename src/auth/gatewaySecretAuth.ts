// import { config } from "dotenv";
// import { resolve } from "node:path";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";
// config({ path: resolve(process.cwd(), "../../../../.env") });

export function verifyGatewaySecret(
  req: Request,
  _res: Response,
  next: NextFunction,
  GATEWAY_SECRET: unknown,
) {
  const expectedSecret = GATEWAY_SECRET;
  if (!expectedSecret) {
    return next(new Error("gateway secret was not set"));
  }

  const incomingSecret = req.header("x-gateway-secret");
  if (!incomingSecret || incomingSecret !== expectedSecret) {
    return next(new Error("forbidden"));
  }
  next();
}
