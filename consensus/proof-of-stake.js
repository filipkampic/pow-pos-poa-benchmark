const SHA256 = require('crypto-js/sha256');

class ProofOfStake {
    constructor(block, { silent = false, validators = [] } = {}) {
        this.block = block;
        this.silent = silent;
        this.validators = validators;
    }

    /**
     * Only for demonstration purposes. 
     * Usually a node has no balance in the begining.
     */
    static setBalanceForNodes(nodes) { 
        nodes.forEach(function(node){
            node[1] = 1000;
        });
        return nodes;
    }

    /**
     * In PoS, anybody can become a validator by paying a fee
     * 
     * @returns {Array} node with reduced balance
     */
    createValidator(node, stake) {
        if (!Array.isArray(node) || node.length < 2) {
            throw new TypeError('Node must contain an address and balance.');
        }

        const [address, balance] = node;

        if (typeof address !== 'string' || address.trim() === '') {
            throw new TypeError('Node address must be a non-empty string.');
        }

        if (!Number.isFinite(balance) || balance < 0) {
            throw new RangeError('Node balance must be a non-negative finite number.');
        }

        if (!Number.isFinite(stake) || stake <= 0) {
            throw new RangeError('Stake must be a positive finite number.');
        }

        if (stake > balance) {
            throw new RangeError('Stake exceeds node balance.');
        }

        if (this.validators.some(validator => validator[0] === address)) {
            throw new Error('Validator already registered.');
        }

        this.validators.push([address, stake]);
        return [address, balance - stake];
    }

    calculateHash() {
        return SHA256(this.block.previousHash + this.block.timestamp + JSON.stringify(this.block.transactions) + this.block.validator).toString();
    }

    getValidatorWithMaxStake() {
        let maxStake = ["",0];
        this.validators.forEach(function(element){
            if(element[1] > maxStake[1]) {
                maxStake = element;
            }
        });
        return maxStake;
    }

    getValidatorByStake(random = Math.random) {
        if (this.validators.length === 0) {
            throw new Error('No validators registered.');
        }

        let totalStake = 0;

        for (const validator of this.validators) {
            const stake = validator[1];

            if (!Number.isFinite(stake) || stake <= 0) {
                throw new RangeError('Each stake must be a positive finite number.');
            }

            totalStake += stake;
        }

        if (!Number.isFinite(totalStake)) {
            throw new RangeError('Total stake must be finite.');
        }

        const randomValue = random();

        if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
            throw new RangeError('Random value must be in [0,1).');
        }

        const target = randomValue * totalStake;
        let cumulativeStake = 0;

        for (const validator of this.validators) {
            cumulativeStake += validator[1];

            if (target < cumulativeStake) {
                return validator;
            }
        }

        return this.validators[this.validators.length - 1];
    }

    isEligibleValidator(address) {
        return this.validators.some(validator =>
            validator[0] === address 
            && Number.isFinite(validator[1])
            && validator[1] > 0
        );
    }
    
    generateBlock() {
        if (!this.isEligibleValidator(this.block.validator)) {
            throw new Error('Block producer must be a registered validator with positive stake.');
        }

        this.block.hash = this.calculateHash();
        
        if (!this.silent) {
            console.log("Block created by:"+this.block.validator);
        }
        return this.block;
    }
}

module.exports = ProofOfStake;