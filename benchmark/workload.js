const Transaction = require('../src/Transaction.js');

function createRandom(seed) {
    if (!Number.isInteger(seed) || seed < 1 || seed > 0xFFFFFFFF) {
        throw new RangeError('Seed must be an integer between 1 and 4294967295.');
    }

    let state = seed >>> 0;

    return function random() {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;

        return (state >>> 0) / 4294967295;
    }
}

function createWorkload(config, seed) {
    const random = createRandom(seed);

    const accounts = [
        'account-address-1',
        'account-address-2',
        'account-address-3'
    ];

    const workload = [];

    for (let block = 0; block < config.workload.newBlocksPerMeasurement; block++) {
        const transactions = [];

        for (let tx = 0; tx < config.workload.userTransactionsPerBlock; tx++) {
            const fromIndex = Math.floor(random() * accounts.length);

            const offset = 1 + Math.floor(random() * (accounts.length - 1));

            const toIndex = (fromIndex + offset) % accounts.length;
            const amount = 1 + Math.floor(random() * 100);

            transactions.push(
                new Transaction(
                    accounts[fromIndex],
                    accounts[toIndex],
                    amount
                )
            );
        }

        workload.push(transactions);
    }

    return workload;
}

function copyWorkload(workload) {
    return workload.map(transactions =>
        transactions.map(transaction =>
            new Transaction(
                transaction.fromAddress,
                transaction.toAddress,
                transaction.amount
            )
        )
    );
}

module.exports = { createRandom, createWorkload, copyWorkload };
