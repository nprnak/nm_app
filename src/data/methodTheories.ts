export interface MethodTheory {
  objective: string;
  theoryMarkdown: string;
  algorithmSteps: string[];
  conditionsAndError: string;
  pitfalls: string;
  manualSectionId: string;
}

export const METHOD_THEORIES: Record<string, MethodTheory> = {
  'linear-regression': {
    manualSectionId: 'num-1',
    objective: 'Fit the straight line $y = a + bx$ to $n$ observed data points $(x_i, y_i)$ by minimizing the sum of squared vertical residuals.',
    theoryMarkdown: `
Minimizing the least-squares objective function $S(a, b) = \\sum_{i=1}^{n} (y_i - a - bx_i)^2$ by setting $\\frac{\\partial S}{\\partial a} = 0$ and $\\frac{\\partial S}{\\partial b} = 0$ yields the two **normal equations**:

$$n a + b\\sum x_i = \\sum y_i$$
$$a\\sum x_i + b\\sum x_i^2 = \\sum x_i y_i$$

Solving simultaneously gives the closed-form slope $b$ and intercept $a$:

$$b = \\frac{n\\sum x_i y_i - (\\sum x_i)(\\sum y_i)}{n\\sum x_i^2 - (\\sum x_i)^2}, \\qquad a = \\frac{\\sum y_i - b\\sum x_i}{n}$$

Goodness of fit is measured by the **coefficient of determination** $R^2 = 1 - \\frac{\\sum (y_i - \\hat{y}_i)^2}{\\sum (y_i - \\bar{y})^2}$.
`,
    algorithmSteps: [
      'Read n paired observations (xᵢ, yᵢ) and verify equal array lengths.',
      'Accumulate Σx, Σy, Σx², and Σxy across all points.',
      'Compute denominator D = n·Σx² − (Σx)²; halt if D = 0.',
      'Calculate slope b and y-intercept a from the normal equations.',
      'Evaluate predicted values ŷᵢ = a + bxᵢ, residuals, RMSE, and R².',
    ],
    conditionsAndError: 'Requires $n \\ge 2$ and non-identical $x_i$ values so $n\\sum x_i^2 - (\\sum x_i)^2 \\ne 0$. Sensitive to extreme outliers due to squared residuals.',
    pitfalls: 'Ensure x and y arrays have matching length and watch for near-collinear x values causing division by near-zero variance.',
  },
  'exponential-regression': {
    manualSectionId: 'num-2',
    objective: 'Fit the exponential model $y = a e^{bx}$ to growth or decay data by transforming the equation into linear form.',
    theoryMarkdown: `
Taking the natural logarithm of both sides of $y = a e^{bx}$ linearizes the model:

$$\\ln(y) = \\ln(a) + bx$$

Let $Y_i = \\ln(y_i)$ and $A = \\ln(a)$. Applying standard linear least squares to $(x_i, Y_i)$ gives:

$$b = \\frac{n\\sum x_i Y_i - (\\sum x_i)(\\sum Y_i)}{n\\sum x_i^2 - (\\sum x_i)^2}, \\qquad A = \\frac{\\sum Y_i - b\\sum x_i}{n}, \\qquad a = e^{A}$$
`,
    algorithmSteps: [
      'Verify every yᵢ > 0 so ln(yᵢ) is real-valued.',
      'Transform Yᵢ = ln(yᵢ) for i = 1…n.',
      'Compute linear least-squares slope b and intercept A = ln(a) on (xᵢ, Yᵢ).',
      'Recover scaling constant a = exp(A) and compute original-space R² and residuals.',
    ],
    conditionsAndError: 'Strictly requires $y_i > 0$ for all observations because $\\ln(y_i)$ is undefined for $y_i \\le 0$.',
    pitfalls: 'Do not confuse R² computed on transformed ln(y) with R² on the original y scale.',
  },
  'power-regression': {
    manualSectionId: 'num-3',
    objective: 'Fit a power-law relationship $y = a x^b$ using log-log linearization.',
    theoryMarkdown: `
Taking the natural logarithm of both sides of $y = a x^b$ yields a linear relation in log-log coordinates:

$$\\ln(y) = \\ln(a) + b\\ln(x)$$

Setting $X_i = \\ln(x_i)$, $Y_i = \\ln(y_i)$, and $A = \\ln(a)$:

$$b = \\frac{n\\sum X_i Y_i - (\\sum X_i)(\\sum Y_i)}{n\\sum X_i^2 - (\\sum X_i)^2}, \\qquad a = \\exp\\left(\\frac{\\sum Y_i - b\\sum X_i}{n}\\right)$$
`,
    algorithmSteps: [
      'Verify every xᵢ > 0 and yᵢ > 0.',
      'Transform both coordinates: Xᵢ = ln(xᵢ) and Yᵢ = ln(yᵢ).',
      'Fit linear regression Y = A + bX in log-log space.',
      'Recover a = eᴬ and reconstruct y = a·xᵇ.',
    ],
    conditionsAndError: 'Requires $x_i > 0$ and $y_i > 0$ for all $i$. Ideal for scaling laws, physics, and polynomial monomial relationships.',
    pitfalls: 'Zero or negative x/y inputs produce NaN when computing logarithms.',
  },
  'quadratic-regression': {
    manualSectionId: 'num-4',
    objective: 'Fit a degree-2 parabola $y = a + bx + cx^2$ by solving a $3\\times 3$ system of normal equations.',
    theoryMarkdown: `
Minimizing $S(a, b, c) = \\sum_{i=1}^{n} (y_i - a - bx_i - cx_i^2)^2$ produces the symmetric $3\\times 3$ linear system:

$$\\begin{bmatrix} n & \\sum x_i & \\sum x_i^2 \\\\ \\sum x_i & \\sum x_i^2 & \\sum x_i^3 \\\\ \\sum x_i^2 & \\sum x_i^3 & \\sum x_i^4 \\end{bmatrix} \\begin{bmatrix} a \\\\ b \\\\ c \\end{bmatrix} = \\begin{bmatrix} \\sum y_i \\\\ \\sum x_i y_i \\\\ \\sum x_i^2 y_i \\end{bmatrix}$$

Solving this linear system via Gaussian elimination yields $(a, b, c)$.
`,
    algorithmSteps: [
      'Verify at least n ≥ 3 distinct xᵢ values.',
      'Compute power sums Σx, Σx², Σx³, Σx⁴ and cross sums Σy, Σxy, Σx²y.',
      'Assemble the 3×3 normal matrix and right-hand vector.',
      'Solve for [a, b, c] using Gaussian elimination with partial pivoting.',
    ],
    conditionsAndError: 'Requires at least 3 distinct $x$ nodes; otherwise the $3\\times 3$ normal matrix is singular.',
    pitfalls: 'High-degree polynomial fits can become ill-conditioned when x values are large; center/scale x if needed.',
  },
  'bisection': {
    manualSectionId: 'num-5',
    objective: 'Locate a root of $f(x) = 0$ inside a bracketing interval $[a, b]$ by repeatedly halving the interval.',
    theoryMarkdown: `
By the **Intermediate Value Theorem**, if $f$ is continuous on $[a, b]$ and $f(a)\\cdot f(b) < 0$, at least one root lies inside $(a, b)$. The midpoint is:

$$c = \\frac{a + b}{2}$$

If $f(a)\\cdot f(c) < 0$, the root lies in $[a, c]$; otherwise it lies in $[c, b]$. After $k$ steps, the maximum absolute error is bounded by:

$$|x^* - c_k| \\le \\frac{b - a}{2^k}$$
`,
    algorithmSteps: [
      'Choose a and b such that f(a)·f(b) < 0.',
      'Compute midpoint c = (a + b) / 2 and evaluate f(c).',
      'Check stopping criterion: |f(c)| < tol or |b − a|/2 < tol.',
      'Replace b = c if f(a)·f(c) < 0, else replace a = c, and repeat.',
    ],
    conditionsAndError: 'Guaranteed **linear convergence** (factor $1/2$ per iteration). Needs $\\lceil \\log_2((b-a)/\\varepsilon)\\rceil$ iterations for accuracy $\\varepsilon$.',
    pitfalls: 'Fails to start if f(a) and f(b) have the same sign (e.g., even-multiplicity tangent roots like x² = 0).',
  },
  'false-position': {
    manualSectionId: 'num-6',
    objective: 'Accelerate bracketing root-finding by intersecting the secant chord between $(a, f(a))$ and $(b, f(b))$ with the x-axis.',
    theoryMarkdown: `
Instead of blindly taking the midpoint, **Regula Falsi** connects $(a, f(a))$ and $(b, f(b))$ with a straight line and computes its x-intercept:

$$c = \\frac{a f(b) - b f(a)}{f(b) - f(a)} = b - f(b)\\frac{b - a}{f(b) - f(a)}$$

Because the bracket condition $f(a)\\cdot f(b) < 0$ is preserved at every step, convergence is always guaranteed.
`,
    algorithmSteps: [
      'Verify f(a)·f(b) < 0 on initial interval [a, b].',
      'Compute weighted chord root c = (a·f(b) − b·f(a)) / (f(b) − f(a)).',
      'Stop if |f(c)| < tol or step change < tol.',
      'Update either a = c or b = c to maintain opposite endpoint signs.',
    ],
    conditionsAndError: 'Linear convergence, usually faster than Bisection, though one endpoint may remain fixed on strongly convex/concave curves.',
    pitfalls: 'When one endpoint stagnates, |b − a| does not shrink to zero; measure |cₙ − cₙ₋₁| or |f(c)| instead.',
  },
  'secant': {
    manualSectionId: 'num-7',
    objective: 'Find a root of $f(x) = 0$ without needing derivatives by approximating $f\'(x_n)$ using two prior points.',
    theoryMarkdown: `
Replacing the derivative $f'(x_n)$ in Newton's method by the backward finite difference $\\frac{f(x_n) - f(x_{n-1})}{x_n - x_{n-1}}$ gives the **Secant recurrence**:

$$x_{n+1} = x_n - f(x_n)\\frac{x_n - x_{n-1}}{f(x_n) - f(x_{n-1})}$$

Unlike False Position, the Secant method always keeps the two most recent iterates $(x_{n-1}, x_n)$ and does not enforce opposite signs.
`,
    algorithmSteps: [
      'Start with two distinct initial guesses x₀ and x₁.',
      'Evaluate f(x₀) and f(x₁); abort if f(x₁) − f(x₀) = 0.',
      'Compute x₂ = x₁ − f(x₁)(x₁ − x₀) / (f(x₁) − f(x₀)).',
      'Check |x₂ − x₁| < tol or |f(x₂)| < tol; shift x₀ ← x₁, x₁ ← x₂.',
    ],
    conditionsAndError: 'Superlinear convergence of order $\\phi = \\frac{1 + \\sqrt{5}}{2} \\approx 1.618$ (golden ratio). Does not guarantee convergence if starting points are poor.',
    pitfalls: 'Division by zero occurs if f(xₙ) = f(xₙ₋₁) on flat regions of the curve.',
  },
  'newton-raphson': {
    manualSectionId: 'num-8',
    objective: 'Achieve rapid quadratic convergence to a root of $f(x) = 0$ using tangent-line linearization.',
    theoryMarkdown: `
Expanding $f(x_{n+1}) \\approx f(x_n) + f'(x_n)(x_{n+1} - x_n) = 0$ via first-order Taylor series yields the **Newton-Raphson formula**:

$$x_{n+1} = x_n - \\frac{f(x_n)}{f'(x_n)}$$

Geometrically, $x_{n+1}$ is the x-intercept of the tangent line to $y = f(x)$ at $(x_n, f(x_n))$.
`,
    algorithmSteps: [
      'Select an initial guess x₀ close to the root and supply or differentiate f′(x).',
      'Evaluate f(xₙ) and f′(xₙ); halt if |f′(xₙ)| is near zero.',
      'Update xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ).',
      'Terminate when |xₙ₊₁ − xₙ| < tol or |f(xₙ₊₁)| < tol.',
    ],
    conditionsAndError: '**Quadratic convergence** ($e_{n+1} \\propto e_n^2$) for simple roots where $f\'(x^*) \\ne 0$. Multiplicity $>1$ drops order to linear.',
    pitfalls: 'Diverges or jumps wildly if f′(xₙ) ≈ 0 near a local extremum or inflection point.',
  },
  'newton-forward': {
    manualSectionId: 'num-9',
    objective: 'Construct a forward difference table and interpolate $y(x)$ near the beginning of an equally spaced dataset.',
    theoryMarkdown: `
For equally spaced nodes $x_i = x_0 + i h$, define the forward difference operator $\\Delta y_i = y_{i+1} - y_i$ and $\\Delta^k y_i = \\Delta^{k-1} y_{i+1} - \\Delta^{k-1} y_i$. With dimensionless parameter $p = \\frac{x - x_0}{h}$:

$$P(x) = y_0 + p\\Delta y_0 + \\frac{p(p-1)}{2!}\\Delta^2 y_0 + \\frac{p(p-1)(p-2)}{3!}\\Delta^3 y_0 + \\cdots$$
`,
    algorithmSteps: [
      'Verify uniform spacing h = x₁ − x₀ across all sorted nodes.',
      'Build the n×n forward difference table Δᵏyᵢ column by column.',
      'Compute p = (x − x₀) / h.',
      'Accumulate terms along the top diagonal Δ⁰y₀, Δ¹y₀, Δ²y₀, …',
    ],
    conditionsAndError: 'Requires **equally spaced** $x$ nodes. Most accurate when $x$ lies near the start of the table ($0 \\le p \\le 1$).',
    pitfalls: 'Cannot be applied directly to unequally spaced data (use Lagrange or Divided Difference instead).',
  },
  'newton-backward': {
    manualSectionId: 'num-11',
    objective: 'Construct a backward difference table and interpolate $y(x)$ near the end of an equally spaced dataset.',
    theoryMarkdown: `
For equally spaced nodes $x_i = x_0 + i h$, define backward differences $\\nabla y_i = y_i - y_{i-1}$ and $\\nabla^k y_i = \\nabla^{k-1} y_i - \\nabla^{k-1} y_{i-1}$. Using $p = \\frac{x - x_n}{h}$:

$$P(x) = y_n + p\\nabla y_n + \\frac{p(p+1)}{2!}\\nabla^2 y_n + \\frac{p(p+1)(p+2)}{3!}\\nabla^3 y_n + \\cdots$$
`,
    algorithmSteps: [
      'Verify uniform spacing h across sorted nodes.',
      'Build the backward difference table ∇ᵏyᵢ.',
      'Compute p = (x − xₙ) / h (typically negative inside the last interval).',
      'Sum terms along the bottom diagonal yₙ, ∇yₙ, ∇²yₙ, …',
    ],
    conditionsAndError: 'Requires **equally spaced** $x$ nodes. Best suited for queries near the end of the table ($-1 \\le p \\le 0$).',
    pitfalls: 'Remember that p is negative for x < xₙ and the binomial numerators use p(p+1)(p+2)… with plus signs.',
  },
  'lagrange': {
    manualSectionId: 'num-13',
    objective: 'Construct the unique degree-$(n-1)$ interpolating polynomial passing through $n$ arbitrarily spaced points.',
    theoryMarkdown: `
The **Lagrange interpolating polynomial** expresses $P(x)$ as a linear combination of basis polynomials $L_i(x)$ satisfying $L_i(x_j) = \\delta_{ij}$:

$$P(x) = \\sum_{i=0}^{n-1} y_i L_i(x), \\qquad L_i(x) = \\prod_{\\substack{j=0 \\\\ j \\ne i}}^{n-1} \\frac{x - x_j}{x_i - x_j}$$
`,
    algorithmSteps: [
      'Ensure all xᵢ nodes are distinct.',
      'For each i = 0…n−1, compute the basis product Lᵢ(x) skipping j = i.',
      'Multiply by yᵢ and accumulate P(x) = Σ yᵢ·Lᵢ(x).',
    ],
    conditionsAndError: 'Works for **unequally spaced** nodes. Exact for any polynomial of degree $\\le n-1$.',
    pitfalls: 'High-degree Lagrange polynomials (large n) can oscillate violently between nodes (Runge’s phenomenon).',
  },
  'trapezoidal': {
    manualSectionId: 'num-14',
    objective: 'Approximate $\\int_a^b f(x)\\,dx$ by replacing the curve on each subinterval with a straight line segment.',
    theoryMarkdown: `
Dividing $[a, b]$ into $n$ subintervals of width $h = \\frac{b - a}{n}$ and summing trapezoid areas gives the **Composite Trapezoidal Rule**:

$$\\int_a^b f(x)\\,dx \\approx \\frac{h}{2}\\left[f(x_0) + 2\\sum_{i=1}^{n-1} f(x_i) + f(x_n)\\right]$$
`,
    algorithmSteps: [
      'Choose any integer subinterval count n ≥ 1 and compute h = (b − a) / n.',
      'Evaluate f(x₀) and f(xₙ) with weight 1, and interior nodes f(xᵢ) with weight 2.',
      'Multiply the weighted sum by h / 2.',
    ],
    conditionsAndError: 'Works for **any $n \\ge 1$**. Global truncation error is $O(h^2)$: doubling $n$ reduces error by roughly $4\\times$.',
    pitfalls: 'Less accurate on strongly curved integrands unless n is sufficiently large.',
  },
  'simpson-13': {
    manualSectionId: 'num-15',
    objective: 'Approximate $\\int_a^b f(x)\\,dx$ by fitting quadratic parabolas across pairs of subintervals.',
    theoryMarkdown: `
Fitting a quadratic polynomial through three consecutive nodes $(x_0, x_1, x_2)$ gives $\\frac{h}{3}[f_0 + 4f_1 + f_2]$. Repeating over $n$ (even) subintervals yields **Composite Simpson’s 1/3 Rule**:

$$\\int_a^b f(x)\\,dx \\approx \\frac{h}{3}\\left[f(x_0) + 4\\sum_{\\text{odd } i} f(x_i) + 2\\sum_{\\text{even } i} f(x_i) + f(x_n)\\right]$$
`,
    algorithmSteps: [
      'Ensure n is even (auto-increment n if odd).',
      'Compute h = (b − a) / n.',
      'Assign weights: endpoints = 1, odd interior indices = 4, even interior indices = 2.',
      'Multiply the weighted sum by h / 3.',
    ],
    conditionsAndError: 'Requires **$n$ to be even** (multiple of 2). Global error is $O(h^4)$ and integrates cubics exactly.',
    pitfalls: 'Using an odd number of subintervals breaks the parabolic pairing.',
  },
  'simpson-38': {
    manualSectionId: 'num-16',
    objective: 'Approximate $\\int_a^b f(x)\\,dx$ using cubic polynomials fitted across groups of 3 subintervals.',
    theoryMarkdown: `
Fitting a cubic through four equally spaced points gives **Simpson’s 3/8 Rule**. For $n$ divisible by 3:

$$\\int_a^b f(x)\\,dx \\approx \\frac{3h}{8}\\left[f_0 + 3f_1 + 3f_2 + 2f_3 + 3f_4 + 3f_5 + 2f_6 + \\cdots + f_n\\right]$$
`,
    algorithmSteps: [
      'Adjust n upward to the nearest multiple of 3.',
      'Compute h = (b − a) / n.',
      'Apply weights: 1 at endpoints, 2 when i is a multiple of 3, and 3 otherwise.',
      'Multiply by 3h / 8.',
    ],
    conditionsAndError: 'Requires **$n$ to be a multiple of 3**. Global error is $O(h^4)$, matching Simpson’s 1/3 order.',
    pitfalls: 'Applying 3/8 weights without n divisible by 3 misweights the final block.',
  },
  'boole': {
    manualSectionId: 'num-18',
    objective: 'Achieve 6th-order quadrature accuracy using 4th-degree (quartic) Newton-Cotes blocks.',
    theoryMarkdown: `
Integrating a 4th-degree polynomial across 4 subintervals gives **Boole’s Rule**. Across repeated 4-step blocks ($n$ multiple of 4):

$$\\int_a^b f(x)\\,dx \\approx \\frac{2h}{45}\\left[7f_0 + 32f_1 + 12f_2 + 32f_3 + 14f_4 + 32f_5 + \\cdots + 7f_n\\right]$$

Notice that interior boundary nodes shared by two adjacent 4-subinterval blocks receive weight $7 + 7 = 14$.
`,
    algorithmSteps: [
      'Round n up to a multiple of 4.',
      'Compute h = (b − a) / n.',
      'Apply block weights (7, 32, 12, 32, 7) with shared block boundaries summed to 14.',
      'Multiply total by 2h / 45.',
    ],
    conditionsAndError: 'Requires **$n$ to be a multiple of 4**. Global error is $O(h^6)$ and exact for polynomials up to degree 5.',
    pitfalls: 'Forgetting to combine shared boundary weights (7 + 7 = 14) on multi-block integrals underestimates the integral.',
  },
  'weddle': {
    manualSectionId: 'num-17',
    objective: 'Approximate $\\int_a^b f(x)\\,dx$ using high-accuracy 6-subinterval Newton-Cotes blocks.',
    theoryMarkdown: `
Modifying the 6th-degree Newton-Cotes coefficients for simpler integer weights yields **Weddle’s Rule** ($n$ multiple of 6):

$$\\int_a^b f(x)\\,dx \\approx \\frac{3h}{10}\\left[f_0 + 5f_1 + f_2 + 6f_3 + f_4 + 5f_5 + 2f_6 + \\cdots + f_n\\right]$$

Shared boundary nodes between adjacent 6-interval blocks take weight $1 + 1 = 2$.
`,
    algorithmSteps: [
      'Ensure n is a multiple of 6.',
      'Compute h = (b − a) / n.',
      'Assign repeating pattern (1, 5, 1, 6, 1, 5, 1) with shared boundaries weighted 2.',
      'Multiply weighted sum by 3h / 10.',
    ],
    conditionsAndError: 'Requires **$n$ to be a multiple of 6**. Global error is $O(h^6)$.',
    pitfalls: 'Like Boole’s rule, shared boundary nodes between blocks must be summed to weight 2.',
  },
  'gauss-normal': {
    manualSectionId: 'num-21',
    objective: 'Solve $Ax = b$ by reducing the augmented matrix $[A\\mid b]$ to upper-triangular form without row swaps.',
    theoryMarkdown: `
For each pivot row $i$, eliminate sub-diagonal entries $j > i$ in column $i$ using multiplier $m_{ji} = \\frac{M_{ji}}{M_{ii}}$:

$$R_j \\leftarrow R_j - m_{ji} R_i$$

Once $[U \\mid c]$ is upper triangular, recover unknowns from bottom to top via **back substitution**:

$$x_i = \\frac{1}{U_{ii}}\\left(c_i - \\sum_{j=i+1}^{n-1} U_{ij} x_j\\right)$$
`,
    algorithmSteps: [
      'Form the n × (n+1) augmented matrix M = [A | b].',
      'For i = 0…n−2, eliminate entries below M[i][i] via row operations.',
      'Solve for xₙ₋₁ up to x₀ using back substitution.',
    ],
    conditionsAndError: 'Fails immediately if any diagonal pivot $M_{ii} = 0$ and suffers round-off growth if $|M_{ii}|$ is very small.',
    pitfalls: 'Use partial or complete pivoting whenever pivots can be zero or ill-conditioned.',
  },
  'gauss-partial': {
    manualSectionId: 'num-23',
    objective: 'Stabilize Gaussian elimination by swapping the largest-magnitude element in column $i$ into the pivot position.',
    theoryMarkdown: `
Before eliminating column $i$, scan rows $r \\in \\{i, \\dots, n-1\\}$ to locate $r_{\\max} = \\arg\\max_r |M_{ri}|$ and swap row $i$ with row $r_{\\max}$.

Partial pivoting keeps multipliers $|m_{ji}| = \\left|\\frac{M_{ji}}{M_{ii}}\\right| \\le 1$, preventing round-off amplification.
`,
    algorithmSteps: [
      'At column i, find row r ≥ i maximizing |M[r][i]|.',
      'Swap row i and row r in the augmented matrix [A | b].',
      'Perform forward elimination and back substitution as usual.',
    ],
    conditionsAndError: 'Handles zero diagonal entries automatically whenever the matrix $A$ is nonsingular.',
    pitfalls: 'Row swaps change both A and b together; never swap rows in A without swapping b.',
  },
  'gauss-complete': {
    manualSectionId: 'num-24',
    objective: 'Maximize pivot magnitude across both rows and columns at every elimination step.',
    theoryMarkdown: `
At step $i$, **complete pivoting** searches the entire remaining $A$-submatrix $(r, c) \\in \\{i, \\dots, n-1\\}^2$ for the largest entry $|M_{rc}|$, swapping both row $i \\leftrightarrow r$ and column $i \\leftrightarrow c$.

Because column permutations reorder unknowns $x$, a permutation index array tracks which variable sits in each column so the final solution is unscrambled.
`,
    algorithmSteps: [
      'Initialize variable order tracker col = [0, 1, …, n−1].',
      'Find (r, c) ≥ (i, i) maximizing |M[r][c]|.',
      'Swap rows i ↔ r, swap columns i ↔ c, and update col[i] ↔ col[c].',
      'Eliminate, back-substitute, and permute back via col[].',
    ],
    conditionsAndError: 'Highest numerical stability among direct elimination variants; cost is $O(n^3)$ comparisons.',
    pitfalls: 'Forgetting to restore column permutations scrambles the variable order in x.',
  },
  'gauss-jordan': {
    manualSectionId: 'num-20',
    objective: 'Reduce $[A\\mid b]$ completely to $[I\\mid x]$ so the solution appears directly without back substitution.',
    theoryMarkdown: `
At each pivot $i$, normalize row $i$ by dividing by $M_{ii}$ so the pivot becomes $1$, then eliminate **all** entries both above and below column $i$:

$$R_i \\leftarrow \\frac{1}{M_{ii}} R_i, \\qquad R_j \\leftarrow R_j - M_{ji} R_i \\quad (j \\ne i)$$

At completion, $[A\\mid b] \\to [I \\mid x]$ directly.
`,
    algorithmSteps: [
      'Form augmented matrix [A | b].',
      'Scale pivot row i so M[i][i] = 1.',
      'Zero out column i in every row j ≠ i.',
      'Read solution directly from the last column.',
    ],
    conditionsAndError: 'Requires roughly $50\\%$ more operations ($n^3/2$ vs $n^3/3$) than standard Gauss elimination for a single $b$, but extends directly to computing $A^{-1}$.',
    pitfalls: 'Zero pivots require row pivoting before dividing row i.',
  },
  'matrix-inverse': {
    manualSectionId: 'num-25',
    objective: 'Compute $A^{-1}$ via Gauss-Jordan elimination on $[A\\mid I]$ and solve $Ax = b$ via $x = A^{-1}b$.',
    theoryMarkdown: `
Augmenting $A$ with the $n\\times n$ identity matrix $I$ and applying row operations that transform $A \\to I$ simultaneously transforms $I \\to A^{-1}$:

$$[A \\mid I] \\xrightarrow{\\text{Gauss-Jordan}} [I \\mid A^{-1}]$$

Once $A^{-1}$ is known, any linear system $Ax = b$ is solved by matrix-vector multiplication $x = A^{-1}b$.
`,
    algorithmSteps: [
      'Construct n × 2n augmented matrix [A | I].',
      'Apply Gauss-Jordan pivoting to turn the left n×n block into I.',
      'Extract A⁻¹ from the right n×n block and verify A·A⁻¹ = I.',
      'Compute x = A⁻¹·b.',
    ],
    conditionsAndError: 'A matrix is invertible if and only if $\\det(A) \\ne 0$ (no zero pivot during pivoted Gauss-Jordan).',
    pitfalls: 'In production numerical code, solving Ax = b via LU factorization is faster and more accurate than explicitly forming A⁻¹.',
  },
  'lu-factorization': {
    manualSectionId: 'num-29',
    objective: 'Factorize $A = LU$ into unit lower-triangular $L$ and upper-triangular $U$ to solve $Ax = b$ in two triangular sweeps.',
    theoryMarkdown: `
In **Doolittle’s LU decomposition**, $L$ has $1$s on its diagonal and stores the Gaussian elimination multipliers $L_{ji} = \\frac{U_{ji}}{U_{ii}}$, while $U$ is the resulting upper-triangular matrix:

$$A = LU \\implies L(Ux) = b$$

Solving proceeds in two fast $O(n^2)$ steps: **forward substitution** for $Ly = b$, followed by **back substitution** for $Ux = y$.
`,
    algorithmSteps: [
      'Initialize L = I and U = A.',
      'Eliminate below diagonal in U, recording multipliers into L[j][i].',
      'Solve Ly = b by forward substitution.',
      'Solve Ux = y by back substitution.',
    ],
    conditionsAndError: 'Extremely efficient when solving $Ax = b$ for multiple right-hand sides $b$, because $L$ and $U$ are computed once ($O(n^3/3)$) and reused ($O(n^2)$).',
    pitfalls: 'Without pivoting, a zero diagonal U[i][i] causes division by zero.',
  },
  'power-method': {
    manualSectionId: 'num-30',
    objective: 'Compute the largest-magnitude (dominant) eigenvalue $\\lambda_1$ and its eigenvector by repeated matrix multiplication.',
    theoryMarkdown: `
Starting from an initial nonzero vector $x^{(0)}$, repeatedly multiply by $A$ and normalize by the largest component:

$$y^{(k)} = A x^{(k)}, \\qquad \\lambda^{(k+1)} = \\max_i |y_i^{(k)}| \\text{ (signed)}, \\qquad x^{(k+1)} = \\frac{y^{(k)}}{\\lambda^{(k+1)}}$$

Because $A^k x^{(0)}$ amplifies the eigenvector along $\\lambda_1$ faster than all other modes, $x^{(k)}$ aligns with the dominant eigenvector.
`,
    algorithmSteps: [
      'Choose an initial nonzero vector x⁽⁰⁾.',
      'Compute y = A · x⁽ᵏ⁾.',
      'Extract dominant component λ as the eigenvalue estimate and normalize x⁽ᵏ⁺¹⁾ = y / λ.',
      'Stop when |λ⁽ᵏ⁺¹⁾ − λ⁽ᵏ⁾| < tol.',
    ],
    conditionsAndError: 'Linear convergence at rate $|\\lambda_2 / \\lambda_1|$. Slow when the second largest eigenvalue $|\\lambda_2|$ is close to $|\\lambda_1|$.',
    pitfalls: 'Fails to converge if A has two distinct dominant eigenvalues of equal magnitude (e.g., ±λ₁ or complex conjugate pair).',
  },
  'jacobian-system': {
    manualSectionId: 'num-27',
    objective: 'Solve a coupled system of nonlinear equations $F(x, y) = 0$ using Newton’s method with the $2\\times 2$ Jacobian matrix.',
    theoryMarkdown: `
For $F(x, y) = \\begin{bmatrix} F_1(x, y) \\\\ F_2(x, y) \\end{bmatrix} = 0$, linearizing around $(x_k, y_k)$ yields:

$$J(x_k, y_k) \\Delta x = -F(x_k, y_k), \\qquad J = \\begin{bmatrix} \\frac{\\partial F_1}{\\partial x} & \\frac{\\partial F_1}{\\partial y} \\\\ \\frac{\\partial F_2}{\\partial x} & \\frac{\\partial F_2}{\\partial y} \\end{bmatrix}$$

Update $x_{k+1} = x_k + \\Delta x$ at every iteration until $\\|\\Delta x\\| < \\varepsilon$.
`,
    algorithmSteps: [
      'Start from initial guess (x₀, y₀).',
      'Evaluate residual vector F(xₖ, yₖ) and Jacobian partial derivatives J(xₖ, yₖ).',
      'Solve the linear system J · Δ = −F.',
      'Update (x, y) ← (x, y) + Δ and repeat.',
    ],
    conditionsAndError: 'Locally **quadratic convergence** provided $J(x^*, y^*)$ is nonsingular ($\det J \\ne 0$) and the initial guess is sufficiently close.',
    pitfalls: 'Singular Jacobian ($\det J = 0$) halts the iteration; choose a different starting guess.',
  },
  'ode-euler-rk': {
    manualSectionId: 'num-31',
    objective: 'Solve first-order initial value problems $\\frac{dy}{dx} = f(x, y),\\; y(x_0) = y_0$ and compare 1st, 2nd, and 4th-order integrators.',
    theoryMarkdown: `
Using step size $h$, each solver advances $y_i \\to y_{i+1}$ from $x_i$ to $x_i + h$:

- **Euler’s Method ($O(h)$ global error):** $y_{i+1} = y_i + h f(x_i, y_i)$
- **RK2 / Heun’s Method ($O(h^2)$ global error):** $k_1 = h f(x_i, y_i),\\; k_2 = h f(x_i + h, y_i + k_1),\\; y_{i+1} = y_i + \\frac{k_1 + k_2}{2}$
- **RK4 ($O(h^4)$ global error):**
$$y_{i+1} = y_i + \\frac{1}{6}(k_1 + 2k_2 + 2k_3 + k_4)$$
where $k_1 = h f(x_i, y_i)$, $k_2 = h f(x_i + \\frac{h}{2}, y_i + \\frac{k_1}{2})$, $k_3 = h f(x_i + \\frac{h}{2}, y_i + \\frac{k_2}{2})$, $k_4 = h f(x_i + h, y_i + k_3)$.
`,
    algorithmSteps: [
      'Initialize x = x₀ and y = y₀ for Euler, RK2, and RK4.',
      'At each step i = 0…n−1, evaluate slope stages k₁…k₄.',
      'Advance each method with its weighted slope increment and set x ← x + h.',
      'Compare against the exact analytical solution y(x) when available.',
    ],
    conditionsAndError: 'Halving $h$ cuts Euler error by $2\\times$, RK2 error by $4\\times$, and RK4 error by $16\\times$.',
    pitfalls: 'Too large a step size h causes Euler and even RK solvers to overshoot or become unstable on stiff ODEs.',
  },
};
