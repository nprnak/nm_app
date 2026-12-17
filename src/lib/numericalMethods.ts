import { compileMathExpr, symbolicDerivative } from './mathParser';

export interface DataPoint {
  x: number;
  y: number;
}

export interface RegressionResult {
  kind: 'linear' | 'exponential' | 'power' | 'quadratic';
  equation: string;
  coefficients: Record<string, number>;
  r2: number;
  rmse: number;
  rows: Array<{
    i: number;
    x: number;
    y: number;
    yPred: number;
    residual: number;
  }>;
  predict: (x: number) => number;
  error?: string;
}

export function computeRegression(
  kind: 'linear' | 'exponential' | 'power' | 'quadratic',
  points: DataPoint[],
): RegressionResult {
  const n = points.length;
  if (n < 2) {
    return {
      kind,
      equation: '',
      coefficients: {},
      r2: 0,
      rmse: 0,
      rows: [],
      predict: () => 0,
      error: 'At least 2 data points are required.',
    };
  }

  let predict: (x: number) => number = () => 0;
  let equation = '';
  const coefficients: Record<string, number> = {};

  if (kind === 'linear') {
    let sx = 0;
    let sy = 0;
    let sx2 = 0;
    let sxy = 0;
    for (const p of points) {
      sx += p.x;
      sy += p.y;
      sx2 += p.x * p.x;
      sxy += p.x * p.y;
    }
    const denom = n * sx2 - sx * sx;
    if (Math.abs(denom) < 1e-12) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Degenerate x-values: variance of x is zero.',
      };
    }
    const b = (n * sxy - sx * sy) / denom;
    const a = (sy - b * sx) / n;
    coefficients.a = a;
    coefficients.b = b;
    equation = `y = ${a.toFixed(4)} ${b >= 0 ? '+' : '-'} ${Math.abs(b).toFixed(4)}x`;
    predict = (x: number) => a + b * x;
  } else if (kind === 'exponential') {
    if (points.some((p) => p.y <= 0)) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Exponential regression requires all y > 0 (since ln(y) is evaluated).',
      };
    }
    let sx = 0;
    let sY = 0;
    let sx2 = 0;
    let sxY = 0;
    for (const p of points) {
      const Y = Math.log(p.y);
      sx += p.x;
      sY += Y;
      sx2 += p.x * p.x;
      sxY += p.x * Y;
    }
    const denom = n * sx2 - sx * sx;
    if (Math.abs(denom) < 1e-12) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Degenerate x-values: variance of x is zero.',
      };
    }
    const b = (n * sxY - sx * sY) / denom;
    const lnA = (sY - b * sx) / n;
    const a = Math.exp(lnA);
    coefficients.a = a;
    coefficients.b = b;
    coefficients['ln(a)'] = lnA;
    equation = `y = ${a.toFixed(4)} · e^(${b.toFixed(4)}x)`;
    predict = (x: number) => a * Math.exp(b * x);
  } else if (kind === 'power') {
    if (points.some((p) => p.x <= 0 || p.y <= 0)) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Power regression requires all x > 0 and y > 0 (for ln(x) and ln(y)).',
      };
    }
    let sX = 0;
    let sY = 0;
    let sX2 = 0;
    let sXY = 0;
    for (const p of points) {
      const X = Math.log(p.x);
      const Y = Math.log(p.y);
      sX += X;
      sY += Y;
      sX2 += X * X;
      sXY += X * Y;
    }
    const denom = n * sX2 - sX * sX;
    if (Math.abs(denom) < 1e-12) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Degenerate x-values: variance of ln(x) is zero.',
      };
    }
    const b = (n * sXY - sX * sY) / denom;
    const lnA = (sY - b * sX) / n;
    const a = Math.exp(lnA);
    coefficients.a = a;
    coefficients.b = b;
    coefficients['ln(a)'] = lnA;
    equation = `y = ${a.toFixed(4)} · x^(${b.toFixed(4)})`;
    predict = (x: number) => (x > 0 ? a * Math.pow(x, b) : NaN);
  } else {
    if (n < 3) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Quadratic regression requires at least 3 distinct data points.',
      };
    }
    let sx = 0;
    let sx2 = 0;
    let sx3 = 0;
    let sx4 = 0;
    let sy = 0;
    let sxy = 0;
    let sx2y = 0;
    for (const p of points) {
      const x2 = p.x * p.x;
      sx += p.x;
      sx2 += x2;
      sx3 += x2 * p.x;
      sx4 += x2 * x2;
      sy += p.y;
      sxy += p.x * p.y;
      sx2y += x2 * p.y;
    }
    const solved = solveLinearSystemSimple(
      [
        [n, sx, sx2],
        [sx, sx2, sx3],
        [sx2, sx3, sx4],
      ],
      [sy, sxy, sx2y],
    );
    if (!solved) {
      return {
        kind,
        equation: '',
        coefficients: {},
        r2: 0,
        rmse: 0,
        rows: [],
        predict: () => 0,
        error: 'Normal equations matrix is singular.',
      };
    }
    const [a, b, c] = solved;
    coefficients.a = a;
    coefficients.b = b;
    coefficients.c = c;
    equation = `y = ${a.toFixed(4)} ${b >= 0 ? '+' : '-'} ${Math.abs(b).toFixed(4)}x ${
      c >= 0 ? '+' : '-'
    } ${Math.abs(c).toFixed(4)}x²`;
    predict = (x: number) => a + b * x + c * x * x;
  }

  const meanY = points.reduce((acc, p) => acc + p.y, 0) / n;
  let ssRes = 0;
  let ssTot = 0;
  const rows = points.map((p, idx) => {
    const yPred = predict(p.x);
    const residual = p.y - yPred;
    ssRes += residual * residual;
    ssTot += (p.y - meanY) * (p.y - meanY);
    return { i: idx + 1, x: p.x, y: p.y, yPred, residual };
  });
  const r2 = ssTot < 1e-12 ? 1 : 1 - ssRes / ssTot;
  const rmse = Math.sqrt(ssRes / n);

  return { kind, equation, coefficients, r2, rmse, rows, predict };
}

