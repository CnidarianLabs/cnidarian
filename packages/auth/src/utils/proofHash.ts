/**
 * Proof hash utilities for verification
 */
import { keccak256, encodePacked } from 'viem';

/**
 * Generate a proof hash from Privy user data
 *
 * The proof hash combines the Privy user ID, platform, handle, and timestamp
 * to create a unique on-chain proof of the verification.
 *
 * @param privyUserId - The Privy user ID
 * @param platform - The social platform (twitter, github, discord, email)
 * @param handle - The username/handle on the platform
 * @param timestamp - Optional timestamp (defaults to current time)
 */
export function generateProofHash(
  privyUserId: string,
  platform: string,
  handle: string,
  timestamp?: bigint
): `0x${string}` {
  const ts = timestamp ?? BigInt(Date.now());
  return keccak256(
    encodePacked(['string', 'string', 'string', 'uint256'], [privyUserId, platform, handle, ts])
  );
}

/**
 * Supported verification platforms
 */
export const VERIFICATION_PLATFORMS = {
  TWITTER: 'twitter',
  GITHUB: 'github',
  DISCORD: 'discord',
  EMAIL: 'email',
} as const;

export type VerificationPlatform = (typeof VERIFICATION_PLATFORMS)[keyof typeof VERIFICATION_PLATFORMS];
