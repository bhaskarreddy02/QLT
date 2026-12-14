# Kaggle Writeup — Quantum Playground

## Team: FernandoIsFasterThanYou
- **24BPS1094** — Bhaskar Reddy
- **24BAI1644** — Prabodh Chandra

## Links
- **Live Demo:** https://quantumai-puce.vercel.app/
- **Source Repository:** https://github.com/bhaskarreddy02/QLT

---

## 1. Problem Statement
Quantum Machine Learning (QML) is often presented either as inaccessible linear algebra or as hype promising automatic "quantum advantage." For someone who understands basic classical ML (like SVMs, kernels, and gradient descent) but has no quantum background, it is hard to build intuition for:
1. How a quantum circuit acts as a feature map and kernel.
2. How variational quantum circuits are trained and why initialization and data re-uploading matter.
3. Why scaling up variational circuits runs into **barren plateaus**.

**Quantum Playground** is an interactive, zero-backend web tutorial that lets learners experiment with real, live-computed quantum simulations alongside fair classical baselines.

---

## 2. Approach & Architecture
We built a strict TypeScript + React + Plotly + Web Worker application where **every metric, boundary, loss curve, and variance point is computed live in the browser**:
- **Statevector Simulator (`1–10` qubits):** `Float64Array`-backed simulator with LSB qubit-0 indexing, unitary gates (`H`, `X`, `Y`, `Z`, `RX`, `RY`, `RZ`, `CNOT`, `CZ`), Pauli-string expectation values, and seeded measurement sampling (`Mulberry32`).
- **Fair Classical Baselines:** Custom Sequential Minimal Optimization (SMO) SVM solver supporting Linear, RBF, and Precomputed Quantum Kernels on identical seeded train/test splits and training-only standardization.
- **Interactive Learning Flow & Sandbox Tools:**
  - **Interactive Basics:** Live mini-simulators for qubit superposition, CNOT entanglement, and single-shot measurement that auto-dismiss when exploring the story.
  - **The Problem:** Linear SVM failing on non-linearly separable data (`Circles`, `XOR`).
  - **Quantum Kernels:** `RY` product-state encoding vs. `ZZFeatureMap` (Havlicek et al. 2019), side-by-side Linear/RBF/Quantum boundaries, class-sorted kernel heatmap, live feature-map circuit diagram, and animated 2D-to-3D expectation-value projection.
  - **Variational Circuits:** 2-qubit VQC with depth `1–6`, data re-uploading toggle, exact parameter-shift gradients, Adam optimizer in a Web Worker, live SVG circuit diagram, manual parameter sliders, 2D loss slice, and *"Try 10 random starts"*.
  - **Barren Plateaus:** McClean et al. (2018) 200-initialization variance sweep across 2–10 qubits in a Web Worker, Global vs. Local cost toggle (Cerezo et al. 2021), and side-by-side 2D landscapes at 2 vs. 8 qubits on an identical `[0, 1]` color scale.
  - **Circuit Explorer & Leaderboard:** LTspice-style clickable schematic gate editor (`1–3` qubits) and live 4-model benchmark table.

---

## 3. Screenshots
- `[Screenshot 1: Interactive Quantum ML Basics & The Problem (Linear SVM on Circles)]`
- `[Screenshot 2: Quantum Kernels — Side-by-side Linear, RBF, and Quantum Kernel boundaries + Kernel Heatmap + 3D Projection]`
- `[Screenshot 3: Variational Circuits — Live VQC training with Circuit Diagram, Manual Sliders, and 2D Loss Slice]`
- `[Screenshot 4: Barren Plateaus — 200-Init Log-Scale Gradient Variance Sweep (Global vs. Local) & 2 vs. 8 Qubit Landscapes]`
- `[Screenshot 5: LTspice-style Circuit Explorer & Classical vs. Quantum Leaderboard]`

---

## 4. Key Experimental Findings
All numbers below are exported directly from our simulator (`seed=42`, `noise=0.1`, 75/25 train/test split, training-only standardization; see `kaggle-dataset/`):

1. **Classical RBF SVMs remain strong baselines:** On 2D benchmarks, the classical RBF SVM (`γ=1.2, C=2.0`) achieved **100.0% test accuracy on `Circles`**, **96.0% on `XOR`**, and **100.0% on `Moons`**, outperforming the un-tuned 2-qubit `ZZFeatureMap` (`reps=2`) Quantum Kernel SVM (`32.0%`, `44.0%`, and `72.0%` test accuracy respectively). We report this honestly rather than tuning quantum models on test data.
2. **Entanglement and data re-uploading drive expressivity:** Unentangled `RY(x₁) ⊗ RY(x₂)` encoding is classically tractable ($\cos^2(\Delta x_1/2)\cos^2(\Delta x_2/2)$). On the Variational Quantum Classifier (`depth=2`, data re-uploading ON, 35 Adam steps at `lr=0.1`), test accuracy reached **96.0% on `Circles`** and **80.0% on `Moons`**.
3. **Initialization sensitivity is real:** Running 10 random starts on the VQC produces different final MSE losses, illustrating non-convex quantum loss landscapes.
4. **Barren plateaus are statistical:** Across 200 random McClean et al. (2018) initializations (`depth=4`), Global cost gradient sample variance decayed from `1.45e-2` (2 qubits) to `9.98e-7` (10 qubits), while Local cost decayed much more gradually from `1.04e-2` (2 qubits) to `4.30e-4` (10 qubits).

---

## 5. Limitations
- **Noiseless simulation:** Ideal `Float64Array` statevector math omits gate errors, readout noise, and decoherence.
- **Small qubit scale (1–10 qubits):** Browser simulation is classically tractable at this scale and does not demonstrate quantum advantage.
- **Educational scope:** Designed to build honest intuition rather than benchmark physical NISQ hardware.