function solveLinearSystemSimple(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(M[r][i]) > Math.abs(M[maxRow][i])) maxRow = r;
    }
    [M[i], M[maxRow]] = [M[maxRow], M[i]];
    if (Math.abs(M[i][i]) < 1e-12) return null;
    for (let r = i + 1; r < n; r++) {
      const factor = M[r][i] / M[i][i];
      for (let c = i; c <= n; c++) M[r][c] -= factor * M[i][c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
    x[i] = sum / M[i][i];
  }
  return x;
}

// ============================================================================
// 02. ROOT FINDING
// ============================================================================

export type RootMethodKind = 'bisection' | 'false-position' | 'secant' | 'newton-raphson';

export interface RootIterationRow {
  iter: number;
  xLeft?: number;
  xRight?: number;
  xCurr: number;
  fxCurr: number;
  dfxCurr?: number;
  error: number;
}

export interface RootResult {
  method: RootMethodKind;
  root: number | null;
  fRoot: number | null;
  iterations: RootIterationRow[];
  converged: boolean;
  derivativeUsed?: string;
  error?: string;
}

export function solveRootMethod(
  method: RootMethodKind,
  expr: string,
  params: { a: number; b: number; x0: number; x1: number; tol: number; maxIter: number; dfExpr?: string },
): RootResult {
  const { compiled, error } = compileMathExpr(expr);
  if (!compiled || error) {
    return { method, root: null, fRoot: null, iterations: [], converged: false, error: error ?? 'Invalid expression.' };
  }
  const f = (x: number) => compiled.evaluate({ x });
  const tol = Math.max(1e-12, params.tol);
  const maxIter = Math.min(200, Math.max(1, params.maxIter));
  const iterations: RootIterationRow[] = [];

  if (method === 'bisection' || method === 'false-position') {
    let a = params.a;
    let b = params.b;
    let fa = f(a);
    let fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
      return { method, root: null, fRoot: null, iterations: [], converged: false, error: 'f(a) or f(b) is undefined.' };
    }
    if (fa * fb > 0) {
      return {
        method,
        root: null,
        fRoot: null,
        iterations: [],
        converged: false,
        error: `No sign change on [${a}, ${b}]: f(${a}) = ${fa.toFixed(4)}, f(${b}) = ${fb.toFixed(4)}.`,
      };
    }
    let prevC = a;
    for (let iter = 1; iter <= maxIter; iter++) {
      const c =
        method === 'bisection'
          ? (a + b) / 2
          : (a * fb - b * fa) / (fb - fa);
      const fc = f(c);
      const err = iter === 1 ? Math.abs(b - a) : Math.abs(c - prevC);
      iterations.push({ iter, xLeft: a, xRight: b, xCurr: c, fxCurr: fc, error: err });
      if (Math.abs(fc) < tol || err < tol) {
        return { method, root: c, fRoot: fc, iterations, converged: true };
      }
      if (fa * fc < 0) {
        b = c;
        fb = fc;
      } else {
        a = c;
        fa = fc;
      }
      prevC = c;
    }
    const last = iterations[iterations.length - 1];
    return {
      method,
      root: last?.xCurr ?? null,
      fRoot: last?.fxCurr ?? null,
      iterations,
      converged: false,
    };
  }

  if (method === 'secant') {
    let x0 = params.x0;
    let x1 = params.x1;
    for (let iter = 1; iter <= maxIter; iter++) {
      const fx0 = f(x0);
      const fx1 = f(x1);
      if (Math.abs(fx1 - fx0) < 1e-14) {
        return {
          method,
          root: x1,
          fRoot: fx1,
          iterations,
          converged: false,
          error: 'Division by zero in Secant formula (f(x1) - f(x0) ≈ 0).',
        };
      }
      const x2 = x1 - (fx1 * (x1 - x0)) / (fx1 - fx0);
      const fx2 = f(x2);
      const err = Math.abs(x2 - x1);
      iterations.push({ iter, xLeft: x0, xRight: x1, xCurr: x2, fxCurr: fx2, error: err });
      if (Math.abs(fx2) < tol || err < tol) {
        return { method, root: x2, fRoot: fx2, iterations, converged: true };
      }
      x0 = x1;
      x1 = x2;
    }
    const last = iterations[iterations.length - 1];
    return { method, root: last?.xCurr ?? null, fRoot: last?.fxCurr ?? null, iterations, converged: false };
  }

  // Newton-Raphson
  const autoDeriv = params.dfExpr && params.dfExpr.trim().length > 0 ? params.dfExpr : symbolicDerivative(expr, 'x');
  const dfCompiled = autoDeriv ? compileMathExpr(autoDeriv).compiled : null;
  const df = (x: number) => {
    if (dfCompiled) return dfCompiled.evaluate({ x });
    const h = 1e-6;
    return (f(x + h) - f(x - h)) / (2 * h);
  };

  let x = params.x0;
  for (let iter = 1; iter <= maxIter; iter++) {
    const fx = f(x);
    const dfx = df(x);
    if (Math.abs(dfx) < 1e-14 || !Number.isFinite(dfx)) {
      return {
        method,
        root: x,
        fRoot: fx,
        iterations,
        converged: false,
        derivativeUsed: autoDeriv || 'numerical central difference',
        error: `Zero or undefined derivative at x = ${x.toFixed(6)}.`,
      };
    }
    const xNext = x - fx / dfx;
    const err = Math.abs(xNext - x);
    iterations.push({ iter, xLeft: x, xCurr: xNext, fxCurr: f(xNext), dfxCurr: dfx, error: err });
    if (Math.abs(f(xNext)) < tol || err < tol) {
      return {
        method,
        root: xNext,
        fRoot: f(xNext),
        iterations,
        converged: true,
        derivativeUsed: autoDeriv || 'numerical central difference',
      };
    }
    x = xNext;
  }
  const last = iterations[iterations.length - 1];
  return {
    method,
    root: last?.xCurr ?? null,
    fRoot: last?.fxCurr ?? null,
    iterations,
    converged: false,
    derivativeUsed: autoDeriv || 'numerical central difference',
  };
}

