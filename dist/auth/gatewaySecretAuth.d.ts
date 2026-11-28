import { Request, Response, NextFunction } from "express";
export declare function verifyGatewaySecret(req: Request, res: Response, next: NextFunction, GATEWAY_SECRET: unknown): void;
