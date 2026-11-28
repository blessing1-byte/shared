import { Request, Response, NextFunction } from "express";

export function verifyGatewaySecret(GATEWAY_SECRET: string) {
  return function (req: Request, res: Response, next: NextFunction) {
    const expectedSecret = GATEWAY_SECRET;
    if (!expectedSecret) {
      return next(new Error("gateway secret was not set"));
    }

    const incomingSecret = req.header("x-gateway-secret");
    if (!incomingSecret || incomingSecret !== expectedSecret) {
      return next(new Error("forbidden"));
    }
    next();
  };
}
