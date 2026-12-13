const SHA256 = require('crypto-js/sha256');

/**
 * Simple implementation of a proof of work consensus. 
 * In PoW, a miner generates a block by solving a mathmatical calculation. 
 * It is about creating a hash value with a certain number of zeros at the front.
 * The first miner is rewarded with coins for providing his computing power ("work") to the system. 
 * 
 * Example of PoW in real world: Bitcoin, Ethereum
 */
class ProofOfWork {
    constructor(block, { silent = false } = {}) {
        this.block = block; 
        this.silent = silent;
    }
    
    /**
     * Method to calculate hash
     */
    calculateHash() {
        return SHA256(this.block.previousHash + this.block.timestamp + JSON.stringify(this.block.transactions) + this.block.nonce).toString();
    }

    meetsDifficulty(expectedDifficulty = this.block.difficulty) {
        if (!Number.isInteger(expectedDifficulty) ||
            expectedDifficulty < 1 ||
            expectedDifficulty > 64
        ) { return false; }

        return this.block.difficulty === expectedDifficulty
            && typeof this.block.hash === 'string'
            && this.block.hash.startsWith('0'.repeat(expectedDifficulty));
    }
    
    generateBlock(difficulty) {
        if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 64) {
            throw new RangeError(
                'Difficulty must be an integer between 1 and 64.'
            );
        }

        const target = '0'.repeat(difficulty);
        this.block.difficulty = difficulty;

        this.block.hashAttempts = 0;
        this.block.hash = this.calculateHash();
        this.block.hashAttempts++;

        while (!this.block.hash.startsWith(target)) {
            this.block.nonce++;
            this.block.hash = this.calculateHash();
            this.block.hashAttempts++;
        }

        if (!this.silent) {
            console.log("Block mined:"+this.block.hash);
        }

        return this.block;
    }
}

module.exports = ProofOfWork;