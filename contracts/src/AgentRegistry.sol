// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { Ownable } from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentRegistry
 * @notice On-chain registry for Cnidarian AI agents with social verification
 * @dev Stores agent metadata and links to Privy-verified social accounts
 */
contract AgentRegistry is Ownable {
    // ============================================================================
    // Structs
    // ============================================================================

    struct Agent {
        string name;
        address owner;
        string metadataUri;
        uint256 createdAt;
        bool active;
    }

    struct Verification {
        string platform; // "twitter", "github", "discord", "email"
        string handle; // Username/identifier from Privy
        bytes32 proofHash; // keccak256(privyUserId, platform, handle, timestamp)
        uint256 verifiedAt;
    }

    // ============================================================================
    // State
    // ============================================================================

    uint256 private _nextAgentId = 1;

    mapping(uint256 => Agent) public agents;
    mapping(uint256 => Verification[]) public verifications;
    mapping(address => uint256[]) public ownerAgents;

    // ============================================================================
    // Events
    // ============================================================================

    event AgentRegistered(uint256 indexed agentId, address indexed owner, string name);
    event MetadataUpdated(uint256 indexed agentId, string metadataUri);
    event VerificationAdded(uint256 indexed agentId, string platform, string handle);
    event AgentDeactivated(uint256 indexed agentId);
    event AgentReactivated(uint256 indexed agentId);

    // ============================================================================
    // Errors
    // ============================================================================

    error NotOwner();
    error AgentNotActive();
    error AgentNotFound();
    error EmptyName();
    error AlreadyActive();

    // ============================================================================
    // Constructor
    // ============================================================================

    constructor() Ownable(msg.sender) {}

    // ============================================================================
    // External Functions
    // ============================================================================

    /**
     * @notice Register a new agent
     * @param name The display name for the agent
     * @param metadataUri IPFS or HTTP URI pointing to agent metadata JSON
     * @return agentId The unique ID assigned to the new agent
     */
    function registerAgent(
        string calldata name,
        string calldata metadataUri
    ) external returns (uint256 agentId) {
        if (bytes(name).length == 0) revert EmptyName();

        agentId = _nextAgentId++;

        agents[agentId] = Agent({
            name: name,
            owner: msg.sender,
            metadataUri: metadataUri,
            createdAt: block.timestamp,
            active: true
        });

        ownerAgents[msg.sender].push(agentId);

        emit AgentRegistered(agentId, msg.sender, name);
    }

    /**
     * @notice Update agent metadata URI
     * @param agentId The ID of the agent to update
     * @param metadataUri New IPFS or HTTP URI for metadata
     */
    function updateMetadata(uint256 agentId, string calldata metadataUri) external {
        _requireOwner(agentId);
        agents[agentId].metadataUri = metadataUri;
        emit MetadataUpdated(agentId, metadataUri);
    }

    /**
     * @notice Add a social verification to an agent
     * @param agentId The agent to add verification to
     * @param platform Social platform identifier (twitter, github, discord, email)
     * @param handle Username or identifier on the platform
     * @param proofHash Hash proving Privy verification: keccak256(privyUserId, platform, handle, timestamp)
     */
    function addVerification(
        uint256 agentId,
        string calldata platform,
        string calldata handle,
        bytes32 proofHash
    ) external {
        _requireOwner(agentId);

        verifications[agentId].push(
            Verification({
                platform: platform,
                handle: handle,
                proofHash: proofHash,
                verifiedAt: block.timestamp
            })
        );

        emit VerificationAdded(agentId, platform, handle);
    }

    /**
     * @notice Deactivate an agent (soft delete)
     * @param agentId The agent to deactivate
     */
    function deactivateAgent(uint256 agentId) external {
        _requireOwner(agentId);
        agents[agentId].active = false;
        emit AgentDeactivated(agentId);
    }

    /**
     * @notice Reactivate a previously deactivated agent
     * @param agentId The agent to reactivate
     */
    function reactivateAgent(uint256 agentId) external {
        if (agents[agentId].owner == address(0)) revert AgentNotFound();
        if (agents[agentId].owner != msg.sender) revert NotOwner();
        if (agents[agentId].active) revert AlreadyActive();

        agents[agentId].active = true;
        emit AgentReactivated(agentId);
    }

    // ============================================================================
    // View Functions
    // ============================================================================

    /**
     * @notice Get agent data by ID
     * @param agentId The agent ID to query
     * @return Agent struct with all agent data
     */
    function getAgent(uint256 agentId) external view returns (Agent memory) {
        if (agents[agentId].owner == address(0)) revert AgentNotFound();
        return agents[agentId];
    }

    /**
     * @notice Get all verifications for an agent
     * @param agentId The agent ID to query
     * @return Array of Verification structs
     */
    function getVerifications(uint256 agentId) external view returns (Verification[] memory) {
        return verifications[agentId];
    }

    /**
     * @notice Get verification count for an agent
     * @param agentId The agent ID to query
     * @return Number of verifications
     */
    function getVerificationCount(uint256 agentId) external view returns (uint256) {
        return verifications[agentId].length;
    }

    /**
     * @notice Get all agent IDs owned by an address
     * @param owner The address to query
     * @return Array of agent IDs
     */
    function getOwnerAgents(address owner) external view returns (uint256[] memory) {
        return ownerAgents[owner];
    }

    /**
     * @notice Get the next agent ID (useful for predicting IDs before registration)
     * @return The next agent ID that will be assigned
     */
    function getNextAgentId() external view returns (uint256) {
        return _nextAgentId;
    }

    /**
     * @notice Check if an agent exists
     * @param agentId The agent ID to check
     * @return True if agent exists
     */
    function agentExists(uint256 agentId) external view returns (bool) {
        return agents[agentId].owner != address(0);
    }

    /**
     * @notice Check if an agent is active
     * @param agentId The agent ID to check
     * @return True if agent exists and is active
     */
    function isAgentActive(uint256 agentId) external view returns (bool) {
        return agents[agentId].owner != address(0) && agents[agentId].active;
    }

    // ============================================================================
    // Internal Functions
    // ============================================================================

    /**
     * @dev Require caller to be the owner of an active agent
     */
    function _requireOwner(uint256 agentId) internal view {
        if (agents[agentId].owner == address(0)) revert AgentNotFound();
        if (agents[agentId].owner != msg.sender) revert NotOwner();
        if (!agents[agentId].active) revert AgentNotActive();
    }
}
