require("dotenv").config();
const express = require("express");
const { ethers } = require("ethers");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Initialize provider & wallet with private key + RPC URL from .env
const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// Import ABIs — adjust paths to where your artifacts actually are
const tokenStoreAbi = require("../artifacts/contracts/TokenStore.sol/TokenStore.json").abi;
const playGameAbi = require("../artifacts/contracts/PlayGame.sol/PlayGame.json").abi;

// Create contract instances connected with wallet signer
const tokenStore = new ethers.Contract(process.env.TOKENSTORE_ADDRESS, tokenStoreAbi, wallet);
const playGame = new ethers.Contract(process.env.PLAYGAME_ADDRESS, playGameAbi, wallet);

app.get("/purchase", async (req, res) => {
  const { amount } = req.query;
  try {
    const tx = await tokenStore.buy(amount);
    await tx.wait();
    res.json({ status: "success", txHash: tx.hash });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/match/start", async (req, res) => {
  const { matchId, p1, p2, stake } = req.body;
  try {
    const tx = await playGame.createMatch(matchId, p1, p2, stake);
    await tx.wait();
    res.json({ status: "match created" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/match/result", async (req, res) => {
  const { matchId, winner } = req.body;
  try {
    const tx = await playGame.commitResult(matchId, winner);
    await tx.wait();
    res.json({ status: "match settled" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log("API running on port 3000"));
