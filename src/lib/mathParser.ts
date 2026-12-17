import { compile, derivative } from 'mathjs';

export interface CompiledExpr {
  evaluate: (scope: Record<string, number>) => number;
  normalized: string;
}

export function normalizePythonMath(expr: string): string {
  return expr
    .trim()
    .replace(/\bnp\./g, '')
    .replace(/\bmath\./g, '')
    .replace(/\*\*/g, '^');
}

export function compileMathExpr(expr: string): { compiled: CompiledExpr | null; error: string | null } {
  const normalized = normalizePythonMath(expr);
  if (!normalized) {
    return { compiled: null, error: 'Expression cannot be empty.' };
  }
  try {
    const node = compile(normalized);
    // Smoke test evaluation
    const testVal = node.evaluate({ x: 1, y: 1 });
    if (typeof testVal !== 'number' && typeof testVal !== 'bigint') {
      return { compiled: null, error: 'Expression must evaluate to a real number.' };
    }
    return {
      compiled: {
        normalized,
        evaluate: (scope: Record<string, number>) => {
          const val = node.evaluate(scope);
          return typeof val === 'number' ? val : Number(val);
        },
      },
      error: null,
    };
  } catch (err) {
    return {
      compiled: null,
      error: err instanceof Error ? err.message : 'Invalid mathematical expression.',
    };
  }
}

export function symbolicDerivative(expr: string, variable = 'x'): string {
  try {
    const normalized = normalizePythonMath(expr);
    return derivative(normalized, variable).toString();
  } catch {
    return '';
  }
}

export function formatNum(val: number, decimals = 6): string {
  if (!Number.isFinite(val)) return 'NaN';
  if (Math.abs(val) < 1e-12) return (0).toFixed(decimals);
  if (Math.abs(val) >= 1e6 || (Math.abs(val) > 0 && Math.abs(val) < 1e-5)) {
    return val.toExponential(4);
  }
  return val.toFixed(decimals);
}
