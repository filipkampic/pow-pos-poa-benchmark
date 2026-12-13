const Participants = require('../src/Participants.js');
const SHA256 = require('crypto-js/sha256');

/**
 * Simple implementation of a proof of authority consensus. 
 * In PoA a node is authorized as a validator of a block.
 * Other than in PoW or PoS, it's putting its reputation on the line.
 * 
 * Example of PoA in real world: Parity Ethereum
 */
class ProofOfAuthority {
    constructor(block, { silent = false } = {}) { 
        this.block = block;
        this.silent = silent;
    }

    calculateHash() {
        return SHA256(this.block.previousHash + this.block.timestamp + JSON.stringify(this.block.transactions) + this.block.validator).toString();
    }

    generateBlock() {
        this.block.hash = this.calculateHash();
        if (!this.silent) {
            console.log("Block generated:"+this.block.hash);
        }
        return this.block;
    }
}

module.exports = ProofOfAuthority;