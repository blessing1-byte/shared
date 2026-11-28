import { Request, Response, NextFunction } from "express";
export declare function verifyGatewaySecret(req: Request, _res: Response, next: NextFunction, GATEWAY_SECRET: unknown): void;