// ============================================================================
// 03. INTERPOLATION & DIFFERENCE TABLES
// ============================================================================

export type InterpolationKind = 'newton-forward' | 'newton-backward' | 'lagrange';

export interface InterpolationResult {
  kind: InterpolationKind;
  xVal: number;
  yVal: number;
  diffTable: number[][];
  terms: Array<{ label: string; value: number }>;
  evaluate: (x: number) => number;
  error?: string;
}

export function computeInterpolation(
  kind: InterpolationKind,
  points: DataPoint[],
  xVal: number,
): InterpolationResult {
  const n = points.length;
  if (n < 2) {
    return {
      kind,
      xVal,
      yVal: NaN,
      diffTable: [],
      terms: [],
      evaluate: () => NaN,
      error: 'At least 2 data points are required.',
    };
  }

  const sorted = [...points].sort((a, b) => a.x - b.x);
  for (let i = 1; i < n; i++) {
    if (Math.abs(sorted[i].x - sorted[i - 1].x) < 1e-12) {
      return {
        kind,
        xVal,
        yVal: NaN,
        diffTable: [],
        terms: [],
        evaluate: () => NaN,
        error: 'All x values must be distinct.',
      };
    }
  }

  // Check equal spacing for Newton Forward/Backward
  const h = sorted[1].x - sorted[0].x;
  if (kind !== 'lagrange') {
    for (let i = 2; i < n; i++) {
      if (Math.abs(sorted[i].x - sorted[i - 1].x - h) > 1e-4) {
        return {
          kind,
          xVal,
          yVal: NaN,
          diffTable: [],
          terms: [],
          evaluate: () => NaN,
          error: 'Newton Forward/Backward interpolation requires equally spaced x values. Use Lagrange for unequal spacing.',
        };
      }
    }
  }

  const diffTable: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) diffTable[i][0] = sorted[i].y;

  if (kind === 'newton-forward') {
    for (let col = 1; col < n; col++) {
      for (let row = 0; row < n - col; row++) {
        diffTable[row][col] = diffTable[row + 1][col - 1] - diffTable[row][col - 1];
      }
    }
    const evalForward = (xv: number) => {
      const p = (xv - sorted[0].x) / h;
      let res = diffTable[0][0];
      let pTerm = 1;
      let fact = 1;
      for (let k = 1; k < n; k++) {
        pTerm *= p - (k - 1);
        fact *= k;
        res += (pTerm * diffTable[0][k]) / fact;
      }
      return res;
    };
    const p = (xVal - sorted[0].x) / h;
    const terms: Array<{ label: string; value: number }> = [{ label: 'y₀', value: diffTable[0][0] }];
    let pTerm = 1;
    let fact = 1;
    for (let k = 1; k < n; k++) {
      pTerm *= p - (k - 1);
      fact *= k;
      terms.push({
        label: `Term ${k} (Δ^${k}y₀ = ${diffTable[0][k].toFixed(4)})`,
        value: (pTerm * diffTable[0][k]) / fact,
      });
    }
    return {
      kind,
      xVal,
      yVal: evalForward(xVal),
      diffTable,
      terms,
      evaluate: evalForward,
    };
  }

  if (kind === 'newton-backward') {
    for (let col = 1; col < n; col++) {
      for (let row = col; row < n; row++) {
        diffTable[row][col] = diffTable[row][col - 1] - diffTable[row - 1][col - 1];
      }
    }
    const evalBackward = (xv: number) => {
      const p = (xv - sorted[n - 1].x) / h;
      let res = diffTable[n - 1][0];
      let pTerm = 1;
      let fact = 1;
      for (let k = 1; k < n; k++) {
        pTerm *= p + (k - 1);
        fact *= k;
        res += (pTerm * diffTable[n - 1][k]) / fact;
      }
      return res;
    };
    const p = (xVal - sorted[n - 1].x) / h;
    const terms: Array<{ label: string; value: number }> = [{ label: 'yₙ', value: diffTable[n - 1][0] }];
    let pTerm = 1;
    let fact = 1;
    for (let k = 1; k < n; k++) {
      pTerm *= p + (k - 1);
      fact *= k;
      terms.push({
        label: `Term ${k} (∇^${k}yₙ = ${diffTable[n - 1][k].toFixed(4)})`,
        value: (pTerm * diffTable[n - 1][k]) / fact,
      });
    }
    return {
      kind,
      xVal,
      yVal: evalBackward(xVal),
      diffTable,
      terms,
      evaluate: evalBackward,
    };
  }

  // Lagrange
  const evalLagrange = (xv: number) => {
    let yp = 0;
    for (let i = 0; i < n; i++) {
      let li = 1;
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          li *= (xv - sorted[j].x) / (sorted[i].x - sorted[j].x);
        }
      }
      yp += li * sorted[i].y;
    }
    return yp;
  };
  const terms: Array<{ label: string; value: number }> = [];
  for (let i = 0; i < n; i++) {
    let li = 1;
    for (let j = 0; j < n; j++) {
      if (i !== j) li *= (xVal - sorted[j].x) / (sorted[i].x - sorted[j].x);
    }
    terms.push({ label: `y_${i}·L_${i}(x)  [L_${i}=${li.toFixed(4)}]`, value: li * sorted[i].y });
  }
  return {
    kind,
    xVal,
    yVal: evalLagrange(xVal),
    diffTable: [],
    terms,
    evaluate: evalLagrange,
  };
}

