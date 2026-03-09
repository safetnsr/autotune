import { writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const EXAMPLE_CONFIG = {
    name: 'my-scorer',
    params: 'params.json',
    eval: 'node eval.js',
    metric: 'correlation',
    higherIsBetter: true,
    maxIterations: 50,
    strategy: 'hill-climb',
    paramDefs: [
        {
            path: 'thresholds.penaltyPerIssue',
            type: 'number',
            min: 1,
            max: 20,
            step: 1,
        },
        {
            path: 'weights',
            type: 'weight-group',
            step: 0.05,
            members: [
                'weights.security',
                'weights.quality',
                'weights.tests',
            ],
        },
    ],
};
const EXAMPLE_PARAMS = {
    thresholds: {
        penaltyPerIssue: 5,
        maxPenalty: 50,
    },
    weights: {
        security: 0.4,
        quality: 0.35,
        tests: 0.25,
    },
};
const EXAMPLE_EVAL = `#!/usr/bin/env node
// eval.js — your evaluation script
// autotune calls this and reads the metric from stdout
//
// 1. Read your params: const params = JSON.parse(fs.readFileSync(process.env.AUTOTUNE_PARAMS))
// 2. Apply params to your tool
// 3. Run your tool against a dataset
// 4. Output the metric as JSON: { "correlation": 0.71 }

import { readFileSync } from 'node:fs';

const params = JSON.parse(readFileSync(process.env.AUTOTUNE_PARAMS || 'params.json', 'utf-8'));

// --- your eval logic here ---
// Example: run your scorer against a dataset and compute correlation
// const results = runScorer(params);
// const correlation = computeCorrelation(results, expected);

const correlation = 0.5; // placeholder

console.log(JSON.stringify({ correlation }));
`;
export function init(cwd) {
    const configPath = join(cwd, 'autotune.json');
    const paramsPath = join(cwd, 'params.json');
    const evalPath = join(cwd, 'eval.js');
    if (existsSync(configPath)) {
        console.log('autotune.json already exists — skipping');
        return;
    }
    writeFileSync(configPath, JSON.stringify(EXAMPLE_CONFIG, null, 2));
    console.log('created autotune.json — edit paramDefs to match your tool');
    if (!existsSync(paramsPath)) {
        writeFileSync(paramsPath, JSON.stringify(EXAMPLE_PARAMS, null, 2));
        console.log('created params.json — your tunable parameters');
    }
    if (!existsSync(evalPath)) {
        writeFileSync(evalPath, EXAMPLE_EVAL);
        console.log('created eval.js — implement your evaluation logic');
    }
    console.log('');
    console.log('next steps:');
    console.log('  1. edit eval.js to run your tool against a dataset');
    console.log('  2. edit autotune.json to define your parameter ranges');
    console.log('  3. npx @safetnsr/autotune run');
}
