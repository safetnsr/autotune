#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { init } from './init.js';
import { run } from './runner.js';
const args = process.argv.slice(2);
const command = args[0];
function printHelp() {
    console.log(`autotune — GPU-poor autoresearch

calibrate any scoring tool by iterating parameters against ground truth.
inspired by karpathy/autoresearch.

usage:
  autotune init                    create autotune.json + scaffolding
  autotune run [--iterations N]    run the optimization loop
  autotune status                  show latest run results
  autotune help                    show this message

how it works:
  1. you define tunable parameters in autotune.json
  2. you write an eval script that scores your tool and outputs a metric
  3. autotune mutates params, runs eval, keeps improvements, discards failures
  4. results logged to .autotune/ directory

example:
  npx @safetnsr/autotune init
  # edit eval.js and autotune.json
  npx @safetnsr/autotune run --iterations 100

docs: https://github.com/safetnsr/autotune`);
}
function loadConfig(cwd) {
    const configPath = join(cwd, 'autotune.json');
    if (!existsSync(configPath)) {
        console.error('no autotune.json found. run "autotune init" first.');
        process.exit(1);
    }
    return JSON.parse(readFileSync(configPath, 'utf-8'));
}
function status(cwd) {
    const summaryPath = join(cwd, '.autotune', 'latest-summary.json');
    if (!existsSync(summaryPath)) {
        console.log('no runs yet. run "autotune run" first.');
        return;
    }
    const summary = JSON.parse(readFileSync(summaryPath, 'utf-8'));
    console.log(`project:      ${summary.project}`);
    console.log(`iterations:   ${summary.iterations}`);
    console.log(`start metric: ${summary.startMetric}`);
    console.log(`best metric:  ${summary.bestMetric} (iteration ${summary.bestIteration})`);
    console.log(`improvements: ${summary.improvements}`);
    console.log(`duration:     ${(summary.duration / 1000).toFixed(1)}s`);
}
const cwd = process.cwd();
switch (command) {
    case 'init':
        init(cwd);
        break;
    case 'run': {
        const config = loadConfig(cwd);
        const iterIdx = args.indexOf('--iterations');
        if (iterIdx !== -1 && args[iterIdx + 1]) {
            config.maxIterations = parseInt(args[iterIdx + 1], 10);
        }
        console.log(`autotune: ${config.name} — ${config.maxIterations} iterations`);
        console.log('');
        run(config, cwd);
        break;
    }
    case 'status':
        status(cwd);
        break;
    case 'help':
    case '--help':
    case '-h':
    case undefined:
        printHelp();
        break;
    default:
        console.error(`unknown command: ${command}`);
        printHelp();
        process.exit(1);
}
