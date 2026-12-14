# Quantum Playground Benchmark & Barren Plateau Dataset

Generated directly from the **Quantum Playground** browser simulator (seed=42, noise=0.1).

## Files
- `synthetic_benchmarks.csv`: 2D binary classification points (`circles`, `xor`, `moons`) with 75/25 train/test split and training-only standardization.
- `model_comparison_results.csv`: Actual computed train/test accuracy and timing for Linear SVM, RBF SVM, Quantum Kernel SVM (`ZZFeatureMap`, reps=2), and Variational Quantum Classifier (depth=2, data re-uploading).
- `barren_plateau_variance.csv`: Unbiased sample variance of first-layer parameter-shift gradients over 200 random McClean et al. (2018) circuit initializations for 2 to 10 qubits (Global vs. Local cost, depth=4).