// ============================================================================
// 04. NUMERICAL INTEGRATION
// ============================================================================

export type IntegrationRuleKind = 'trapezoidal' | 'simpson-13' | 'simpson-38' | 'boole' | 'weddle';

export interface IntegrationSingleResult {
  rule: IntegrationRuleKind;
  name: string;
  nRequested: number;
  nUsed: number;
  h: number;
  value: number;
  referenceValue: number;
  absError: number;
  nodes: Array<{ i: number; x: number; fx: number; weight: number }>;
  error?: string;
}

function adaptiveSimpsonRef(f: (x: number) => number, a: number, b: number): number {
  const n = 1200;
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  return (h / 3) * sum;
}

export function computeIntegration(
  rule: IntegrationRuleKind,
  expr: string,
  a: number,
  b: number,
  nRequested: number,
): IntegrationSingleResult {
  const names: Record<IntegrationRuleKind, string> = {
    trapezoidal: 'Trapezoidal Rule',
    'simpson-13': "Simpson's 1/3 Rule",
    'simpson-38': "Simpson's 3/8 Rule",
    boole: "Boole's Rule",
    weddle: "Weddle's Rule",
  };
  const { compiled, error } = compileMathExpr(expr);
  if (!compiled || error) {
    return {
      rule,
      name: names[rule],
      nRequested,
      nUsed: nRequested,
      h: 0,
      value: NaN,
      referenceValue: NaN,
      absError: NaN,
      nodes: [],
      error: error ?? 'Invalid integrand expression.',
    };
  }
  if (b <= a) {
    return {
      rule,
      name: names[rule],
      nRequested,
      nUsed: nRequested,
      h: 0,
      value: NaN,
      referenceValue: NaN,
      absError: NaN,
      nodes: [],
      error: 'Upper limit b must be greater than lower limit a.',
    };
  }

  let nUsed = Math.max(1, Math.round(nRequested));
  if (rule === 'simpson-13' && nUsed % 2 !== 0) nUsed += 1;
  if (rule === 'simpson-38' && nUsed % 3 !== 0) nUsed += 3 - (nUsed % 3);
  if (rule === 'boole' && nUsed % 4 !== 0) nUsed += 4 - (nUsed % 4);
  if (rule === 'weddle' && nUsed % 6 !== 0) nUsed += 6 - (nUsed % 6);

  const f = (x: number) => compiled.evaluate({ x });
  const h = (b - a) / nUsed;
  const nodes: Array<{ i: number; x: number; fx: number; weight: number }> = [];
  let weightedSum = 0;

  for (let i = 0; i <= nUsed; i++) {
    const x = a + i * h;
    const fx = f(x);
    let w = 1;
    if (rule === 'trapezoidal') {
      w = i === 0 || i === nUsed ? 1 : 2;
    } else if (rule === 'simpson-13') {
      w = i === 0 || i === nUsed ? 1 : i % 2 === 1 ? 4 : 2;
    } else if (rule === 'simpson-38') {
      w = i === 0 || i === nUsed ? 1 : i % 3 === 0 ? 2 : 3;
    } else if (rule === 'boole') {
      if (i === 0 || i === nUsed) w = 7;
      else if (i % 4 === 0) w = 14;
      else if (i % 2 === 1) w = 32;
      else w = 12;
    } else if (rule === 'weddle') {
      const mod = i % 6;
      if (i === 0 || i === nUsed) w = 1;
      else if (mod === 0) w = 2;
      else if (mod === 1 || mod === 5) w = 5;
      else if (mod === 2 || mod === 4) w = 1;
      else w = 6;
    }
    weightedSum += w * fx;
    nodes.push({ i, x, fx, weight: w });
  }

  let scale = 1;
  if (rule === 'trapezoidal') scale = h / 2;
  else if (rule === 'simpson-13') scale = h / 3;
  else if (rule === 'simpson-38') scale = (3 * h) / 8;
  else if (rule === 'boole') scale = (2 * h) / 45;
  else if (rule === 'weddle') scale = (3 * h) / 10;

  const value = scale * weightedSum;
  const referenceValue = adaptiveSimpsonRef(f, a, b);
  return {
    rule,
    name: names[rule],
    nRequested,
    nUsed,
    h,
    value,
    referenceValue,
    absError: Math.abs(value - referenceValue),
    nodes,
  };
}

