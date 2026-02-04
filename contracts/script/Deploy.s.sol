// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import { Script, console } from "forge-std/Script.sol";
import { AgentRegistry } from "../src/AgentRegistry.sol";

contract Deploy is Script {
    function run() external returns (AgentRegistry) {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        AgentRegistry registry = new AgentRegistry();

        console.log("AgentRegistry deployed at:", address(registry));

        vm.stopBroadcast();

        return registry;
    }
}

contract DeployTestnet is Script {
    function run() external returns (AgentRegistry) {
        // For Base Sepolia testnet deployment
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(deployerPrivateKey);

        AgentRegistry registry = new AgentRegistry();

        console.log("===========================================");
        console.log("AgentRegistry deployed to Base Sepolia");
        console.log("Address:", address(registry));
        console.log("===========================================");

        vm.stopBroadcast();

        return registry;
    }
}
