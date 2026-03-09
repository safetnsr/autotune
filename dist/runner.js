import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { clone, mutateParams } from './params.js';
/** Run the evaluation command and extract the metric */
function evaluate(config, paramsFile) {
    const cmd = config.eval.replace(/\$PARAMS/g, paramsFile);
    try {
        const output = execSync(cmd, {
            encoding: 'utf-8',
            timeout: 300_000, // 5 min timeout
            stdio: ['pipe', 'pipe', 'pipe'],
            env: { ...process.env, AUTOTUNE_PARAMS: paramsFile },
        });
        return extractMetric(output, config.metric);
    }
    catch (err) {
        // If eval crashes, return worst possible metric
        return config.higherIsBetter ? -Infinity : Infinity;
    }
}
/** Extract metric from eval output */
function extractMetric(output, metricPath) {
    // Try JSON extraction first
    try {
        const json = JSON.parse(output);
        const value = metricPath.split('.').reduce((o, k) => o?.[k], json);
        if (typeof value === 'number')
            return value;
    }
    catch { /* not JSON */ }
    // Try regex: find the metric path as a label followed by a number
    const pattern = new RegExp(`${metricPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[:\\s]+([\\d.-]+)`);
    const match = output.match(pattern);
    if (match)
        return parseFloat(match[1]);
    // Try: last number in output
    const numbers = output.match(/-?\d+\.?\d*/g);
    if (numbers && numbers.length > 0) {
        return parseFloat(numbers[numbers.length - 1]);
    }
    throw new Error(`could not extract metric "${metricPath}" from eval output`);
}
/** Run the autotune loop */
export function run(config, cwd) {
    const startTime = Date.now();
    const paramsFile = join(cwd, config.params);
    const resultsDir = join(cwd, '.autotune');
    const resultsFile = join(resultsDir, `run-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
    if (!existsSync(resultsDir))
        mkdirSync(resultsDir, { recursive: true });
    // Read initial params
    const initialParams = JSON.parse(readFileSync(paramsFile, 'utf-8'));
    // Baseline evaluation
    console.log('evaluating baseline...');
    const baselineMetric = evaluate(config, paramsFile);
    console.log(`baseline metric: ${baselineMetric}`);
    let bestMetric = baselineMetric;
    let bestParams = clone(initialParams);
    let bestIteration = 0;
    let improvements = 0;
    const isBetter = (a, b) => config.higherIsBetter ? a > b : a < b;
    for (let i = 1; i <= config.maxIterations; i++) {
        // Save current best params
        const savedParams = clone(bestParams);
        // Mutate
        const currentParams = clone(bestParams);
        const changes = mutateParams(currentParams, config.paramDefs);
        if (changes.length === 0)
            continue;
        // Write mutated params
        writeFileSync(paramsFile, JSON.stringify(currentParams, null, 2));
        // Evaluate
        const metric = evaluate(config, paramsFile);
        const improved = isBetter(metric, bestMetric);
        const result = {
            iteration: i,
            timestamp: new Date().toISOString(),
            metric,
            bestMetric: improved ? metric : bestMetric,
            improved,
            changes,
            params: currentParams,
        };
        // Log
        appendFileSync(resultsFile, JSON.stringify(result) + '\n');
        const arrow = improved ? '↑' : '↓';
        const delta = metric - bestMetric;
        const deltaStr = delta >= 0 ? `+${delta.toFixed(4)}` : delta.toFixed(4);
        console.log(`[${i}/${config.maxIterations}] metric: ${metric.toFixed(4)} (${deltaStr}) ${arrow} ` +
            `changes: ${changes.map(c => `${c.path}: ${c.from}→${c.to}`).join(', ')}` +
            (improved ? ' ★ new best' : ''));
        if (improved) {
            bestMetric = metric;
            bestParams = clone(currentParams);
            bestIteration = i;
            improvements++;
        }
        else {
            // Revert
            writeFileSync(paramsFile, JSON.stringify(savedParams, null, 2));
        }
    }
    // Write final best params
    writeFileSync(paramsFile, JSON.stringify(bestParams, null, 2));
    const summary = {
        project: config.name,
        iterations: config.maxIterations,
        startMetric: baselineMetric,
        endMetric: bestMetric,
        bestMetric,
        bestIteration,
        improvements,
        duration: Date.now() - startTime,
    };
    // Write summary
    writeFileSync(join(resultsDir, 'latest-summary.json'), JSON.stringify(summary, null, 2));
    console.log('');
    console.log(`── results ──`);
    console.log(`start:        ${baselineMetric.toFixed(4)}`);
    console.log(`best:         ${bestMetric.toFixed(4)} (iteration ${bestIteration})`);
    console.log(`improvements: ${improvements}/${config.maxIterations}`);
    console.log(`duration:     ${(summary.duration / 1000).toFixed(1)}s`);
    console.log(`results:      ${resultsFile}`);
    return summary;
}