export function compareAllIntegrationRules(expr: string, a: number, b: number, n: number): IntegrationSingleResult[] {
  const rules: IntegrationRuleKind[] = ['trapezoidal', 'simpson-13', 'simpson-38', 'boole', 'weddle'];
  return rules.map((r) => computeIntegration(r, expr, a, b, n));
}

// ============================================================================
// 05. LINEAR ALGEBRA & MATRIX METHODS
// ============================================================================

export type LinearAlgebraKind =
  | 'gauss-normal'
  | 'gauss-partial'
  | 'gauss-complete'
  | 'gauss-jordan'
  | 'matrix-inverse'
  | 'lu-factorization'
  | 'power-method'
  | 'jacobian-system';

export interface MatrixStep {
  title: string;
  matrix: number[][];
}

export interface LinearAlgebraResult {
  kind: LinearAlgebraKind;
  steps: MatrixStep[];
  solutionVector?: number[];
  inverseMatrix?: number[][];
  L?: number[][];
  U?: number[][];
  Y?: number[];
  eigenvalue?: number;
  eigenvector?: number[];
  powerIterations?: Array<{ iter: number; eigenvalue: number; vector: number[]; diff: number }>;
  jacobianIterations?: Array<{ iter: number; x: number; y: number; f1: number; f2: number; deltaNorm: number }>;
  residualNorm?: number;
  error?: string;
}

