import rawPythonLabs from './extractedPythonLabs.json';

export interface NotebookCell {
  type: 'markdown' | 'code' | string;
  source: string;
  outputs?: string[];
}

export interface PythonModule {
  id: string;
  title: string;
  labFile: string;
  solutionFile: string;
  labCells: NotebookCell[];
  solutionCells: NotebookCell[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PythonStage {
  id: string;
  index: string;
  title: string;
  moduleIds: string[];
}

export const PYTHON_STAGES: PythonStage[] = [
  {
    id: 'core',
    index: 'Stage 01',
    title: 'Core Syntax & Control Flow',
    moduleIds: ['01', '02', '03', '08', '09'],
  },
  {
    id: 'structures',
    index: 'Stage 02',
    title: 'Collections & Data Structures',
    moduleIds: ['04', '05', '06', '07'],
  },
  {
    id: 'intermediate',
    index: 'Stage 03',
    title: 'Files, Iterators & Functional Python',
    moduleIds: ['10', '11', '12', '13'],
  },
  {
    id: 'scientific',
    index: 'Stage 04',
    title: 'Scientific Computing Stack',
    moduleIds: ['14', '15', '16', '17', '18', '19'],
  },
];

export const PYTHON_MODULES: PythonModule[] = rawPythonLabs as PythonModule[];

export const MODULE_QUIZZES: Record<string, QuizQuestion[]> = {
  '01': [
    {
      id: 'm01-q1',
      prompt: 'What is the output type of `7 / 2` in Python 3?',
      code: 'x = 7 / 2\nprint(type(x))',
      options: ["<class 'int'>", "<class 'float'>", "<class 'str'>", 'SyntaxError'],
      correctIndex: 1,
      explanation: 'Single-slash `/` always performs true floating-point division in Python 3 (returning 3.5). Use `//` for floor integer division.',
    },
    {
      id: 'm01-q2',
      prompt: 'Which symbol raises a number to a power in Python (used throughout numerical methods)?',
      options: ['^', '**', 'pow_op', '^^'],
      correctIndex: 1,
      explanation: 'Python uses `**` for exponentiation (e.g., `2 ** 3 == 8`), whereas `^` is bitwise XOR.',
    },
  ],
  '02': [
    {
      id: 'm02-q1',
      prompt: 'What does this conditional print when `x = 0`?',
      code: 'if x > 0:\n    print("Positive")\nelif x == 0:\n    print("Zero")\nelse:\n    print("Negative")',
      options: ['Positive', 'Zero', 'Negative', 'Nothing'],
      correctIndex: 1,
      explanation: 'Since `x > 0` is False, Python evaluates `elif x == 0`, which is True and prints "Zero".',
    },
    {
      id: 'm02-q2',
      prompt: 'Which expression checks whether both `a > 0` and `b > 0` hold?',
      options: ['a > 0 && b > 0', 'a > 0 and b > 0', 'a > 0 & b > 0', 'both(a > 0, b > 0)'],
      correctIndex: 1,
      explanation: 'Logical conjunction in Python uses the keyword `and`.',
    },
  ],
  '03': [
    {
      id: 'm03-q1',
      prompt: 'How many iterations does `for i in range(1, 5):` execute?',
      options: ['5 iterations (1 to 5)', '4 iterations (1, 2, 3, 4)', '3 iterations (2, 3, 4)', '4 iterations (0, 1, 2, 3)'],
      correctIndex: 1,
      explanation: '`range(start, stop)` includes `start` and excludes `stop`, producing 1, 2, 3, 4.',
    },
    {
      id: 'm03-q2',
      prompt: 'Which statement immediately exits an iterative convergence loop early when tolerance is reached?',
      options: ['continue', 'pass', 'break', 'skip'],
      correctIndex: 2,
      explanation: '`break` terminates the innermost loop immediately, essential when `abs(f(c)) < tol` in Bisection or Newton-Raphson.',
    },
  ],
  '04': [
    {
      id: 'm04-q1',
      prompt: 'What is `nums[-1]` if `nums = [10, 20, 30, 40]`?',
      options: ['10', '30', '40', 'IndexError'],
      correctIndex: 2,
      explanation: 'Negative indexing starts from the end of the list, so `-1` accesses the last element (`40`).',
    },
    {
      id: 'm04-q2',
      prompt: 'What does `[x**2 for x in range(1, 4)]` produce?',
      options: ['[1, 4, 9]', '[1, 4, 9, 16]', '[0, 1, 4, 9]', '(1, 4, 9)'],
      correctIndex: 0,
      explanation: 'List comprehension squares each value in `range(1, 4)` (1, 2, 3) to produce `[1, 4, 9]`.',
    },
  ],
  '05': [
    {
      id: 'm05-q1',
      prompt: 'What is the key difference between a Python tuple and a list?',
      options: [
        'Tuples can only store integers',
        'Tuples are immutable after creation',
        'Tuples cannot be indexed',
        'Tuples automatically sort elements',
      ],
      correctIndex: 1,
      explanation: 'Tuples (`(a, b)`) are immutable sequences—ideal for fixed coordinate pairs or returning `(L, U)` from functions.',
    },
  ],
  '06': [
    {
      id: 'm06-q1',
      prompt: 'What is `len({1, 2, 2, 3, 3, 3})`?',
      options: ['6', '3', '2', 'TypeError'],
      correctIndex: 1,
      explanation: 'Sets store unique unordered elements only, so duplicates are removed leaving `{1, 2, 3}`.',
    },
  ],
  '07': [
    {
      id: 'm07-q1',
      prompt: 'How do you safely look up key `"tol"` in dictionary `cfg` with fallback `1e-6`?',
      options: ['cfg["tol"] ?? 1e-6', 'cfg.get("tol", 1e-6)', 'cfg.find("tol", 1e-6)', 'cfg.at("tol")'],
      correctIndex: 1,
      explanation: '`dict.get(key, default)` avoids a `KeyError` when the key is missing.',
    },
  ],
  '08': [
    {
      id: 'm08-q1',
      prompt: 'What does a function return if it finishes without executing a `return` statement?',
      options: ['0', 'False', 'None', 'Empty string ""'],
      correctIndex: 2,
      explanation: 'Functions without an explicit `return` value implicitly return `None`.',
    },
    {
      id: 'm08-q2',
      prompt: 'Which lambda defines $f(x) = x^2 + 1$ for passing into an integration solver?',
      options: ['lambda x: x**2 + 1', 'def lambda(x) = x**2 + 1', 'x -> x**2 + 1', 'fn(x) => x**2 + 1'],
      correctIndex: 0,
      explanation: '`lambda args: expression` creates an anonymous single-expression function in Python.',
    },
  ],
  '09': [
    {
      id: 'm09-q1',
      prompt: 'What does `f"{3.14159:.2f}"` evaluate to?',
      options: ['"3.14159"', '"3.14"', '"3.1"', '3.14'],
      correctIndex: 1,
      explanation: 'Format specifier `:.2f` rounds a float to 2 decimal places as a formatted string.',
    },
  ],
  '10': [
    {
      id: 'm10-q1',
      prompt: 'Why is `with open("data.csv", "r") as f:` preferred over `f = open(...)`?',
      options: [
        'It automatically parses CSV into NumPy arrays',
        'It guarantees the file is closed even if an error occurs',
        'It creates the file if missing',
        'It doubles disk read speed',
      ],
      correctIndex: 1,
      explanation: 'The `with` context manager automatically closes the file handle when the block exits.',
    },
  ],
  '11': [
    {
      id: 'm11-q1',
      prompt: 'What does `list(filter(lambda x: x > 0, [-2, 0, 3, -1, 5]))` return?',
      options: ['[False, False, True, False, True]', '[3, 5]', '[0, 3, 5]', '[-2, -1]'],
      correctIndex: 1,
      explanation: '`filter` keeps only elements where the predicate returns True.',
    },
  ],
  '12': [
    {
      id: 'm12-q1',
      prompt: 'Which built-in pairs index `i` with value `x` while iterating a list?',
      options: ['zip(x)', 'enumerate(x)', 'items(x)', 'index(x)'],
      correctIndex: 1,
      explanation: '`enumerate(iterable)` yields `(index, value)` tuples cleanly.',
    },
  ],
  '13': [
    {
      id: 'm13-q1',
      prompt: 'Which keyword turns a Python function into a lazy generator?',
      options: ['return', 'yield', 'next', 'async'],
      correctIndex: 1,
      explanation: '`yield` pauses function execution and produces items lazily one at a time.',
    },
  ],
  '14': [
    {
      id: 'm14-q1',
      prompt: 'What does `np.linspace(0, 1, 5)` generate?',
      options: [
        '[0, 1, 2, 3, 4]',
        '[0.0, 0.25, 0.5, 0.75, 1.0]',
        '[0.0, 0.2, 0.4, 0.6, 0.8]',
        '5 random numbers between 0 and 1',
      ],
      correctIndex: 1,
      explanation: '`np.linspace(start, stop, num)` creates `num` evenly spaced points inclusive of both endpoints.',
    },
    {
      id: 'm14-q2',
      prompt: 'In NumPy, what does `A @ B` compute for 2D matrices `A` and `B`?',
      options: ['Element-wise multiplication', 'Matrix multiplication', 'Element-wise division', 'Transpose'],
      correctIndex: 1,
      explanation: 'The `@` operator performs matrix multiplication (`np.matmul`), whereas `*` is element-wise.',
    },
  ],
  '15': [
    {
      id: 'm15-q1',
      prompt: 'Which SciPy subpackage provides `quad`, `simpson`, and `solve_ivp`?',
      options: ['scipy.linalg', 'scipy.integrate', 'scipy.optimize', 'scipy.interpolate'],
      correctIndex: 1,
      explanation: '`scipy.integrate` houses numerical quadrature (`quad`, `simpson`) and ODE solvers (`solve_ivp`).',
    },
  ],
  '16': [
    {
      id: 'm16-q1',
      prompt: 'Which Matplotlib function shades the area between a curve and the x-axis (as used in Trapezoidal plots)?',
      options: ['plt.shade()', 'plt.fill_between()', 'plt.area()', 'plt.bar_curve()'],
      correctIndex: 1,
      explanation: '`plt.fill_between(x, y1, y2)` fills the region under curves, used in notebooks 14–19.',
    },
  ],
  '17': [
    {
      id: 'm17-q1',
      prompt: 'What are the two core data structures in Pandas?',
      options: ['Array and Matrix', 'Series and DataFrame', 'List and Table', 'Vector and Grid'],
      correctIndex: 1,
      explanation: 'A `Series` is a 1D labeled array and a `DataFrame` is a 2D labeled table.',
    },
  ],
  '18': [
    {
      id: 'm18-q1',
      prompt: 'Which Pandas accessor selects rows and columns by explicit label names?',
      options: ['df.iloc[]', 'df.loc[]', 'df.ix[]', 'df.pos[]'],
      correctIndex: 1,
      explanation: '`.loc[]` selects by label; `.iloc[]` selects by integer position.',
    },
  ],
  '19': [
    {
      id: 'm19-q1',
      prompt: 'Which DataFrame method aggregates rows by category (e.g., mean error per solver)?',
      options: ['df.split()', 'df.groupby()', 'df.aggregate_by()', 'df.cluster()'],
      correctIndex: 1,
      explanation: '`df.groupby(col)` splits data into groups so aggregation functions like `.mean()` can be applied.',
    },
  ],
};
