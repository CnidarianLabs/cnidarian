/**
 * @cnidarian/auth
 *
 * Web3 authentication and agent registry hooks for Cnidarian.
 *
 * This package provides Wagmi v2 hooks for interacting with the
 * AgentRegistry smart contract on Base (Sepolia testnet and mainnet).
 *
 * @example
 * ```tsx
 * import {
 *   useRegisterAgent,
 *   useMyAgents,
 *   useAgentData,
 *   useAddVerification,
 * } from '@cnidarian/auth';
 *
 * function MyComponent() {
 *   const { register, isPending } = useRegisterAgent();
 *   const { agents } = useMyAgents();
 *   const { agent } = useAgentData(agents?.[0]);
 *   const { addVerification } = useAddVerification();
 *
 *   // ... your component logic
 * }
 * ```
 */

// ABI
export { AgentRegistryABI } from './abi/AgentRegistry.js';

// Base hooks
export {
  useAgentRegistry,
  useNextAgentId,
  useAgentExists,
  useIsAgentActive,
  REGISTRY_ADDRESS,
  type UseAgentRegistryConfig,
} from './hooks/useAgentRegistry.js';

// Register agent
export { useRegisterAgent, type UseRegisterAgentReturn } from './hooks/useRegisterAgent.js';

// Read agent data
export {
  useAgentData,
  useAgentVerifications,
  useVerificationCount,
  type Agent,
  type Verification,
} from './hooks/useAgentData.js';

// Read user's agents
export { useMyAgents, useHasAgents } from './hooks/useMyAgents.js';

// Add verification
export {
  useAddVerification,
  generateProofHash,
  VERIFICATION_PLATFORMS,
  type UseAddVerificationReturn,
  type VerificationPlatform,
} from './hooks/useAddVerification.js';

// Agent actions (update, deactivate, reactivate)
export {
  useUpdateMetadata,
  useDeactivateAgent,
  useReactivateAgent,
} from './hooks/useAgentActions.js';