export function solveLinearSystemMethod(
  kind: 'gauss-normal' | 'gauss-partial' | 'gauss-complete' | 'gauss-jordan',
  A: number[][],
  b: number[],
): LinearAlgebraResult {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);
  const steps: MatrixStep[] = [{ title: 'Initial Augmented Matrix [A | b]', matrix: M.map((r) => [...r]) }];
  const colOrder = Array.from({ length: n }, (_, i) => i);

  for (let i = 0; i < n; i++) {
    if (kind === 'gauss-partial') {
      let maxR = i;
      for (let r = i + 1; r < n; r++) {
        if (Math.abs(M[r][i]) > Math.abs(M[maxR][i])) maxR = r;
      }
      if (maxR !== i) {
        [M[i], M[maxR]] = [M[maxR], M[i]];
        steps.push({ title: `Partial Pivot: Swap R${i + 1} ↔ R${maxR + 1}`, matrix: M.map((r) => [...r]) });
      }
    } else if (kind === 'gauss-complete') {
      let maxR = i;
      let maxC = i;
      for (let r = i; r < n; r++) {
        for (let c = i; c < n; c++) {
          if (Math.abs(M[r][c]) > Math.abs(M[maxR][maxC])) {
            maxR = r;
            maxC = c;
          }
        }
      }
      if (maxR !== i) {
        [M[i], M[maxR]] = [M[maxR], M[i]];
      }
      if (maxC !== i) {
        for (let r = 0; r < n; r++) {
          [M[r][i], M[r][maxC]] = [M[r][maxC], M[r][i]];
        }
        [colOrder[i], colOrder[maxC]] = [colOrder[maxC], colOrder[i]];
      }
      if (maxR !== i || maxC !== i) {
        steps.push({
          title: `Complete Pivot: R${i + 1}↔R${maxR + 1}, C${i + 1}↔C${maxC + 1}`,
          matrix: M.map((r) => [...r]),
        });
      }
    }

    if (Math.abs(M[i][i]) < 1e-12) {
      return {
        kind,
        steps,
        error: `Zero pivot encountered at row ${i + 1}. Try Partial or Complete Pivoting.`,
      };
    }

    if (kind === 'gauss-jordan') {
      const pivot = M[i][i];
      for (let c = 0; c <= n; c++) M[i][c] /= pivot;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const factor = M[r][i];
        for (let c = 0; c <= n; c++) M[r][c] -= factor * M[i][c];
      }
      steps.push({ title: `Eliminate Column ${i + 1} (RREF)`, matrix: M.map((r) => [...r]) });
    } else {
      for (let r = i + 1; r < n; r++) {
        const factor = M[r][i] / M[i][i];
        for (let c = i; c <= n; c++) M[r][c] -= factor * M[i][c];
      }
      steps.push({ title: `Forward Elimination — Column ${i + 1}`, matrix: M.map((r) => [...r]) });
    }
  }

  const xRaw = new Array<number>(n).fill(0);
  if (kind === 'gauss-jordan') {
    for (let i = 0; i < n; i++) xRaw[i] = M[i][n];
  } else {
    for (let i = n - 1; i >= 0; i--) {
      let sum = M[i][n];
      for (let j = i + 1; j < n; j++) sum -= M[i][j] * xRaw[j];
      xRaw[i] = sum / M[i][i];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) x[colOrder[i]] = xRaw[i];

  let residualNorm = 0;
  for (let i = 0; i < n; i++) {
    const ax = A[i].reduce((acc, val, j) => acc + val * x[j], 0);
    residualNorm = Math.max(residualNorm, Math.abs(ax - b[i]));
  }

  return { kind, steps, solutionVector: x, residualNorm };
}

export function invertMatrixMethod(A: number[][], b?: number[]): LinearAlgebraResult {
  const n = A.length;
  const aug = A.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  const steps: MatrixStep[] = [{ title: 'Initial Augmented Matrix [A | I]', matrix: aug.map((r) => [...r]) }];

  for (let i = 0; i < n; i++) {
    let maxR = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[maxR][i])) maxR = r;
    }
    if (maxR !== i) [aug[i], aug[maxR]] = [aug[maxR], aug[i]];
    const pivot = aug[i][i];
    if (Math.abs(pivot) < 1e-12) {
      return { kind: 'matrix-inverse', steps, error: 'Matrix is singular and cannot be inverted.' };
    }
    for (let c = 0; c < 2 * n; c++) aug[i][c] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = aug[r][i];
      for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[i][c];
    }
    steps.push({ title: `Gauss-Jordan Pivot Step ${i + 1}`, matrix: aug.map((r) => [...r]) });
  }

  const inv = aug.map((row) => row.slice(n));
  const solutionVector = b ? inv.map((row) => row.reduce((acc, v, j) => acc + v * b[j], 0)) : undefined;
  return { kind: 'matrix-inverse', steps, inverseMatrix: inv, solutionVector };
}

