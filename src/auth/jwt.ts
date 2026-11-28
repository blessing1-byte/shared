//sign token - expiration time, secret key, payload.
//verify token

import { resolve } from "node:path";
import { JwtPayload } from "./types.js";
import { config } from "dotenv";
import { AppError } from "../errors/AppError.js";
import jwt from "jsonwebtoken";

// config({ path: resolve(process.cwd(), "../../../.env") });

function extractSecret(ACCESS_SECRET: string): string {
  const accessSecret = ACCESS_SECRET;
  if (!accessSecret) {
    throw new AppError(404, "access secret was not set");
  }
  return accessSecret;
}

export function signToken(
  payload: JwtPayload,
  ACCESS_SECRET: string,
  JWT_EXPIRES_IN: string,
): string {
  const expiresIn = JWT_EXPIRES_IN;

  return jwt.sign(payload, extractSecret(ACCESS_SECRET), {
    expiresIn: expiresIn as jwt.SignOptions["expiresIn"],
  });
}

export function verifyToken(token: string, ACCESS_SECRET: string): JwtPayload {
  const allowedRoles = ["CUSTOMER", "AGENT", "ADMIN"];

  const decodeToken = jwt.verify(token, extractSecret(ACCESS_SECRET));

  //if token is not returned as an object or is null or id is not string, or role does not include any from the allowed roles
  if (
    decodeToken === null ||
    typeof decodeToken !== "object" ||
    typeof decodeToken.userId !== "string" ||
    !allowedRoles.includes(decodeToken.role)
  ) {
    throw new Error("invalid auth token");
  }

  return {
    userId: decodeToken.userId,
    role: decodeToken.role,
  };
}
