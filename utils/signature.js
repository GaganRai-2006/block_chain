const EC = require("elliptic").ec;
const ec = new EC("secp256k1");

// Generate key pair
function generateKeys() {
  const key = ec.genKeyPair();

  return {
    privateKey: key.getPrivate("hex"),
    publicKey: key.getPublic("hex"),
  };
}

// Sign data
function signData(privateKey, data) {
  const key = ec.keyFromPrivate(privateKey, "hex");

  const hash = require("crypto-js/sha256")(JSON.stringify(data)).toString();

  const signature = key.sign(hash, "hex");

  return signature.toDER("hex");
}

// Verify signature
function verifySignature(publicKey, data, signature) {
  const key = ec.keyFromPublic(publicKey, "hex");

  const hash = require("crypto-js/sha256")(JSON.stringify(data)).toString();

  return key.verify(hash, signature);
}

module.exports = {
  generateKeys,
  signData,
  verifySignature,
};