export function solveLUFactorizationMethod(A: number[][], b: number[]): LinearAlgebraResult {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const U = A.map((r) => [...r]);
  const steps: MatrixStep[] = [{ title: 'Initial Matrix A', matrix: A.map((r) => [...r]) }];

  for (let i = 0; i < n; i++) {
    if (Math.abs(U[i][i]) < 1e-12) {
      return { kind: 'lu-factorization', steps, error: `Zero pivot U[${i}][${i}] encountered in Doolittle LU.` };
    }
    for (let j = i + 1; j < n; j++) {
      const factor = U[j][i] / U[i][i];
      L[j][i] = factor;
      for (let k = i; k < n; k++) {
        U[j][k] -= factor * U[i][k];
      }
    }
    steps.push({ title: `Upper Matrix U after Step ${i + 1}`, matrix: U.map((r) => [...r]) });
  }

  // Solve LY = b
  const Y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = b[i];
    for (let j = 0; j < i; j++) sum -= L[i][j] * Y[j];
    Y[i] = sum / L[i][i];
  }

  // Solve UX = Y
  const X = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = Y[i];
    for (let j = i + 1; j < n; j++) sum -= U[i][j] * X[j];
    X[i] = sum / U[i][i];
  }

  let residualNorm = 0;
  for (let i = 0; i < n; i++) {
    const ax = A[i].reduce((acc, val, j) => acc + val * X[j], 0);
    residualNorm = Math.max(residualNorm, Math.abs(ax - b[i]));
  }

  return { kind: 'lu-factorization', steps, L, U, Y, solutionVector: X, residualNorm };
}

export function solvePowerEigenMethod(
  A: number[][],
  x0: number[],
  tol: number,
  maxIter: number,
): LinearAlgebraResult {
  const n = A.length;
  let x = [...x0];
  let lambdaOld = 0;
  const powerIterations: Array<{ iter: number; eigenvalue: number; vector: number[]; diff: number }> = [];

  for (let iter = 1; iter <= maxIter; iter++) {
    const y = new Array<number>(n).fill(0);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) y[r] += A[r][c] * x[c];
    }
    let maxAbs = 0;
    let signedMax = 0;
    for (const val of y) {
      if (Math.abs(val) > maxAbs) {
        maxAbs = Math.abs(val);
        signedMax = val;
      }
    }
    if (maxAbs < 1e-14) {
      return {
        kind: 'power-method',
        steps: [],
        powerIterations,
        error: 'Matrix mapped vector to zero vector.',
      };
    }
    const xNew = y.map((v) => v / signedMax);
    const diff = Math.abs(signedMax - lambdaOld);
    powerIterations.push({ iter, eigenvalue: signedMax, vector: xNew, diff });
    x = xNew;
    if (iter > 1 && diff < tol) {
      return { kind: 'power-method', steps: [], eigenvalue: signedMax, eigenvector: xNew, powerIterations };
    }
    lambdaOld = signedMax;
  }
  const last = powerIterations[powerIterations.length - 1];
  return {
    kind: 'power-method',
    steps: [],
    eigenvalue: last?.eigenvalue,
    eigenvector: last?.vector,
    powerIterations,
  };
}

