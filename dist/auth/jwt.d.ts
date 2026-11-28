import { JwtPayload } from "./types.js";
export declare function signToken(payload: JwtPayload, ACCESS_SECRET: string, JWT_EXPIRES_IN: string): string;
export declare function verifyToken(token: string, ACCESS_SECRET: string): JwtPayload;
