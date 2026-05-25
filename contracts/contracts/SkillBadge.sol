// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract SkillBadge {
    struct Badge {
        string name;
        string skill;
        string level; // Beginner, Intermediate, Expert
        string icon;
        uint256 totalIssued;
    }

    struct UserBadge {
        address holder;
        uint256 badgeId;
        address issuer;
        string proof;
        uint256 issuedAt;
    }

    address public admin;
    Badge[] public badges;
    UserBadge[] public userBadges;
    mapping(address => uint256[]) private myBadges;
    mapping(address => mapping(uint256 => bool)) public hasBadge;

    constructor() { admin = msg.sender; }

    function createBadge(string calldata name, string calldata skill, string calldata level, string calldata icon) external {
        require(msg.sender == admin, "Admin only");
        badges.push(Badge(name, skill, level, icon, 0));
    }

    function issueBadge(address to, uint256 badgeId, string calldata proof) external {
        require(msg.sender == admin, "Admin only");
        require(badgeId < badges.length, "Invalid badge");
        require(!hasBadge[to][badgeId], "Already has badge");
        hasBadge[to][badgeId] = true;
        badges[badgeId].totalIssued++;
        uint256 id = userBadges.length;
        userBadges.push(UserBadge(to, badgeId, msg.sender, proof, block.timestamp));
        myBadges[to].push(id);
    }

    function getBadge(uint256 id) external view returns (Badge memory) { return badges[id]; }
    function getUserBadge(uint256 id) external view returns (UserBadge memory) { return userBadges[id]; }
    function getMyBadges() external view returns (uint256[] memory) { return myBadges[msg.sender]; }
    function getBadgesFor(address addr) external view returns (uint256[] memory) { return myBadges[addr]; }
    function totalBadges() external view returns (uint256) { return badges.length; }
}