export function solveJacobian2D(
  f1Expr: string,
  f2Expr: string,
  x0: number,
  y0: number,
  iterations: number,
): LinearAlgebraResult {
  const c1 = compileMathExpr(f1Expr);
  const c2 = compileMathExpr(f2Expr);
  if (!c1.compiled || !c2.compiled) {
    return {
      kind: 'jacobian-system',
      steps: [],
      error: c1.error ?? c2.error ?? 'Invalid system equations.',
    };
  }
  const df1xStr = symbolicDerivative(f1Expr, 'x');
  const df1yStr = symbolicDerivative(f1Expr, 'y');
  const df2xStr = symbolicDerivative(f2Expr, 'x');
  const df2yStr = symbolicDerivative(f2Expr, 'y');

  const d1x = df1xStr ? compileMathExpr(df1xStr).compiled : null;
  const d1y = df1yStr ? compileMathExpr(df1yStr).compiled : null;
  const d2x = df2xStr ? compileMathExpr(df2xStr).compiled : null;
  const d2y = df2yStr ? compileMathExpr(df2yStr).compiled : null;

  let x = x0;
  let y = y0;
  const rows: Array<{ iter: number; x: number; y: number; f1: number; f2: number; deltaNorm: number }> = [];
  const steps: MatrixStep[] = [];

  for (let i = 1; i <= Math.min(30, Math.max(1, iterations)); i++) {
    const f1 = c1.compiled.evaluate({ x, y });
    const f2 = c2.compiled.evaluate({ x, y });
    const h = 1e-6;
    const j11 = d1x ? d1x.evaluate({ x, y }) : (c1.compiled.evaluate({ x: x + h, y }) - c1.compiled.evaluate({ x: x - h, y })) / (2 * h);
    const j12 = d1y ? d1y.evaluate({ x, y }) : (c1.compiled.evaluate({ x, y: y + h }) - c1.compiled.evaluate({ x, y: y - h })) / (2 * h);
    const j21 = d2x ? d2x.evaluate({ x, y }) : (c2.compiled.evaluate({ x: x + h, y }) - c2.compiled.evaluate({ x: x - h, y })) / (2 * h);
    const j22 = d2y ? d2y.evaluate({ x, y }) : (c2.compiled.evaluate({ x, y: y + h }) - c2.compiled.evaluate({ x, y: y - h })) / (2 * h);

    const det = j11 * j22 - j12 * j21;
    steps.push({
      title: `Jacobian J at Iteration ${i}`,
      matrix: [
        [j11, j12, -f1],
        [j21, j22, -f2],
      ],
    });
    if (Math.abs(det) < 1e-14) {
      return {
        kind: 'jacobian-system',
        steps,
        jacobianIterations: rows,
        error: `Singular Jacobian at iteration ${i}.`,
      };
    }
    const dx = (-f1 * j22 - -f2 * j12) / det;
    const dy = (j11 * -f2 - j21 * -f1) / det;
    x += dx;
    y += dy;
    rows.push({
      iter: i,
      x,
      y,
      f1: c1.compiled.evaluate({ x, y }),
      f2: c2.compiled.evaluate({ x, y }),
      deltaNorm: Math.hypot(dx, dy),
    });
  }

  return {
    kind: 'jacobian-system',
    steps,
    solutionVector: [x, y],
    jacobianIterations: rows,
  };
}

// ============================================================================
// 06. ORDINARY DIFFERENTIAL EQUATIONS
// ============================================================================

export type ODESolverKind = 'euler' | 'rk2' | 'rk4' | 'compare';

export interface ODEStepRow {
  step: number;
  x: number;
  euler: number;
  rk2: number;
  rk4: number;
  exact: number | null;
}

export interface ODEResult {
  rows: ODEStepRow[];
  hasExact: boolean;
  error?: string;
}

export function solveODEComparison(
  odeExpr: string,
  exactExpr: string,
  x0: number,
  y0: number,
  h: number,
  nSteps: number,
): ODEResult {
  const compiledOde = compileMathExpr(odeExpr);
  if (!compiledOde.compiled || compiledOde.error) {
    return { rows: [], hasExact: false, error: compiledOde.error ?? 'Invalid ODE expression f(x, y).' };
  }
  const f = (x: number, y: number) => compiledOde.compiled!.evaluate({ x, y });

  const trimmedExact = exactExpr.trim();
  const compiledExact = trimmedExact.length > 0 ? compileMathExpr(trimmedExact).compiled : null;

  const n = Math.min(200, Math.max(1, Math.round(nSteps)));
  const rows: ODEStepRow[] = [];

  let ye = y0;
  let yrk2 = y0;
  let yrk4 = y0;
  let x = x0;

  rows.push({
    step: 0,
    x,
    euler: ye,
    rk2: yrk2,
    rk4: yrk4,
    exact: compiledExact ? compiledExact.evaluate({ x }) : null,
  });

  for (let i = 1; i <= n; i++) {
    // Euler
    ye = ye + h * f(x, ye);

    // RK2 (Heun's method matching notebook 31/32)
    const k1_2 = h * f(x, yrk2);
    const k2_2 = h * f(x + h, yrk2 + k1_2);
    yrk2 = yrk2 + 0.5 * (k1_2 + k2_2);

    // RK4
    const k1_4 = h * f(x, yrk4);
    const k2_4 = h * f(x + 0.5 * h, yrk4 + 0.5 * k1_4);
    const k3_4 = h * f(x + 0.5 * h, yrk4 + 0.5 * k2_4);
    const k4_4 = h * f(x + h, yrk4 + k3_4);
    yrk4 = yrk4 + (k1_4 + 2 * k2_4 + 2 * k3_4 + k4_4) / 6;

    x = x0 + i * h;
    rows.push({
      step: i,
      x,
      euler: ye,
      rk2: yrk2,
      rk4: yrk4,
      exact: compiledExact ? compiledExact.evaluate({ x }) : null,
    });
  }

  return { rows, hasExact: Boolean(compiledExact) };
}
