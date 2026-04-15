const express = require("express");
const router = express.Router();
const Blockchain = require("../blockchain/blockchain");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
const { signData, verifySignature, generateKeys } = require("../utils/signature");

const insuranceChain = new Blockchain();


// =============================
// 🔑 GENERATE KEYS
// =============================
router.get("/keys", (req, res) => {
  res.json(generateKeys());
});


// =============================
// ➤ ADD CLAIM
// =============================
router.post("/claim", async (req, res) => {
  const { name, amount, reason, frequency, privateKey, publicKey } = req.body;

  try {
    let fraudResult = { fraud: 0, fraud_probability: 0 };

    try {
      const ml = await axios.post("http://localhost:5001/predict", {
        amount,
        frequency,
      });
      fraudResult = ml.data;
    } catch {
      console.log("ML fallback");
    }

    const claimData = {
      id: uuidv4(),
      name,
      amount: Number(amount),
      reason,
      frequency: Number(frequency),
      fraud: fraudResult.fraud,
      fraud_probability: fraudResult.fraud_probability,
      status: "Pending",
      timestamp: new Date().toISOString(),
    };

    const signature = signData(privateKey, claimData);
    const valid = verifySignature(publicKey, claimData, signature);

    if (!valid) {
      return res.status(400).json({ message: "Invalid signature" });
    }

    const block = insuranceChain.addBlock({
      ...claimData,
      publicKey,
      signature,
    });

    res.json({
      message: "Claim added",
      block,
    });

  } catch (err) {
    res.status(500).json({ error: "Error" });
  }
});


// =============================
// ➤ UPDATE STATUS (NEW BLOCK)
// =============================
router.post("/claim/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const chain = insuranceChain.getChain();

  const exists = chain.find(b => b.data?.id === id);

  if (!exists) {
    return res.status(404).json({ message: "Claim not found" });
  }

  const block = insuranceChain.addBlock({
    claimId: id,
    status,
    timestamp: new Date().toISOString(),
  });

  res.json({
    message: `Claim ${status}`,
    block,
  });
});


// =============================
// ➤ GET CLAIMS (MERGED)
// =============================
router.get("/claims", (req, res) => {
  const chain = insuranceChain.getChain().slice(1);

  const claimsMap = {};

  chain.forEach(block => {
    const data = block.data;

    if (data.id) {
      claimsMap[data.id] = { ...data };
    }

    if (data.claimId && claimsMap[data.claimId]) {
      claimsMap[data.claimId].status = data.status;
    }
  });

  res.json(Object.values(claimsMap));
});


// =============================
// 🔍 BLOCK EXPLORER
// =============================
router.get("/explorer", (req, res) => {
  const chain = insuranceChain.getChain();

  const formatted = chain.map(block => ({
    index: block.index,
    timestamp: block.timestamp,
    data: block.data,
    prevHash: block.prevHash,
    hash: block.hash,
    nonce: block.nonce,
  }));

  res.json(formatted);
});


// =============================
// 🚨 TAMPER DEMO
// =============================
router.get("/tamper/:index", (req, res) => {
  const index = parseInt(req.params.index);

  const chain = insuranceChain.getChain();

  if (!chain[index]) {
    return res.status(404).json({ message: "Block not found" });
  }

  chain[index].data = {
    hacked: true,
    amount: 999999,
  };

  res.json({
    message: `Block ${index} tampered`,
    block: chain[index],
  });
});


// =============================
router.get("/validate", (req, res) => {
  res.json({
    valid: insuranceChain.isChainValid(),
  });
});

module.exports = router;