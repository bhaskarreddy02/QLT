# Kaggle Writeup Draft — Quantum Playground

## Links
- **Live Demo:** https://quantumai-puce.vercel.app/
- **Source Repository:** https://github.com/bhaskarreddy02/QLT

---

## 1. Problem Statement
Quantum Machine Learning (QML) is often presented either as inaccessible linear algebra or as hype promising automatic "quantum advantage." For someone who understands basic classical ML (like SVMs, kernels, and gradient descent) but has no quantum background, it is hard to build intuition for:
1. How a quantum circuit acts as a feature map and kernel.
2. How variational quantum circuits are trained and why initialization / data re-uploading matter.
3. Why scaling up variational circuits runs into **barren plateaus**.

**Quantum Playground** is an interactive, zero-backend, 4-chapter tutorial that lets learners experiment with real, live-computed quantum simulations alongside fair classical baselines.

---

## 2. Approach & Architecture
We built a strict TypeScript + React + Plotly + Web Worker application where **every metric, boundary, loss curve, and variance point is computed live in the browser**:
- **Statevector Simulator (`1–10` qubits):** `Float64Array`-backed simulator with LSB qubit-0 indexing, unitary gates (`H`, `X`, `Y`, `Z`, `RX`, `RY`, `RZ`, `CNOT`, `CZ`), Pauli-string expectation values, and seeded measurement sampling (`Mulberry32`).
- **Fair Classical Baselines:** Custom Sequential Minimal Optimization (SMO) SVM solver supporting Linear, RBF, and Precomputed Quantum Kernels on identical seeded train/test splits and training-only standardization.
- **Four Guided Chapters + Sandbox Tools:**
  - **Chapter 1 ("The Problem"):** Linear SVM failing on concentric circles.
  - **Chapter 2 ("Feature Maps & Quantum Kernels"):** `RY` product-state encoding vs. `ZZFeatureMap` (Havlicek et al. 2019), side-by-side Linear/RBF/Quantum boundaries, class-sorted kernel heatmap, and animated 2D→3D expectation-value projection.
  - **Chapter 3 ("Train a Variational Circuit"):** 2-qubit VQC with depth `1–6`, data re-uploading toggle, exact parameter-shift gradients, Adam optimizer in a Web Worker, live SVG circuit diagram, manual parameter sliders, 2D loss slice, and *"Try 10 random starts"*.
  - **Chapter 4 ("Barren Plateaus"):** McClean et al. (2018) 200-initialization variance sweep across 2–10 qubits in a Web Worker, Global vs. Local cost toggle (Cerezo et al. 2021), and side-by-side 2D landscapes at 2 vs. 8 qubits on an identical `[0, 1]` color scale.
  - **Circuit Explorer & Leaderboard:** Interactive 1–3 qubit gate playground and live 4-model benchmark table.

---

## 3. Screenshots
- `[Screenshot 1: Chapter 1 — Linear SVM failing on concentric circles]`
- `[Screenshot 2: Chapter 2 — Side-by-side Linear, RBF, and Quantum Kernel boundaries + Kernel Heatmap + 3D Projection]`
- `[Screenshot 3: Chapter 3 — Live VQC training with Circuit Diagram, Manual Sliders, and 2D Loss Slice]`
- `[Screenshot 4: Chapter 4 — 200-Init Log-Scale Gradient Variance Sweep (Global vs. Local) & 2 vs. 8 Qubit Landscapes]`
- `[Screenshot 5: Circuit Explorer & Classical vs. Quantum Leaderboard]`

---

## 4. Key Experimental Findings
1. **Classical RBF SVMs remain strong baselines:** On 2D `circles`, `xor`, and `moons` benchmarks, a well-tuned classical RBF SVM routinely matches or outperforms small 2-qubit quantum kernels and variational circuits.
2. **Entanglement and data re-uploading drive expressivity:** Unentangled `RY(x₁) ⊗ RY(x₂)` encoding is classically tractable ($\cos^2(\Delta x_1/2)\cos^2(\Delta x_2/2)$), whereas `ZZFeatureMap` and data re-uploading enable curved decision boundaries on non-linearly separable datasets.
3. **Initialization sensitivity is real:** Running 10 random starts on the VQC produces noticeably different final MSE losses, illustrating non-convex quantum loss landscapes.
4. **Barren plateaus are statistical:** Across 200 random initializations, global-cost gradient variance drops sharply with qubit count on a log scale, while local costs retain larger variance at shallow depths.

---

## 5. Limitations
- **Noiseless simulation:** Ideal `Float64Array` statevector math omits gate errors, readout noise, and decoherence.
- **Small qubit scale (1–10 qubits):** Browser simulation is classically tractable at this scale and does not demonstrate quantum advantage.
- **Educational scope:** Designed to build honest intuition rather than benchmark NISQ hardware.
