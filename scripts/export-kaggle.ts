import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  type DatasetName,
  computeAccuracy,
  createAdamState,
  createDatasetSplit,
  stepAdam,
  trainSVM,
} from '../src/ml/index.ts';
import {
  computeFirstLayerGradient,
  computeQuantumCrossKernelMatrix,
  computeQuantumGramMatrix,
  computeVqcParameterShiftGradients,
  createRng,
  encodeFeatureMap,
  initVqcParams,
  predictVqcBatch,
  sampleMcCleanCircuit,
  unbiasedVariance,
} from '../src/quantum/index.ts';

const outDir = join(process.cwd(), 'kaggle-dataset');
mkdirSync(outDir, { recursive: true });

const SEED = 42;
const NOISE = 0.1;
const DATASETS: readonly DatasetName[] = ['circles', 'xor', 'moons'];

// 1. Export synthetic_benchmarks.csv
const benchLines = ['dataset,split,seed,noise,x1_scaled,x2_scaled,label'];
const evalLines = [
  'dataset,model,config,train_accuracy,test_accuracy,train_time_ms',
];

for (const name of DATASETS) {
  const split = createDatasetSplit({
    name,
    nSamples: 100,
    noise: NOISE,
    seed: SEED,
    trainRatio: 0.75,
  });

  for (const p of split.train) {
    benchLines.push(
      `${name},train,${SEED},${NOISE},${p.x[0].toFixed(6)},${p.x[1].toFixed(6)},${p.y}`
    );
  }
  for (const p of split.test) {
    benchLines.push(
      `${name},test,${SEED},${NOISE},${p.x[0].toFixed(6)},${p.x[1].toFixed(6)},${p.y}`
    );
  }

  const trainX = split.train.map((p) => p.x);
  const trainY = split.train.map((p) => p.y);
  const testX = split.test.map((p) => p.x);
  const testY = split.test.map((p) => p.y);

  // Linear SVM
  const lin = trainSVM(trainX, trainY, {
    kernel: { type: 'linear' },
    C: 2.0,
    seed: SEED,
  });
  evalLines.push(
    `${name},Linear SVM,kernel=linear C=2.0,${computeAccuracy(trainY, lin.predict(trainX)).toFixed(4)},${computeAccuracy(testY, lin.predict(testX)).toFixed(4)},${lin.trainTimeMs.toFixed(2)}`
  );

  // RBF SVM
  const rbf = trainSVM(trainX, trainY, {
    kernel: { type: 'rbf', gamma: 1.2 },
    C: 2.0,
    seed: SEED,
  });
  evalLines.push(
    `${name},RBF SVM,kernel=rbf gamma=1.2 C=2.0,${computeAccuracy(trainY, rbf.predict(trainX)).toFixed(4)},${computeAccuracy(testY, rbf.predict(testX)).toFixed(4)},${rbf.trainTimeMs.toFixed(2)}`
  );

  // Quantum Kernel SVM (ZZFeatureMap reps=2)
  const tQ0 = performance.now();
  const fmap = { type: 'zz_feature_map' as const, reps: 2 };
  const states = trainX.map((x) => encodeFeatureMap(x, fmap));
  const gram = computeQuantumGramMatrix(trainX, fmap);
  const qSvm = trainSVM(trainX, trainY, {
    kernel: { type: 'precomputed' },
    C: 2.0,
    seed: SEED,
    precomputedGram: gram,
  });
  const kTest = computeQuantumCrossKernelMatrix(testX, states, fmap);
  const qTrainAcc = computeAccuracy(trainY, qSvm.predictFromKernel(gram));
  const qTestAcc = computeAccuracy(testY, qSvm.predictFromKernel(kTest));
  const qMs = performance.now() - tQ0;
  evalLines.push(
    `${name},Quantum Kernel SVM,ZZFeatureMap reps=2 C=2.0,${qTrainAcc.toFixed(4)},${qTestAcc.toFixed(4)},${qMs.toFixed(2)}`
  );

  // VQC (L=2, reupload=true, 35 Adam steps)
  const tV0 = performance.now();
  const vqcCfg = { depth: 2, reupload: true };
  let params: Float64Array = initVqcParams(2, SEED);
  const adam = createAdamState(params.length);
  for (let s = 0; s < 35; s++) {
    const { grads } = computeVqcParameterShiftGradients(
      split.train,
      params,
      vqcCfg
    );
    params = stepAdam(params, grads, adam, { lr: 0.1 });
  }
  const vTrainAcc = computeAccuracy(
    trainY,
    predictVqcBatch(trainX, params, vqcCfg)
  );
  const vTestAcc = computeAccuracy(
    testY,
    predictVqcBatch(testX, params, vqcCfg)
  );
  const vMs = performance.now() - tV0;
  evalLines.push(
    `${name},VQC,depth=2 reupload=true lr=0.1 steps=35,${vTrainAcc.toFixed(4)},${vTestAcc.toFixed(4)},${vMs.toFixed(2)}`
  );
}

writeFileSync(join(outDir, 'synthetic_benchmarks.csv'), benchLines.join('\n'));
writeFileSync(join(outDir, 'model_comparison_results.csv'), evalLines.join('\n'));

// 2. Export barren_plateau_variance.csv (200 inits, qubits 2..10, depth=4)
const bpLines = [
  'cost_type,num_qubits,depth,num_inits,seed,mean_grad,sample_variance',
];
const DEPTH = 4;
const NUM_INITS = 200;

for (const costType of ['global', 'local'] as const) {
  for (let n = 2; n <= 10; n++) {
    const rng = createRng(SEED + n * 1009);
    const grads: number[] = new Array<number>(NUM_INITS);
    for (let i = 0; i < NUM_INITS; i++) {
      const sample = sampleMcCleanCircuit(n, DEPTH, rng);
      grads[i] = computeFirstLayerGradient(sample, costType);
    }
    const stats = unbiasedVariance(grads);
    bpLines.push(
      `${costType},${n},${DEPTH},${NUM_INITS},${SEED},${stats.mean.toExponential(6)},${stats.variance.toExponential(6)}`
    );
  }
}

writeFileSync(join(outDir, 'barren_plateau_variance.csv'), bpLines.join('\n'));

writeFileSync(
  join(outDir, 'README.md'),
  `# Quantum Playground Benchmark & Barren Plateau Dataset

Generated directly from the **Quantum Playground** browser simulator (seed=${SEED}, noise=${NOISE}).

## Files
- \`synthetic_benchmarks.csv\`: 2D binary classification points (\`circles\`, \`xor\`, \`moons\`) with 75/25 train/test split and training-only standardization.
- \`model_comparison_results.csv\`: Actual computed train/test accuracy and timing for Linear SVM, RBF SVM, Quantum Kernel SVM (\`ZZFeatureMap\`, reps=2), and Variational Quantum Classifier (depth=2, data re-uploading).
- \`barren_plateau_variance.csv\`: Unbiased sample variance of first-layer parameter-shift gradients over 200 random McClean et al. (2018) circuit initializations for 2 to 10 qubits (Global vs. Local cost, depth=4).
`
);

console.log('Exported Kaggle dataset CSVs to kaggle-dataset/');
