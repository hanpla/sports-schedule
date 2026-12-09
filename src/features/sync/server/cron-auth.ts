import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { getCronSecret } from "@/lib/env";

const BEARER_HEADER_REGEX = /^Bearer\s+(\S+)$/i;

const sha256Digest = (value: string): Buffer => {
  return createHash("sha256").update(value, "utf8").digest();
};

/**
 * Verifies the incoming Cron request `Authorization: Bearer <secret>` header
 * using constant-time SHA-256 digest comparison.
 */
export const verifyCronAuthorization = (request: Request): boolean => {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return false;
  }

  const match = BEARER_HEADER_REGEX.exec(authHeader.trim());
  const providedToken = match?.[1];
  if (!providedToken) {
    return false;
  }

  const expectedSecret = getCronSecret();
  const providedDigest = sha256Digest(providedToken);
  const expectedDigest = sha256Digest(expectedSecret);

  return timingSafeEqual(providedDigest, expectedDigest);
};
