// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { Test, console } from "forge-std/Test.sol";
import { AgentRegistry } from "../src/AgentRegistry.sol";

contract AgentRegistryTest is Test {
    AgentRegistry public registry;
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");
    address public charlie = makeAddr("charlie");

    // Events for testing
    event AgentRegistered(uint256 indexed agentId, address indexed owner, string name);
    event MetadataUpdated(uint256 indexed agentId, string metadataUri);
    event VerificationAdded(uint256 indexed agentId, string platform, string handle);
    event AgentDeactivated(uint256 indexed agentId);
    event AgentReactivated(uint256 indexed agentId);

    function setUp() public {
        registry = new AgentRegistry();
    }

    // ============================================================================
    // Register Agent Tests
    // ============================================================================

    function test_RegisterAgent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        assertEq(agentId, 1);

        AgentRegistry.Agent memory agent = registry.getAgent(agentId);
        assertEq(agent.name, "TestAgent");
        assertEq(agent.owner, alice);
        assertEq(agent.metadataUri, "ipfs://metadata");
        assertTrue(agent.active);
        assertEq(agent.createdAt, block.timestamp);
    }

    function test_RegisterAgent_EmitsEvent() public {
        vm.prank(alice);
        vm.expectEmit(true, true, false, true);
        emit AgentRegistered(1, alice, "TestAgent");
        registry.registerAgent("TestAgent", "ipfs://metadata");
    }

    function test_RegisterAgent_IncrementsId() public {
        vm.startPrank(alice);
        uint256 id1 = registry.registerAgent("Agent1", "ipfs://1");
        uint256 id2 = registry.registerAgent("Agent2", "ipfs://2");
        uint256 id3 = registry.registerAgent("Agent3", "ipfs://3");
        vm.stopPrank();

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(id3, 3);
    }

    function test_RegisterAgent_RevertsOnEmptyName() public {
        vm.prank(alice);
        vm.expectRevert(AgentRegistry.EmptyName.selector);
        registry.registerAgent("", "ipfs://metadata");
    }

    function test_RegisterAgent_AllowsEmptyMetadata() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "");

        AgentRegistry.Agent memory agent = registry.getAgent(agentId);
        assertEq(agent.metadataUri, "");
    }

    // ============================================================================
    // Update Metadata Tests
    // ============================================================================

    function test_UpdateMetadata() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://old");

        vm.prank(alice);
        registry.updateMetadata(agentId, "ipfs://new");

        assertEq(registry.getAgent(agentId).metadataUri, "ipfs://new");
    }

    function test_UpdateMetadata_EmitsEvent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://old");

        vm.prank(alice);
        vm.expectEmit(true, false, false, true);
        emit MetadataUpdated(agentId, "ipfs://new");
        registry.updateMetadata(agentId, "ipfs://new");
    }

    function test_UpdateMetadata_RevertIfNotOwner() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://old");

        vm.prank(bob);
        vm.expectRevert(AgentRegistry.NotOwner.selector);
        registry.updateMetadata(agentId, "ipfs://new");
    }

    function test_UpdateMetadata_RevertIfNotFound() public {
        vm.prank(alice);
        vm.expectRevert(AgentRegistry.AgentNotFound.selector);
        registry.updateMetadata(999, "ipfs://new");
    }

    function test_UpdateMetadata_RevertIfDeactivated() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://old");

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        vm.prank(alice);
        vm.expectRevert(AgentRegistry.AgentNotActive.selector);
        registry.updateMetadata(agentId, "ipfs://new");
    }

    // ============================================================================
    // Add Verification Tests
    // ============================================================================

    function test_AddVerification() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        bytes32 proofHash = keccak256("proof");
        vm.prank(alice);
        registry.addVerification(agentId, "twitter", "alice_dev", proofHash);

        AgentRegistry.Verification[] memory verifs = registry.getVerifications(agentId);
        assertEq(verifs.length, 1);
        assertEq(verifs[0].platform, "twitter");
        assertEq(verifs[0].handle, "alice_dev");
        assertEq(verifs[0].proofHash, proofHash);
        assertEq(verifs[0].verifiedAt, block.timestamp);
    }

    function test_AddVerification_EmitsEvent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        vm.expectEmit(true, false, false, true);
        emit VerificationAdded(agentId, "github", "alice");
        registry.addVerification(agentId, "github", "alice", bytes32(0));
    }

    function test_AddVerification_Multiple() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.startPrank(alice);
        registry.addVerification(agentId, "twitter", "alice_tw", keccak256("tw"));
        registry.addVerification(agentId, "github", "alice_gh", keccak256("gh"));
        registry.addVerification(agentId, "discord", "alice#1234", keccak256("dc"));
        registry.addVerification(agentId, "email", "alice@example.com", keccak256("em"));
        vm.stopPrank();

        assertEq(registry.getVerificationCount(agentId), 4);
    }

    function test_AddVerification_RevertIfNotOwner() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(bob);
        vm.expectRevert(AgentRegistry.NotOwner.selector);
        registry.addVerification(agentId, "twitter", "bob_dev", bytes32(0));
    }

    // ============================================================================
    // Deactivate/Reactivate Tests
    // ============================================================================

    function test_DeactivateAgent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        assertFalse(registry.getAgent(agentId).active);
        assertFalse(registry.isAgentActive(agentId));
    }

    function test_DeactivateAgent_EmitsEvent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        vm.expectEmit(true, false, false, false);
        emit AgentDeactivated(agentId);
        registry.deactivateAgent(agentId);
    }

    function test_DeactivateAgent_RevertIfNotOwner() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(bob);
        vm.expectRevert(AgentRegistry.NotOwner.selector);
        registry.deactivateAgent(agentId);
    }

    function test_ReactivateAgent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        vm.prank(alice);
        registry.reactivateAgent(agentId);

        assertTrue(registry.getAgent(agentId).active);
        assertTrue(registry.isAgentActive(agentId));
    }

    function test_ReactivateAgent_EmitsEvent() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        vm.prank(alice);
        vm.expectEmit(true, false, false, false);
        emit AgentReactivated(agentId);
        registry.reactivateAgent(agentId);
    }

    function test_ReactivateAgent_RevertIfAlreadyActive() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        vm.expectRevert(AgentRegistry.AlreadyActive.selector);
        registry.reactivateAgent(agentId);
    }

    function test_ReactivateAgent_RevertIfNotOwner() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "ipfs://metadata");

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        vm.prank(bob);
        vm.expectRevert(AgentRegistry.NotOwner.selector);
        registry.reactivateAgent(agentId);
    }

    // ============================================================================
    // View Function Tests
    // ============================================================================

    function test_GetOwnerAgents() public {
        vm.startPrank(alice);
        registry.registerAgent("Agent1", "ipfs://1");
        registry.registerAgent("Agent2", "ipfs://2");
        vm.stopPrank();

        vm.prank(bob);
        registry.registerAgent("Agent3", "ipfs://3");

        uint256[] memory aliceAgents = registry.getOwnerAgents(alice);
        assertEq(aliceAgents.length, 2);
        assertEq(aliceAgents[0], 1);
        assertEq(aliceAgents[1], 2);

        uint256[] memory bobAgents = registry.getOwnerAgents(bob);
        assertEq(bobAgents.length, 1);
        assertEq(bobAgents[0], 3);
    }

    function test_GetNextAgentId() public {
        assertEq(registry.getNextAgentId(), 1);

        vm.prank(alice);
        registry.registerAgent("Agent1", "");

        assertEq(registry.getNextAgentId(), 2);
    }

    function test_AgentExists() public {
        assertFalse(registry.agentExists(1));

        vm.prank(alice);
        registry.registerAgent("Agent1", "");

        assertTrue(registry.agentExists(1));
        assertFalse(registry.agentExists(2));
    }

    function test_IsAgentActive() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("Agent1", "");

        assertTrue(registry.isAgentActive(agentId));
        assertFalse(registry.isAgentActive(999)); // Non-existent

        vm.prank(alice);
        registry.deactivateAgent(agentId);

        assertFalse(registry.isAgentActive(agentId));
    }

    function test_GetAgent_RevertIfNotFound() public {
        vm.expectRevert(AgentRegistry.AgentNotFound.selector);
        registry.getAgent(999);
    }

    // ============================================================================
    // Fuzz Tests
    // ============================================================================

    function testFuzz_RegisterAgent(string memory name, string memory uri) public {
        vm.assume(bytes(name).length > 0);
        vm.assume(bytes(name).length < 1000); // Reasonable limit
        vm.assume(bytes(uri).length < 2000);

        vm.prank(alice);
        uint256 agentId = registry.registerAgent(name, uri);

        AgentRegistry.Agent memory agent = registry.getAgent(agentId);
        assertEq(agent.name, name);
        assertEq(agent.metadataUri, uri);
    }

    function testFuzz_AddVerification(
        string memory platform,
        string memory handle,
        bytes32 proofHash
    ) public {
        vm.assume(bytes(platform).length > 0 && bytes(platform).length < 100);
        vm.assume(bytes(handle).length > 0 && bytes(handle).length < 200);

        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "");

        vm.prank(alice);
        registry.addVerification(agentId, platform, handle, proofHash);

        AgentRegistry.Verification[] memory verifs = registry.getVerifications(agentId);
        assertEq(verifs[0].platform, platform);
        assertEq(verifs[0].handle, handle);
        assertEq(verifs[0].proofHash, proofHash);
    }

    function testFuzz_MultipleOwners(uint8 numOwners) public {
        vm.assume(numOwners > 0 && numOwners <= 50);

        for (uint256 i = 0; i < numOwners; i++) {
            address owner = address(uint160(i + 100));
            vm.prank(owner);
            uint256 agentId = registry.registerAgent(
                string(abi.encodePacked("Agent", vm.toString(i))),
                ""
            );

            assertEq(registry.getAgent(agentId).owner, owner);
        }
    }

    // ============================================================================
    // Gas Optimization Tests
    // ============================================================================

    function test_Gas_RegisterAgent() public {
        vm.prank(alice);
        uint256 gasBefore = gasleft();
        registry.registerAgent("TestAgent", "ipfs://QmTest123");
        uint256 gasUsed = gasBefore - gasleft();

        // Log gas for manual inspection
        console.log("Gas used for registerAgent:", gasUsed);
        assertTrue(gasUsed < 200000, "Register should use less than 200k gas");
    }

    function test_Gas_AddVerification() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "");

        vm.prank(alice);
        uint256 gasBefore = gasleft();
        registry.addVerification(agentId, "twitter", "alice_dev", keccak256("proof"));
        uint256 gasUsed = gasBefore - gasleft();

        console.log("Gas used for addVerification:", gasUsed);
        assertTrue(gasUsed < 150000, "AddVerification should use less than 150k gas");
    }

    // ============================================================================
    // Edge Case Tests
    // ============================================================================

    function test_LongName() public {
        // 256 character name
        string memory longName = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

        vm.prank(alice);
        uint256 agentId = registry.registerAgent(longName, "");

        assertEq(registry.getAgent(agentId).name, longName);
    }

    function test_UnicodeNames() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(unicode"テスト 🤖 Agent", "");

        assertEq(registry.getAgent(agentId).name, unicode"テスト 🤖 Agent");
    }

    function test_ManyVerifications() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent("TestAgent", "");

        vm.startPrank(alice);
        for (uint256 i = 0; i < 20; i++) {
            registry.addVerification(
                agentId,
                string(abi.encodePacked("platform", vm.toString(i))),
                string(abi.encodePacked("handle", vm.toString(i))),
                keccak256(abi.encodePacked(i))
            );
        }
        vm.stopPrank();

        assertEq(registry.getVerificationCount(agentId), 20);
    }
}
