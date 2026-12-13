const config = require('../config/benchmark.json');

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