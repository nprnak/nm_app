export type ChapterId =
  | 'regression'
  | 'roots'
  | 'interpolation'
  | 'integration'
  | 'linalg'
  | 'ode';

export interface MethodDefinition {
  id: string;
  chapter: ChapterId;
  chapterTitle: string;
  title: string;
  formula: string;
  summary: string;
  notebookFiles: string[];
}

export const CHAPTERS: Array<{ id: ChapterId; index: string; label: string }> = [
  { id: 'regression', index: '01', label: 'Curve Fitting & Regression' },
  { id: 'roots', index: '02', label: 'Root Finding' },
  { id: 'interpolation', index: '03', label: 'Interpolation' },
  { id: 'integration', index: '04', label: 'Numerical Integration' },
  { id: 'linalg', index: '05', label: 'Linear Algebra & Matrices' },
  { id: 'ode', index: '06', label: 'Differential Equations' },
];

export const METHODS: MethodDefinition[] = [
  // 01. Regression
  {
    id: 'linear-regression',
    chapter: 'regression',
    chapterTitle: '01. Curve Fitting & Regression',
    title: 'Linear Least Squares',
    formula: 'y = a + bx',
    summary: 'Minimizes vertical squared residuals across paired (x, y) observations.',
    notebookFiles: ['1. linear-regression-least-square-method.ipynb'],
  },
  {
    id: 'exponential-regression',
    chapter: 'regression',
    chapterTitle: '01. Curve Fitting & Regression',
    title: 'Exponential Regression',
    formula: 'y = a · e^(bx)',
    summary: 'Linearizes via natural logarithm ln(y) = ln(a) + bx for growth/decay fitting.',
    notebookFiles: ['2. exponential-regression.ipynb'],
  },
  {
    id: 'power-regression',
    chapter: 'regression',
    chapterTitle: '01. Curve Fitting & Regression',
    title: 'Power Law Regression',
    formula: 'y = a · x^b',
    summary: 'Transforms both axes to log-log space ln(y) = ln(a) + b·ln(x).',
    notebookFiles: ['3. power-regression.ipynb'],
  },
  {
    id: 'quadratic-regression',
    chapter: 'regression',
    chapterTitle: '01. Curve Fitting & Regression',
    title: 'Quadratic Polynomial Fit',
    formula: 'y = a + bx + cx²',
    summary: 'Solves 3×3 normal equations to fit a parabolic least-squares curve.',
    notebookFiles: ['4. polynomial-regression-quadratic.ipynb'],
  },

  // 02. Root Finding
  {
    id: 'bisection',
    chapter: 'roots',
    chapterTitle: '02. Root Finding',
    title: 'Bisection Method',
    formula: 'c = (a + b) / 2',
    summary: 'Guaranteed bracketing solver halving intervals where f(a)·f(b) < 0.',
    notebookFiles: ['5. Bisection_NM.ipynb'],
  },
  {
    id: 'false-position',
    chapter: 'roots',
    chapterTitle: '02. Root Finding',
    title: 'False Position (Regula Falsi)',
    formula: 'c = (a·f(b) - b·f(a)) / (f(b) - f(a))',
    summary: 'Bracketing chord method weighting the root estimate by endpoint values.',
    notebookFiles: ['6. False_Position.ipynb'],
  },
  {
    id: 'secant',
    chapter: 'roots',
    chapterTitle: '02. Root Finding',
    title: 'Secant Method',
    formula: 'x₂ = x₁ - f(x₁)(x₁ - x₀) / (f(x₁) - f(x₀))',
    summary: 'Open two-point root solver approximating the derivative with finite differences.',
    notebookFiles: ['7. Secant_method.ipynb'],
  },
  {
    id: 'newton-raphson',
    chapter: 'roots',
    chapterTitle: '02. Root Finding',
    title: 'Newton-Raphson Method',
    formula: 'xₙ₊₁ = xₙ - f(xₙ) / f′(xₙ)',
    summary: 'Quadratic-convergence tangent line solver using analytical or symbolic f′(x).',
    notebookFiles: ['8. Newton_Raphson.ipynb'],
  },

  // 03. Interpolation
  {
    id: 'newton-forward',
    chapter: 'interpolation',
    chapterTitle: '03. Interpolation',
    title: 'Newton Forward Interpolation',
    formula: 'P(x) = y₀ + pΔy₀ + p(p-1)/2! Δ²y₀ + …',
    summary: 'Constructs forward difference table Δⁿy for equally spaced nodes near the start.',
    notebookFiles: [
      '9. Forward_Difference_Table.ipynb',
      '10. Newton Forward Interpolation.ipynb',
      'Newton_forward_interpolation_all_visualization.ipynb',
    ],
  },
  {
    id: 'newton-backward',
    chapter: 'interpolation',
    chapterTitle: '03. Interpolation',
    title: 'Newton Backward Interpolation',
    formula: 'P(x) = yₙ + p∇yₙ + p(p+1)/2! ∇²yₙ + …',
    summary: 'Constructs backward difference table ∇ⁿy for equally spaced nodes near the end.',
    notebookFiles: [
      '11. Backward_Difference_Table.ipynb',
      '12. Newton Backward Interpolation.ipynb',
      'Newton_backward_interpolation_all_visualization.ipynb',
    ],
  },
  {
    id: 'lagrange',
    chapter: 'interpolation',
    chapterTitle: '03. Interpolation',
    title: 'Lagrange Interpolation',
    formula: 'P(x) = Σ yᵢ · Π (x - xⱼ) / (xᵢ - xⱼ)',
    summary: 'Exact polynomial interpolation supporting arbitrary unequally spaced x nodes.',
    notebookFiles: ['13. Lagrange_interpolation.ipynb', 'Lagrange_complete_visualization.ipynb'],
  },

  // 04. Integration
  {
    id: 'trapezoidal',
    chapter: 'integration',
    chapterTitle: '04. Numerical Integration',
    title: 'Trapezoidal Rule',
    formula: 'I ≈ (h/2)[y₀ + 2Σyᵢ + yₙ]',
    summary: 'Piecewise linear approximation across n uniform subintervals.',
    notebookFiles: ['14. Trapezoidal Rule.ipynb', '19. All Integration.ipynb'],
  },
  {
    id: 'simpson-13',
    chapter: 'integration',
    chapterTitle: '04. Numerical Integration',
    title: "Simpson's 1/3 Rule",
    formula: 'I ≈ (h/3)[y₀ + 4Σy_odd + 2Σy_even + yₙ]',
    summary: 'Fits quadratic parabolas across pairs of subintervals (requires even n).',
    notebookFiles: ['15. Simpson1_3.ipynb', '19. All Integration.ipynb'],
  },
  {
    id: 'simpson-38',
    chapter: 'integration',
    chapterTitle: '04. Numerical Integration',
    title: "Simpson's 3/8 Rule",
    formula: 'I ≈ (3h/8)[y₀ + 3y₁ + 3y₂ + 2y₃ + … + yₙ]',
    summary: 'Fits cubic polynomials over groups of 3 subintervals (n multiple of 3).',
    notebookFiles: ['16. Simpson3_8.ipynb', '19. All Integration.ipynb'],
  },
  {
    id: 'boole',
    chapter: 'integration',
    chapterTitle: '04. Numerical Integration',
    title: "Boole's Rule",
    formula: 'I ≈ (2h/45)[7y₀ + 32y₁ + 12y₂ + 32y₃ + 7y₄]',
    summary: '4th-degree Newton-Cotes quadrature using 4-subinterval blocks.',
    notebookFiles: ['18. Booles.ipynb', '19. All Integration.ipynb'],
  },
  {
    id: 'weddle',
    chapter: 'integration',
    chapterTitle: '04. Numerical Integration',
    title: "Weddle's Rule",
    formula: 'I ≈ (3h/10)[y₀ + 5y₁ + y₂ + 6y₃ + y₄ + 5y₅ + y₆]',
    summary: 'High-accuracy 6th-degree Newton-Cotes quadrature (n multiple of 6).',
    notebookFiles: ['17. Weddles.ipynb', '19. All Integration.ipynb'],
  },

  // 05. Linear Algebra
  {
    id: 'gauss-normal',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Gauss Elimination (Normal)',
    formula: '[A | b] → [U | c] → Back Substitution',
    summary: 'Standard forward elimination without row swaps followed by back substitution.',
    notebookFiles: ['21.Gauss Elimination_Normal.ipynb', 'Gauss.ipynb', '22. Solution Linalg.ipynb'],
  },
  {
    id: 'gauss-partial',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Gauss Elimination (Partial Pivoting)',
    formula: 'max |M[r][i]| row swap → Elimination',
    summary: 'Swaps rows to maximize column pivot magnitude and improve numerical stability.',
    notebookFiles: ['23.Gauss Elimination Partial.ipynb'],
  },
  {
    id: 'gauss-complete',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Gauss Elimination (Complete Pivoting)',
    formula: 'max |M[r][c]| row & column permutation',
    summary: 'Permutes both rows and columns across the remaining submatrix for maximum pivot.',
    notebookFiles: ['24.Gauss Elimination Complete.ipynb'],
  },
  {
    id: 'gauss-jordan',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Gauss-Jordan Elimination',
    formula: '[A | b] → [I | x]',
    summary: 'Eliminates both above and below each pivot directly to Reduced Row Echelon Form.',
    notebookFiles: ['20. Gauss Jordan.ipynb'],
  },
  {
    id: 'matrix-inverse',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Matrix Inversion & Inverse Solve',
    formula: '[A | I] → [I | A⁻¹],  x = A⁻¹b',
    summary: 'Computes A⁻¹ via Gauss-Jordan elimination and solves Ax = b via matrix product.',
    notebookFiles: [
      '25. Gauss–Jordan Elimination Method for Matrix Inversion.ipynb',
      '26. Inverse_of_Matrix.ipynb',
      '28. Inverse Matrix Solution.ipynb',
    ],
  },
  {
    id: 'lu-factorization',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'LU Factorization (Doolittle)',
    formula: 'A = L·U,  LY = b,  UX = Y',
    summary: 'Decomposes A into unit lower-triangular L and upper-triangular U matrices.',
    notebookFiles: ['29. LU Factorization.ipynb'],
  },
  {
    id: 'power-method',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Power Method (Eigenvalue)',
    formula: 'y = A·xₖ,  λ ≈ max|y|,  xₖ₊₁ = y / λ',
    summary: 'Iteratively extracts the dominant eigenvalue and corresponding eigenvector of A.',
    notebookFiles: ['30. Power Method.ipynb'],
  },
  {
    id: 'jacobian-system',
    chapter: 'linalg',
    chapterTitle: '05. Linear Algebra & Matrices',
    title: 'Jacobian Nonlinear Solver',
    formula: 'J(xₖ)·Δx = -F(xₖ),  xₖ₊₁ = xₖ + Δx',
    summary: 'Multivariable Newton method using the 2×2 Jacobian matrix of partial derivatives.',
    notebookFiles: ['27. Jacobian_matrix.ipynb'],
  },

  // 06. ODEs
  {
    id: 'ode-euler-rk',
    chapter: 'ode',
    chapterTitle: '06. Differential Equations',
    title: 'Euler, RK2 & RK4 Trajectory Lab',
    formula: 'dy/dx = f(x, y),  y(x₀) = y₀',
    summary: 'Simultaneously solves IVPs with Euler, RK2 (Heun), and RK4 against exact curves.',
    notebookFiles: ['31. Eulers_Method.ipynb', '31. Eulers_RK2_RK4.ipynb', '32. RK2.ipynb'],
  },
];
