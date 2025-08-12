// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract PlayGame is Ownable, ReentrancyGuard {
    enum MatchStatus { INIT, STAKED, SETTLED, REFUNDED }

    struct Match {
        address p1;
        address p2;
        uint256 stake;
        bool p1Staked;
        bool p2Staked;
        uint256 startTime;
        MatchStatus status;
    }

    IERC20 public gameToken;
    address public operator; // backend API key wallet
    uint256 public timeout = 24 hours;

    mapping(bytes32 => Match) public matches;

    event MatchCreated(bytes32 indexed matchId, address p1, address p2, uint256 stake);
    event Staked(bytes32 indexed matchId, address player);
    event Settled(bytes32 indexed matchId, address winner, uint256 amount);
    event Refunded(bytes32 indexed matchId);

    constructor(address _gameToken, address _operator) Ownable(msg.sender) {
        gameToken = IERC20(_gameToken);
        operator = _operator;
    }

    function setOperator(address _operator) external onlyOwner {
        operator = _operator;
    }

    function createMatch(bytes32 matchId, address p1, address p2, uint256 stakeAmount) external onlyOwner {
        require(matches[matchId].p1 == address(0), "Match exists");
        matches[matchId] = Match(p1, p2, stakeAmount, false, false, 0, MatchStatus.INIT);
        emit MatchCreated(matchId, p1, p2, stakeAmount);
    }


    function stake(bytes32 matchId) external nonReentrant {
        Match storage m = matches[matchId];
        require(m.status == MatchStatus.INIT || m.status == MatchStatus.STAKED, "Invalid status");
        require(msg.sender == m.p1 || msg.sender == m.p2, "Not a player");

        gameToken.transferFrom(msg.sender, address(this), m.stake);

        if (msg.sender == m.p1) m.p1Staked = true;
        if (msg.sender == m.p2) m.p2Staked = true;

        if (m.p1Staked && m.p2Staked) {
            m.status = MatchStatus.STAKED;
            m.startTime = block.timestamp;
        }

        emit Staked(matchId, msg.sender);
    }

    function commitResult(bytes32 matchId, address winner) external nonReentrant {
        Match storage m = matches[matchId];
        require(msg.sender == operator, "Only operator");
        require(m.status == MatchStatus.STAKED, "Not staked");
        require(winner == m.p1 || winner == m.p2, "Invalid winner");

        uint256 payout = m.stake * 2;
        gameToken.transfer(winner, payout);

        m.status = MatchStatus.SETTLED;
        emit Settled(matchId, winner, payout);
    }

    function refund(bytes32 matchId) external nonReentrant {
        Match storage m = matches[matchId];
        require(m.status == MatchStatus.INIT || m.status == MatchStatus.STAKED, "Invalid status");
        require(block.timestamp >= m.startTime + timeout, "Not timed out");

        if (m.p1Staked) gameToken.transfer(m.p1, m.stake);
        if (m.p2Staked) gameToken.transfer(m.p2, m.stake);

        m.status = MatchStatus.REFUNDED;
        emit Refunded(matchId);
    }
}
