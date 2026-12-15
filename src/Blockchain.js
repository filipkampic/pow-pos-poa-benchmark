const Block = require('./Block.js');
const Transaction = require('./Transaction.js');

const ProofOfWork = require('../consensus/proof-of-work.js');
const ProofOfStake = require('../consensus/proof-of-stake.js');
const ProofOfAuthority = require('../consensus/proof-of-authority.js');

class Blockchain {
    constructor (consensus, 
        { silent = false, includeRewardTransactions = true } = {}
    ) {
        this.consensus = consensus;
        this.silent = silent;
        this.includeRewardTransactions = includeRewardTransactions;
        this.chain = [this.createGenesisBlock()];
        this.pendingTransactions = [];
        this.participants = [];
        this.miningReward = 100;
    }

    createGenesisBlock() {
        return new Block("01/01/2010","GenesisBlock","0");
    }

    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    getNextAuthority() {
        if (this.consensus !== 'poa') {
            throw new Error(
                'Authority selection is only available for PoA.'
            );
        }

        const algorithm = new ProofOfAuthority(undefined, {
            silent: this.silent,
            authorities: this.participants
        });

        return algorithm.getAuthorityForBlock(this.chain.length);
    }

    generateBlock(minerAddress, difficulty = 2) { 
        let block = new Block(Date.now(), this.pendingTransactions, this.getLatestBlock().hash);
        
        if (['pow','pos'].includes(this.consensus)){
            
            if (this.consensus == 'pow') {
                let algorithm = new ProofOfWork(block, { silent: this.silent });
                block = algorithm.generateBlock(difficulty);
            } else if (this.consensus == 'pos') {
                let algorithm = new ProofOfStake(block, { 
                    silent: this.silent,
                    validators: this.participants
                });
                block.validator = minerAddress;
                block = algorithm.generateBlock();
            }

            block.block = this.chain.length;
            if (!this.validateNewBlock(block, difficulty)) {
                throw new Error('New block validation failed.');
            }
            this.chain.push(block);
            if (this.includeRewardTransactions) {
                this.pendingTransactions = [
                    new Transaction(null, minerAddress, this.miningReward)
                ]
            } else {
                this.pendingTransactions = [];
            }
        } else if (this.consensus == 'poa'){ 
            block.block = this.chain.length;

            let algorithm = new ProofOfAuthority(block, { 
                silent: this.silent,
                authorities: this.participants
            });

            block.validator = minerAddress;
            block = algorithm.generateBlock();
            if (!this.validateNewBlock(block, difficulty)) {
                throw new Error('New block validation failed.');
            }
            this.chain.push(block);
            this.pendingTransactions = [];
        }
    }

    createTransaction(transaction) {
        this.pendingTransactions.push(transaction);
    }

    registerParticipant(account) {
        this.participants.push(account);
    }

    getBalanceOfAddress(address) {
        let balance = 0;

        for(const block of this.chain) {
            for(const trans of block.transactions) {
                if(trans.fromAddress === address) {
                    balance -= trans.amount;
                }
                if(trans.toAddress === address) {
                    balance += trans.amount;
                }
            }
        }

        return balance;
    }

    validateNewBlock(block, expectedPowDifficulty) {
        if (block.block !== this.chain.length || block.previousHash !== this.getLatestBlock().hash) {
            return false;
        }

        let algorithm;

        switch (this.consensus) {
            case 'pow':
                algorithm = new ProofOfWork(block, {
                    silent: this.silent
                });
                break;
            
            case 'pos':
                algorithm = new ProofOfStake(block, {
                    silent: this.silent,
                    validators: this.participants
                });
                break;

            case 'poa':
                algorithm = new ProofOfAuthority(block, {
                    silent: this.silent,
                    authorities: this.participants
                });
                break;

            default:
                return false;
        }

        if (block.hash !== algorithm.calculateHash()) {
            return false;
        }

        switch (this.consensus) {
            case 'pow':
                return algorithm.meetsDifficulty(expectedPowDifficulty);
            
            case 'pos':
                return algorithm.isEligibleValidator(block.validator);

            case 'poa':
                return algorithm.isAuthorized(block.validator) && algorithm.isInTurn(block.validator, block.block);
        }
    }

    validationCheck(expectedPowDifficulty) {
        let consensusAlgorithm = null;
        let validChain = true;
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];

            const copiedBlock = Object.assign({}, currentBlock);
            
            switch (this.consensus) {
                default: case 'pow':
                    consensusAlgorithm = new ProofOfWork(copiedBlock, { silent: this.silent });
                    break;
                case 'pos':
                    consensusAlgorithm = new ProofOfStake(copiedBlock, { 
                        silent: this.silent,
                        validators: this.participants
                    });
                    break;
                case 'poa':
                    consensusAlgorithm = new ProofOfAuthority(copiedBlock, { 
                        silent: this.silent ,
                        authorities: this.participants
                    });
                    break;
            } 

            if(currentBlock.hash !== consensusAlgorithm.calculateHash()) {
                if (!this.silent) {
                    console.log("Block "+ currentBlock.block + " is invalid!");
                }
                validChain = false;
            }

            if (this.consensus === 'pow' && !consensusAlgorithm.meetsDifficulty(expectedPowDifficulty)) {
                if (!this.silent) {
                    console.log(
                        "Block " + currentBlock.block +
                        " does not meet PoW difficulty!"
                    );
                }

                validChain = false;
            }

            if (this.consensus === 'pos' && !consensusAlgorithm.isEligibleValidator(currentBlock.validator)) {
                if (!this.silent) {
                    console.log(
                        "Block " + currentBlock.block +
                        " has an ineligible PoS validator!"
                    );
                }

                validChain = false;
            }

            if (this.consensus === 'poa' && 
                (
                    !consensusAlgorithm.isAuthorized(currentBlock.validator) || 
                    currentBlock.block !== i || 
                    !consensusAlgorithm.isInTurn(currentBlock.validator, i)
                )
            ) {
                if (!this.silent) {
                    console.log(
                        "Block " + currentBlock.block +
                        " has an invalid PoA authority or turn!"
                    );
                }

                validChain = false;
            }

            if (currentBlock.previousHash !== previousBlock.hash) {
                if (!this.silent) {
                    console.log("Block "+ currentBlock.block + " is invalid!");
                }
                validChain = false;
            }
        }
        if(validChain && !this.silent){
            console.log("Blockchain is valid.");
        }

        return validChain;
    }

}

module.exports = Blockchain;