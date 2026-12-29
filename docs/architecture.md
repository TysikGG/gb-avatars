# Rendering architecture

GB Avatars executes a complete real-time 3D vector graphics pipeline on the CPU, emitting valid, self-contained SVG strings on every frame. Below is the detailed mathematical formulation of each subsystem.

```
+-------------------------------------------------------------------------+
|                              INPUT LAYER                                |
|        Pointer (x, y)   *   Expression State   *   Poke Trajectory       |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                             PHYSICS ENGINE                              |
|   120Hz Sub-Stepped Harmonic Oscillators: d²x/dt² + 2ζω dx/dt + ω²x = 0 |
|   Frame-rate Independent Exponential Smoothing: ΔG = (G_t - G) * (1-β^k)|
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                             ROTATION & SO(3)                            |
|   Euler angles (p, y, r) -> Unit Quaternion q = [w, x, y, z]            |
|   Orthonormal Camera Basis: [M (forward), C (right), T (up)] in R³      |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                         GEOMETRY & 3D PROJECTION                        |
|   - QuickHull 3D Mesh: Front Face + Bevel Contour + Back Face Extrusion |
|   - Dynamic Perspective Eye Dilation: Scale = (s/c)^l                   |
|   - Exponential Coordinates: P_surf = cos(l) M + (sin(l)/l)(x T + y C)  |
|   - Horizon Arc Clipping: Analytical Great-Circle Intersection at Z = 0 |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                        ANALYTICAL SVG RASTERIZER                        |
|   - 2D Cubic Bézier Decomposition: [p0, p1, p2, p3]                     |
|   - Dual-Tone Dual Linear & Radial Gradient Lighting                    |
|   - Clean SVG String Serialization: <svg><path fill-rule="evenodd" ...  |
+-------------------------------------------------------------------------+
```

### 1. Pointer Normalization & Gaze Estimation

Given screen bounding rectangle dimensions $(w, h)$ and pointer coordinates $(x, y)$, normalized gaze coordinates $(G_x, G_y) \in [-1, 1]^2$ are derived using the avatar radius $r$:

$$r = \max(w, 1) \cdot \text{scale}$$

$$G_x = \text{clamp}\left(\frac{x - c_x}{r}, -1, 1\right), \quad G_y = \text{clamp}\left(-\frac{y - c_y}{r}, -1, 1\right)$$

*(Notice $G_y$ is inverted such that $+1$ represents looking upward).*

To guarantee buttery motion across variable refresh rates ($60\text{Hz}, 120\text{Hz}, 144\text{Hz}, 240\text{Hz}$), gaze is smoothed using frame-rate independent exponential decay:

$$\beta = 0.86, \quad \Delta t_{\text{ref}} = \frac{1}{60}\,\text{s}$$

$$\text{blend} = 1 - \beta^{\frac{\Delta t}{\Delta t_{\text{ref}}}}$$

$$G_{t} \leftarrow G_{t-1} + (G_{\text{target}} - G_{t-1}) \cdot \text{blend}$$

---

### 2. SO(3) Rotations & Quaternions

Head orientation is governed by Euler angles $(\text{pitch}, \text{yaw}, \text{roll})$ converted to a unit quaternion $\mathbf{q} \in \mathbb{H}$ to eliminate gimbal lock:

$$\mathbf{q} = \begin{bmatrix} w \\ x \\ y \\ z \end{bmatrix} = \begin{bmatrix}
\cos\frac{p}{2}\cos\frac{y}{2}\cos\frac{r}{2} + \sin\frac{p}{2}\sin\frac{y}{2}\sin\frac{r}{2} \\
\sin\frac{p}{2}\cos\frac{y}{2}\cos\frac{r}{2} - \cos\frac{p}{2}\sin\frac{y}{2}\sin\frac{r}{2} \\
\cos\frac{p}{2}\sin\frac{y}{2}\cos\frac{r}{2} + \sin\frac{p}{2}\cos\frac{y}{2}\sin\frac{r}{2} \\
\cos\frac{p}{2}\cos\frac{y}{2}\sin\frac{r}{2} - \sin\frac{p}{2}\sin\frac{y}{2}\cos\frac{r}{2}
\end{bmatrix}$$

From $\mathbf{q}$, the $3 \times 3$ orthonormal camera frame matrix is extracted:

$$\mathbf{R} = \begin{bmatrix} \mathbf{M} & \mathbf{C} & \mathbf{T} \end{bmatrix}$$

Where:
- $\mathbf{M} \in \mathbb{R}^3$: Major forward gaze vector (normal to face).
- $\mathbf{C} \in \mathbb{R}^3$: Co-tangent right vector.
- $\mathbf{T} \in \mathbb{R}^3$: Tangent up vector.

