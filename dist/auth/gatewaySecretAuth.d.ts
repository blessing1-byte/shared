import { Request, Response, NextFunction } from "express";
export declare function verifyGatewaySecret(GATEWAY_SECRET: string): (req: Request, res: Response, next: NextFunction) => void;
