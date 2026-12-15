function measureSync(operation) {
    if (typeof operation !== 'function') {
        throw new TypeError('Expected a synchronous function.');
    }

    const cpuStart = process.cpuUsage();
    const wallStart = process.hrtime.bigint();
    
    const result = operation();

    const wallEnd = process.hrtime.bigint();
    const cpuUsage = process.cpuUsage(cpuStart);

    return {
        result,
        wall_ms: Number(wallEnd - wallStart) / 1_000_000,
        cpu_ms: (cpuUsage.user + cpuUsage.system) / 1_000
    };
}

module.exports = { measureSync };
