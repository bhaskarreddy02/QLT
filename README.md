# Quantum Playground

An interactive, browser-native tutorial that demystifies **Quantum Machine Learning (QML)** for binary classification, built for anyone who knows basic ML and no quantum computing.

- **Live Demo:** https://quantumai-puce.vercel.app/
- **Repository:** https://github.com/bhaskarreddy02/QLT

## Team: FernandoIsFasterThanYou
- **24BPS1094** — Bhaskar Reddy
- **24BAI1644** — Prabodh Chandra

---

Every number, decision boundary, kernel matrix, training curve, and barren-plateau variance point is computed live in your browser using a custom `Float64Array` statevector simulator and Web Workers. No backend, no pre-baked results, and no claims of quantum advantage.

---

## Features

- **Interactive Quantum ML Basics:** Live mini-simulators for qubit superposition, CNOT entanglement, and single-shot measurement.
- **The Problem:** See why a straight-line Linear SVM fails on non-linearly separable data (`Circles`, `XOR`) under fair training-only feature scaling.
- **Quantum Kernels:** Contrast Linear, Classical RBF, and Quantum Kernel SVMs (`RY` angle encoding vs. `ZZFeatureMap`) side by side, inspect the class-sorted kernel matrix heatmap, and animate a 2D-to-3D projection of expectation values.
- **Variational Quantum Circuits (VQCs):** Train a 2-qubit circuit live using exact parameter-shift gradients and Adam in a Web Worker, drag manual gate sliders to morph the boundary in real time, toggle data re-uploading, explore a 2D loss slice, and run 10 random starts.
- **Barren Plateaus:** Run a 200-initialization sweep across 2–10 qubits on a log scale (Global vs. Local cost) and compare 2-qubit vs. 8-qubit landscapes on the same `[0, 1]` color scale.
- **Circuit Explorer:** LTspice-style clickable schematic editor to place gates (`H`, `X`, `Y`, `Z`, `RX`, `RY`, `RZ`, `CNOT`, `CZ`), edit rotation angles, and inspect amplitudes and seeded measurement shots.
- **Leaderboard:** Fair benchmark comparing Linear SVM, RBF SVM, Quantum Kernel SVM, and VQC on the exact same dataset, split, and scaling.

---

## Quick Start

```bash
npm install
npm run dev
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm test` | Run all 22 Vitest unit & math-validation tests |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |

---

## Architecture

```text
src/
├── quantum/       # Mulberry32 PRNG, complex math, 2x2 unitaries, 1-10 qubit Float64Array
│                  # statevector simulator (LSB qubit 0), feature maps & kernels, VQC,
│                  # parameter-shift gradients, and McClean/Cerezo barren-plateau circuits
├── ml/            # Seeded datasets (circles, xor, moons), train-only standardizer,
│                  # SMO binary SVM (linear, RBF, precomputed), Adam optimizer, metrics
├── workers/       # Web Workers for VQC training / 10 random starts & barren-plateau sweeps
├── components/    # Plotly wrappers, decision boundaries, kernel heatmap, 3D projection,
│                  # SVG circuit diagrams, 2D loss slice, workflow animations, glossary tooltips
└── pages/         # Story views, Circuit Explorer schematic editor, and Model Leaderboard
tests/             # Vitest validation suites (quantum, ml, kernel, vqc, plateau)
scripts/           # Reproducible Kaggle dataset CSV exporter
kaggle-dataset/    # Exported benchmark & barren-plateau CSVs
```

### Qubit-Indexing Convention
Qubit `0` is the **least significant bit (LSB)** of the computational basis index: for $n$ qubits, basis state $|q_{n-1}\dots q_1 q_0\rangle$ maps to index $\sum_{k=0}^{n-1} q_k 2^k$.

---

## Mathematics

1. **Quantum Kernels**
   - Feature map $x \mapsto |\phi(x)\rangle$ via either `(a)` product-state `RY(x₁) ⊗ RY(x₂)` or `(b)` Havlicek et al. (2019) `ZZFeatureMap`.
   - Kernel $K(x, x') = |\langle \phi(x) | \phi(x') \rangle|^2$ is fed into the exact same SMO SVM solver as Linear and RBF kernels.
   - For `(a)`, $K(x, x') = \cos^2(\Delta x_1 / 2)\cos^2(\Delta x_2 / 2)$, which is classically tractable.

2. **Variational Quantum Classifier & Parameter-Shift Rule**
   - Output $f(x; \theta) = \langle Z_0 \rangle \in [-1, 1]$, class prediction $\text{sign}(f(x; \theta))$, MSE loss $\mathcal{L}(\theta) = \frac{1}{N}\sum_i (f(x_i; \theta) - y_i)^2$ on $y_i \in \{-1, +1\}$.
   - Exact gradient via the parameter-shift rule:
     $$\frac{\partial f}{\partial \theta_k} = \frac{1}{2}\left[f\left(\theta_k + \frac{\pi}{2}\right) - f\left(\theta_k - \frac{\pi}{2}\right)\right]$$
   - Updated with Adam inside `src/workers/vqc.worker.ts`.

3. **Barren Plateaus**
   - McClean et al. (2018) ansatz: `RY(π/4)` on all $n$ qubits, followed by $L$ layers of random-axis rotations (`RX`/`RY`/`RZ`) with uniform random angles and a `CZ` ladder.
   - Unbiased sample variance $\text{Var}[\partial_{\theta_0} C]$ over 200 independent random initializations for $n \in [2, 10]$.
   - Global cost $C_G = 1 - P(|0\dots0\rangle)$ vs. Local cost $C_L = 1 - \frac{1}{n}\sum_{q=0}^{n-1} P(q = |0\rangle)$ (Cerezo et al. 2021).

---

## Simulation Limitations

- **Ideal noiseless simulation:** Amplitudes are exact `Float64Array` values with no gate errors, readout noise, or decoherence.
- **Classical cost & scale:** Simulating $n$ qubits requires $2^n$ complex amplitudes. Running 2–10 qubits in a browser does **not** establish classical hardness or quantum advantage.
- **Fair classical baselines:** All models share identical seeded train/test splits and training-only standardization. Classical RBF SVMs frequently match or outperform the small quantum models here.

---

## References

- V. Havlíček et al., *Supervised learning with quantum-enhanced feature spaces*, Nature 567, 209–212 (2019).
- J. R. McClean et al., *Barren plateaus in quantum neural network training landscapes*, Nature Communications 9, 4812 (2018).
- M. Cerezo et al., *Cost function dependent barren plateaus in shallow parametrized quantum circuits*, Nature Communications 12, 1791 (2021).
- M. Schuld & F. Petruccione, *Machine Learning with Quantum Computers*, Springer (2021).
- J. Platt, *Sequential Minimal Optimization: A Fast Algorithm for Training Support Vector Machines*, Microsoft Research (1998).