---

### 3. 120Hz Sub-Stepped Spring Oscillators

Physical reactions (bounces, head nods, pokes) are modeled by continuous damped harmonic oscillator differential equations:

$$\ddot{x} + 2\zeta\omega \dot{x} + \omega^2 (x - x_{\text{target}}) = 0$$

Where $\omega$ is natural angular frequency and $\zeta$ is damping ratio.

To prevent numerical energy explosion when frame times fluctuate (e.g. background tab switching), the engine runs a numerical sub-stepping loop with fixed $\Delta t_{\text{sub}} = 1/120\,\text{s} \approx 8.33\,\text{ms}$:

$$v_{t+\Delta t} = v_t + \left(-2\zeta\omega v_t - \omega^2 (x_t - x_{\text{target}})\right) \Delta t_{\text{sub}}$$

$$x_{t+\Delta t} = x_t + v_{t+\Delta t} \Delta t_{\text{sub}}$$

---

### 4. Dynamic Perspective Eye Dilation

A defining visual characteristic of the engine is perspective disparity: as the avatar turns left or right, the eye facing the observer dilates while the eye turned away contracts.

This is governed by an empirical power-law ratio parameterized by standard eye scale constants $s = 0.54$, $c = 0.36$, and yaw limit angle $X_r = 20^\circ$:

$$l = \frac{1 + \text{clamp}(\text{yaw} / X_r, -1, 1)}{2} \in [0, 1]$$

$$\text{scale}_{\text{left}} = \left(\frac{c}{s}\right)^l, \quad \text{scale}_{\text{right}} = \left(\frac{s}{c}\right)^l$$

*At maximum yaw turn, the near eye grows by factor $\times 1.5$ while the far eye shrinks to factor $\times 0.67$, creating pronounced 3D volumetric depth without any 3D perspective camera matrix.*

---

### 5. Geodesic Surface Projection & Horizon Arc Clipping

Eyes are not flat 2D decals; they are geodesically mapped onto the curved surface manifold using exponential map coordinates on the unit sphere $S^2$:

$$l = \sqrt{x^2 + y^2}, \quad m = \begin{cases} \frac{\sin(l)}{l} & l > 10^{-12} \\ 1 & l \le 10^{-12} \end{cases}, \quad h = \cos(l)$$

$$\mathbf{P}_{\text{surface}} = h \cdot \mathbf{M} + m \cdot (x \cdot \mathbf{T} + y \cdot \mathbf{C})$$

**Horizon Clipping**: If any vertex of an eye polygon rotates behind the silhouette horizon plane ($Z_{\text{camera}} \le 0$), it is analytically clipped against the great circle horizon arc:

$$\mathbf{P}_{\text{horizon}} = \frac{\mathbf{P} - (\mathbf{P} \cdot \mathbf{M})\mathbf{M}}{\|\mathbf{P} - (\mathbf{P} \cdot \mathbf{M})\mathbf{M}\|}$$

The resulting clipped polygon is dissolved and converted into a continuous SVG path, guaranteeing that eyes never glitch or penetrate backward through the head.

---

### 6. QuickHull 3D Mesh Extrusion & Beveling

For custom shapes or SVG paths, the engine generates full 3D geometry in memory:
1. **Contour Extraction**: The 2D path is discretized into $N$ boundary vertices.
2. **Bevel Loop Construction**: A concentric offset boundary is computed by displacing vertices along their vertex normals by bevel radius $b$.
3. **Face Construction**:
   - Front cap polygon at $+Z$.
   - Bevel quad strip bridging cap to bevel ring.
   - Side extrusion quad strip extending from front bevel to back bevel at $-Z$.
   - Back cap polygon at $-Z$.
4. **3D QuickHull**: A 3D convex hull algorithm triangulates non-convex geometries and generates continuous front/back boundary loops.

---

### 7. Natural Eyelid Blinking Mechanics

Eyelid state $y_{\text{lid}} \in [0.03, 1.0]$ scales vertical eye coordinates directly in the projection kernel:

$$y_{\text{projected}} = y \cdot y_{\text{lid}}$$

During an organic blink:
1. **Closing Phase**: Uses non-linear smoothstep cubic interpolation: $y_{\text{lid}}(t) = 1 - 0.97 \cdot (3t^2 - 2t^3)$.
2. **Peak Hold**: Clamps at minimum slit height $y_{\text{lid}} = 0.03$ for $35\,\text{ms}$.
3. **Reopening Bounce**: Uses an elastic overshoot curve reaching $y_{\text{lid}} = 1.06$ before settling back to $1.00$.
