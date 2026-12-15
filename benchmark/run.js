const Blockchain = require('../src/Blockchain.js');
const ProofOfStake = require('../consensus/proof-of-stake.js');
const config = require('../config/benchmark.json');
const { createRandom, createWorkload, copyWorkload } = require('./workload.js');
const { measureSync } = require('./metrics.js');

console.log('Configuration loaded.');
console.log('Mechanisms:', config.mechanisms.join(', '));
console.log('Repetitions per mechanism:', config.finalRepetitionsPerMechanism);
console.log('Blocks per measurement:', config.workload.newBlocksPerMeasurement);
console.log('Transactions per block:', config.workload.userTransactionsPerBlock);
console.log('Participants:', config.participants.count);
console.log('PoW difficulty:', config.pow.difficulty);
console.log('PoS stakes:', config.participants.posStakes.join(', '));
console.log('Final base seed:', config.randomness.finalBaseSeed);
console.log('Pilot base seed:', config.randomness.pilotBaseSeed);

function createBlockchain(mechanism) {
    if (!config.mechanisms.includes(mechanism)) {
        throw new Error('Unknown mechanism: ' + mechanism);
    }

    const blockchain = new Blockchain(mechanism, {
        silent: true,
        includeRewardTransactions: config.workload.includeRewardTransactions
    });

    for (let i = 0; i < config.participants.count; i++) {
        const address = 'node-address-' + (i + 1);

        const stake = mechanism === 'pos' ? config.participants.posStakes[i] : 0;

        if (mechanism === 'pos' && (!Number.isFinite(stake) || stake <= 0)) {
            throw new Error('Each PoS participant must have a positive stake.');
        }

        blockchain.registerParticipant([address, stake]);
    }

    return blockchain;
}

function createProducerSelector(blockchain, random) {
    switch (blockchain.consensus) {
        case 'pow':
            return () => blockchain.participants[0][0];

        case 'pos': {
            if (typeof random !== 'function') {
                throw new TypeError('PoS requires a seeded random generator.');
            }

            const algorithm = new ProofOfStake(undefined, {
                silent: true,
                validators: blockchain.participants
            });

            return () => algorithm.getValidatorByStake(random)[0];
        }

        case 'poa':
            return () => blockchain.getNextAuthority();

        default:
            throw new Error('Unknown mechanism: ' + blockchain.consensus);
    }
}
