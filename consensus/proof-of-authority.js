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
    constructor(block, { silent = false, authorities = [] } = {}) { 
        this.block = block;
        this.silent = silent;
        this.authorities = authorities;
    }

    isAuthorized(address) {
        return this.authorities.some(
            authority => authority[0] === address
        );
    }

    calculateHash() {
        return SHA256(this.block.previousHash + this.block.timestamp + JSON.stringify(this.block.transactions) + this.block.validator).toString();
    }

    getAuthorityForBlock(blockNumber) {
        if (this.authorities.length === 0) {
            throw new Error('No authorities registered.');
        }

        if (!Number.isSafeInteger(blockNumber) || blockNumber < 1) {
            throw new RangeError(
                'Block number must be a positive safe integer.'
            );
        }

        const index = (blockNumber - 1) % this.authorities.length;
        return this.authorities[index][0];
    }

    isInTurn(address, blockNumber) {
        if (this.authorities.length === 0 || !Number.isSafeInteger(blockNumber) || blockNumber < 1) {
            return false;
        }

        return address === this.getAuthorityForBlock(blockNumber);
    }

    generateBlock() {
        if (!this.isAuthorized(this.block.validator)) {
            throw new Error('Block producer is not authorized.');
        }

        if (!this.isInTurn(this.block.validator, this.block.block)) {
            throw new Error('Authority is not scheduled for this block.');
        }

        this.block.hash = this.calculateHash();

        if (!this.silent) {
            console.log("Block generated:"+this.block.hash);
        }

        return this.block;
    }
}

module.exports = ProofOfAuthority;