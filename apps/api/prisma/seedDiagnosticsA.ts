export interface DiagnosticQuestionSeed {
  skillCode: string;
  questionText: string;
  type: 'single_mcq' | 'multi_mcq' | 'true_false';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  options: { id: string; text: string }[];
  correctAnswers: string[];
  explanation: string;
}

export const diagnosticQuestionsA: DiagnosticQuestionSeed[] = [
  // 1. ts-js (5)
  {
    skillCode: 'ts-js',
    questionText: 'What is the primary difference between TypeScript "unknown" and "any" types?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'unknown permits any property access without checking, whereas any enforces type guards' },
      { id: 'opt2', text: 'unknown is type-safe and forces narrowing or assertion before operations, while any bypasses all compiler checks' },
      { id: 'opt3', text: 'unknown can only hold primitive values, while any can hold objects' },
      { id: 'opt4', text: 'unknown is an alias for null and undefined' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'The unknown type is the type-safe counterpart of any. Anything is assignable to unknown, but unknown is not assignable to anything else without narrowing or a type assertion.'
  },
  {
    skillCode: 'ts-js',
    questionText: 'How does the JavaScript event loop handle microtasks (e.g., Promise.then callbacks) relative to macrotasks (e.g., setTimeout)?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Microtasks run only once every animation frame' },
      { id: 'opt2', text: 'Macrotasks always preempt microtasks when timers expire' },
      { id: 'opt3', text: 'The entire microtask queue is drained to completion immediately after each task before picking the next macrotask' },
      { id: 'opt4', text: 'Microtasks and macrotasks run in parallel worker threads' }
    ],
    correctAnswers: ['opt3'],
    explanation: 'The microtask queue has priority over macrotasks; before each new macrotask, the runtime drains all queued microtasks.'
  },
  {
    skillCode: 'ts-js',
    questionText: 'What does `Promise.allSettled([p1, p2])` return when `p1` resolves and `p2` rejects?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It immediately rejects with p2’s error' },
      { id: 'opt2', text: 'It resolves with an array of status objects describing both fulfilled and rejected outcomes' },
      { id: 'opt3', text: 'It resolves only with p1’s value and discards p2' },
      { id: 'opt4', text: 'It retries p2 automatically once' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Promise.allSettled waits for all promises to settle and returns an array with { status: "fulfilled", value } or { status: "rejected", reason }.'
  },
  {
    skillCode: 'ts-js',
    questionText: 'In TypeScript, what does the `Partial<T>` utility type produce?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'A type with all properties of T made optional' },
      { id: 'opt2', text: 'A type with all properties of T made readonly' },
      { id: 'opt3', text: 'A type containing only methods of T' },
      { id: 'opt4', text: 'A union of all property keys in T' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Partial<T> constructs a type with all properties of T set to optional, useful for update payloads.'
  },
  {
    skillCode: 'ts-js',
    questionText: 'True or False: Using `const` in JavaScript prevents mutating properties inside an object assigned to that variable.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'const prevents reassigning the binding itself, not mutating properties of the referenced object (use Object.freeze or readonly types for immutability).'
  },

  // 2. react (5)
  {
    skillCode: 'react',
    questionText: 'Which scenario will cause a React component using React.memo to re-render despite its primitive props remaining identical?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'A parent passes a new inline arrow function callback on every render without useCallback' },
      { id: 'opt2', text: 'The child component has internal CSS classes' },
      { id: 'opt3', text: 'The component is rendered inside a React Fragment' },
      { id: 'opt4', text: 'The child component has defaultProps defined' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'React.memo performs shallow comparison; an un-memoized inline function creates a new reference on every parent render.'
  },
  {
    skillCode: 'react',
    questionText: 'Why should array indices generally be avoided as React `key` props in dynamic lists that reorder or delete items?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Array indices are invalid JSX syntax' },
      { id: 'opt2', text: 'Index keys cause React to misassociate component state and DOM nodes when list order changes' },
      { id: 'opt3', text: 'React keys must always be UUID v4 strings' },
      { id: 'opt4', text: 'Index keys prevent onClick handlers from firing' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'When items shift positions, index keys stay tied to positions rather than items, causing stale state or incorrect DOM reuse.'
  },
  {
    skillCode: 'react',
    questionText: 'What is the purpose of the cleanup function returned from a `useEffect` hook?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To trigger an immediate re-render' },
      { id: 'opt2', text: 'To cancel subscriptions, timers, or listeners before the effect re-runs or the component unmounts' },
      { id: 'opt3', text: 'To reset all useState hooks to initial values' },
      { id: 'opt4', text: 'To persist component state to localStorage' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Returning a cleanup function prevents memory leaks and stale async callbacks across re-renders and unmounts.'
  },
  {
    skillCode: 'react',
    questionText: 'Which hook is specifically designed to avoid expensive recalculations on every render unless its dependencies change?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'useRef' },
      { id: 'opt2', text: 'useMemo' },
      { id: 'opt3', text: 'useId' },
      { id: 'opt4', text: 'useLayoutEffect' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'useMemo caches the computed return value between renders until one of its dependency values changes.'
  },
  {
    skillCode: 'react',
    questionText: 'True or False: Updating a `useRef` `.current` property triggers a React component re-render.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Mutating ref.current does not notify React or schedule a re-render, unlike setState.'
  },

  // 3. nodejs (5)
  {
    skillCode: 'nodejs',
    questionText: 'In Express 4, what happens if an `async` route handler throws an error or rejects without calling `next(err)`?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Express 4 automatically catches it and forwards it to error middleware' },
      { id: 'opt2', text: 'The promise rejects unhandled unless wrapped with try/catch or an asyncHandler utility' },
      { id: 'opt3', text: 'Express immediately returns HTTP 400' },
      { id: 'opt4', text: 'The browser automatically retries the request' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Express 4 does not catch rejected promises from async handlers automatically; an asyncHandler wrapper calling .catch(next) is needed.'
  },
  {
    skillCode: 'nodejs',
    questionText: 'Why are Node.js Streams preferred over `fs.readFile` when processing multi-hundred-megabyte files?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Streams encrypt the file automatically' },
      { id: 'opt2', text: 'Streams process data in small chunks with bounded memory usage instead of buffering the entire file in RAM' },
      { id: 'opt3', text: 'fs.readFile cannot read binary files' },
      { id: 'opt4', text: 'Streams run on a separate GPU thread' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Streams allow incremental processing with backpressure, keeping memory footprint small regardless of file size.'
  },
  {
    skillCode: 'nodejs',
    questionText: 'What is the main risk of calling synchronous functions like `fs.readFileSync` or `crypto.pbkdf2Sync` inside an HTTP request handler?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'It blocks the single-threaded event loop, stalling all concurrent requests' },
      { id: 'opt2', text: 'It deletes environment variables' },
      { id: 'opt3', text: 'It disables HTTPS' },
      { id: 'opt4', text: 'It bypasses CORS headers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Blocking synchronous calls prevent the event loop from serving other incoming requests until the operation completes.'
  },
  {
    skillCode: 'nodejs',
    questionText: 'Which HTTP status code is most appropriate when a POST request fails Zod payload validation?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: '200 OK' },
      { id: 'opt2', text: '400 Bad Request' },
      { id: 'opt3', text: '401 Unauthorized' },
      { id: 'opt4', text: '502 Bad Gateway' }
    ],
    correctAnswers: ['opt2'],
    explanation: '400 Bad Request indicates the client sent malformed or invalid input.'
  },
  {
    skillCode: 'nodejs',
    questionText: 'True or False: Express middleware order matters because requests pass through `app.use()` handlers sequentially in registration order.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Middleware executes in the order it is mounted; error-handling middleware must be registered after routes.'
  },

  // 4. python (5)
  {
    skillCode: 'python',
    questionText: 'Why is using a mutable object like `[]` as a default function argument (`def f(x=[]):`) a common Python pitfall?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Default list arguments raise a SyntaxError in Python 3' },
      { id: 'opt2', text: 'The default list is evaluated once at function definition time and shared across all calls' },
      { id: 'opt3', text: 'Lists passed as defaults become immutable tuples' },
      { id: 'opt4', text: 'Python garbage-collects the argument before the function runs' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Default argument values are bound once when def runs; use None as the default and create a new list inside the function.'
  },
  {
    skillCode: 'python',
    questionText: 'What is the primary advantage of a Python generator expression `(x*x for x in range(10**6))` over a list comprehension?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Generators yield items lazily one at a time, using O(1) memory instead of materializing the full list' },
      { id: 'opt2', text: 'Generators support random indexing like gen[500]' },
      { id: 'opt3', text: 'Generators automatically parallelize across CPU cores' },
      { id: 'opt4', text: 'Generators sort elements automatically' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Generators produce values on demand via the iterator protocol, avoiding large upfront memory allocation.'
  },
  {
    skillCode: 'python',
    questionText: 'What does a `with open(...) as f:` context manager guarantee in Python?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'The file is automatically closed even if an exception occurs inside the block' },
      { id: 'opt2', text: 'The file is encrypted on disk' },
      { id: 'opt3', text: 'The file is cached permanently in RAM' },
      { id: 'opt4', text: 'Only binary data can be read' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Context managers execute __exit__ on block exit, ensuring deterministic resource cleanup.'
  },
  {
    skillCode: 'python',
    questionText: 'Which built-in Python data structure provides O(1) average-time membership testing (`item in collection`)?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'list' },
      { id: 'opt2', text: 'tuple' },
      { id: 'opt3', text: 'set' },
      { id: 'opt4', text: 'deque' }
    ],
    correctAnswers: ['opt3'],
    explanation: 'Sets are hash-table backed, giving O(1) average lookup compared to O(n) for lists and tuples.'
  },
  {
    skillCode: 'python',
    questionText: 'True or False: In Python, `is` checks object identity while `==` checks value equality.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: '`is` compares memory identity (id(a) == id(b)), whereas `==` invokes __eq__ for value comparison.'
  },

  // 5. sys-design (5)
  {
    skillCode: 'sys-design',
    questionText: 'What is the primary difference between a write-through cache and a write-back (write-behind) cache?',
    type: 'single_mcq',
    difficulty: 'advanced',
    options: [
      { id: 'opt1', text: 'Write-through writes synchronously to both cache and backing DB before returning; write-back writes to cache first and asynchronously writes to DB' },
      { id: 'opt2', text: 'Write-through only stores read keys, whereas write-back stores write keys' },
      { id: 'opt3', text: 'Write-back guarantees zero data loss on node failure compared to write-through' },
      { id: 'opt4', text: 'Write-through requires NoSQL while write-back requires SQL' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Write-through prioritizes consistency by updating cache and DB together; write-back reduces write latency at the risk of losing un-flushed cache writes on crash.'
  },
  {
    skillCode: 'sys-design',
    questionText: 'According to the CAP theorem, during a network partition (P), a distributed data store must choose between which two guarantees?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Consistency (C) and Availability (A)' },
      { id: 'opt2', text: 'Compression (C) and Authentication (A)' },
      { id: 'opt3', text: 'Concurrency (C) and Atomicity (A)' },
      { id: 'opt4', text: 'Caching (C) and Auditing (A)' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'When a network partition happens, nodes must either reject/delay requests to preserve linearizable Consistency or serve potentially stale data to maintain Availability.'
  },
  {
    skillCode: 'sys-design',
    questionText: 'Why are message queues (e.g., Kafka, SQS, RabbitMQ) used between microservices?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'To replace relational databases entirely' },
      { id: 'opt2', text: 'To decouple producers from consumers, absorb traffic spikes, and enable asynchronous retries' },
      { id: 'opt3', text: 'To bypass TLS encryption' },
      { id: 'opt4', text: 'To eliminate DNS lookups' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Queues buffer bursty workloads and decouple service availability and processing speeds.'
  },
  {
    skillCode: 'sys-design',
    questionText: 'What problem does consistent hashing solve in distributed caches or sharded databases?',
    type: 'single_mcq',
    difficulty: 'advanced',
    options: [
      { id: 'opt1', text: 'It compresses JSON payloads automatically' },
      { id: 'opt2', text: 'It minimizes the number of keys that must be remapped when nodes are added or removed' },
      { id: 'opt3', text: 'It prevents SQL syntax errors' },
      { id: 'opt4', text: 'It replaces load balancers' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Unlike naive modulo hashing (hash(k) % N), consistent hashing only moves ~1/N keys when cluster size changes.'
  },
  {
    skillCode: 'sys-design',
    questionText: 'True or False: Horizontal scaling adds more machines to a pool, whereas vertical scaling increases resources (CPU/RAM) on a single machine.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Horizontal scaling (scaling out) distributes load across multiple nodes; vertical scaling (scaling up) upgrades hardware on one node.'
  },

  // 6. sql-db (5)
  {
    skillCode: 'sql-db',
    questionText: 'What is the primary purpose of adding a B-tree index on a frequently queried foreign key or filter column?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To speed up SELECT lookups and JOINs by avoiding full table scans' },
      { id: 'opt2', text: 'To encrypt row values' },
      { id: 'opt3', text: 'To automatically back up the table' },
      { id: 'opt4', text: 'To increase INSERT speed' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Indexes accelerate reads and joins at the cost of extra disk space and slight overhead on writes.'
  },
  {
    skillCode: 'sql-db',
    questionText: 'Which ACID property guarantees that a database transaction either completes all its changes or rolls back completely?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Atomicity' },
      { id: 'opt2', text: 'Isolation' },
      { id: 'opt3', text: 'Durability' },
      { id: 'opt4', text: 'Normalization' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Atomicity ensures all-or-nothing execution of a transaction.'
  },
  {
    skillCode: 'sql-db',
    questionText: 'What is the key difference between `INNER JOIN` and `LEFT JOIN`?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'INNER JOIN returns only matching rows; LEFT JOIN returns all rows from the left table plus matching rows (or NULLs) from the right table' },
      { id: 'opt2', text: 'LEFT JOIN deletes unmatched rows from the right table' },
      { id: 'opt3', text: 'INNER JOIN cannot join on foreign keys' },
      { id: 'opt4', text: 'LEFT JOIN only works on primary keys' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'LEFT JOIN preserves all left-table rows even when no matching row exists in the right table.'
  },
  {
    skillCode: 'sql-db',
    questionText: 'In relational database normalization, what does Third Normal Form (3NF) eliminate?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'All primary keys' },
      { id: 'opt2', text: 'Transitive dependencies where non-key attributes depend on other non-key attributes' },
      { id: 'opt3', text: 'All foreign key constraints' },
      { id: 'opt4', text: 'All string columns' }
    ],
    correctAnswers: ['opt2'],
    explanation: '3NF requires every non-key attribute to depend solely on the key, the whole key, and nothing but the key.'
  },
  {
    skillCode: 'sql-db',
    questionText: 'True or False: A `UNIQUE` constraint allows ensuring no two rows share the same value in a column (such as user email).',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'UNIQUE enforces uniqueness at the database engine level, preventing race-condition duplicates.'
  },

  // 7. adv-sql (5)
  {
    skillCode: 'adv-sql',
    questionText: 'What does the SQL window function DENSE_RANK() do when two rows have identical sorting values?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It skips the next numerical rank (e.g., 1, 1, 3)' },
      { id: 'opt2', text: 'It assigns both rows the same rank and assigns the immediately consecutive integer to the next row (e.g., 1, 1, 2)' },
      { id: 'opt3', text: 'It throws a runtime collision error unless a secondary key is specified' },
      { id: 'opt4', text: 'It assigns ranks randomly among tied rows' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'DENSE_RANK() leaves no gaps in ranking integers after ties, unlike RANK().'
  },
  {
    skillCode: 'adv-sql',
    questionText: 'How does a SQL window function (`OVER (PARTITION BY ...)`) differ from `GROUP BY`?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Window functions collapse rows into one row per group; GROUP BY preserves every row' },
      { id: 'opt2', text: 'Window functions compute aggregates across a partition while retaining individual detail rows' },
      { id: 'opt3', text: 'Window functions cannot use ORDER BY' },
      { id: 'opt4', text: 'GROUP BY is only supported in NoSQL' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Window functions evaluate over a frame of rows related to the current row without collapsing the result set.'
  },
  {
    skillCode: 'adv-sql',
    questionText: 'What is a Common Table Expression (CTE) defined with `WITH ... AS (...)` primarily used for?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Creating permanent tables on disk' },
      { id: 'opt2', text: 'Defining readable temporary named result sets scoped to a single query (and supporting recursion)' },
      { id: 'opt3', text: 'Bypassing database permissions' },
      { id: 'opt4', text: 'Disabling transactions' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'CTEs break complex queries into modular steps and allow recursive hierarchical queries.'
  },
  {
    skillCode: 'adv-sql',
    questionText: 'Which PostgreSQL command displays the actual execution plan, row counts, and timing of a query?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'DESCRIBE TABLE' },
      { id: 'opt2', text: 'EXPLAIN ANALYZE' },
      { id: 'opt3', text: 'SHOW INDEXES' },
      { id: 'opt4', text: 'VACUUM FULL' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'EXPLAIN ANALYZE executes the query and reports actual vs estimated rows and execution time per plan node.'
  },
  {
    skillCode: 'adv-sql',
    questionText: 'True or False: In SQL, `WHERE` filters rows before grouping, whereas `HAVING` filters groups after `GROUP BY`.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'WHERE runs prior to aggregation; HAVING filters aggregated group results.'
  },

  // 8. data-vis (5)
  {
    skillCode: 'data-vis',
    questionText: 'Which chart type is most effective for showing trends over continuous time?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Pie chart' },
      { id: 'opt2', text: 'Line chart' },
      { id: 'opt3', text: '3D exploded donut chart' },
      { id: 'opt4', text: 'Radar chart' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Line charts clearly encode continuity and rate of change across time intervals.'
  },
  {
    skillCode: 'data-vis',
    questionText: 'Why should bar charts normally start their numerical value axis at zero?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Because bar lengths visually encode magnitude; truncating the baseline exaggerates small differences' },
      { id: 'opt2', text: 'Because negative numbers cannot be plotted' },
      { id: 'opt3', text: 'Because browsers cannot render non-zero origins' },
      { id: 'opt4', text: 'To hide outliers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Bar charts rely on length proportionality; non-zero baselines distort visual comparisons.'
  },
  {
    skillCode: 'data-vis',
    questionText: 'When designing accessible charts, why should you avoid relying solely on red vs. green color encoding?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Red and green cannot render on OLED screens' },
      { id: 'opt2', text: 'Readers with red-green color vision deficiency cannot distinguish them without labels, icons, or contrasting luminance' },
      { id: 'opt3', text: 'Green increases SVG file size' },
      { id: 'opt4', text: 'Red is reserved for links' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Using colorblind-safe palettes plus direct labels/patterns ensures readability for all users.'
  },
  {
    skillCode: 'data-vis',
    questionText: 'Which visualization best reveals correlation and outliers between two continuous numeric variables?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Scatter plot' },
      { id: 'opt2', text: 'Pie chart' },
      { id: 'opt3', text: 'Stacked area chart' },
      { id: 'opt4', text: 'Gauge chart' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Scatter plots map two quantitative variables on X and Y axes to expose correlation, clusters, and anomalies.'
  },
  {
    skillCode: 'data-vis',
    questionText: 'True or False: High data-ink ratio means minimizing decorative clutter so attention stays on the data.',
    type: 'true_false',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Edward Tufte’s data-ink ratio principle encourages removing non-informative gridlines, 3D effects, and chartjunk.'
  },

  // 9. eda-pandas (5)
  {
    skillCode: 'eda-pandas',
    questionText: 'In Pandas, what is the difference between `.loc[]` and `.iloc[]`?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: '.loc selects by label/boolean mask; .iloc selects by integer position' },
      { id: 'opt2', text: '.loc only works on Series; .iloc only works on DataFrames' },
      { id: 'opt3', text: '.iloc modifies the DataFrame in place while .loc copies it' },
      { id: 'opt4', text: 'They are identical aliases' }
    ],
    correctAnswers: ['opt1'],
    explanation: '.loc uses row/column labels (inclusive slices), while .iloc uses 0-based integer positions.'
  },
  {
    skillCode: 'eda-pandas',
    questionText: 'Why is the median often preferred over the mean when summarizing heavily skewed income or latency data?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Median is faster to sort than sum' },
      { id: 'opt2', text: 'Median is robust to extreme outliers, whereas the mean is pulled toward the long tail' },
      { id: 'opt3', text: 'Mean cannot be computed on floating-point columns' },
      { id: 'opt4', text: 'Median ignores missing values only in SQL' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Extreme values strongly skew the arithmetic mean while leaving the 50th percentile (median) stable.'
  },
  {
    skillCode: 'eda-pandas',
    questionText: 'Which Pandas method checks how many missing (`NaN`/`None`) values exist in each column?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'df.isna().sum()' },
      { id: 'opt2', text: 'df.dropna().count()' },
      { id: 'opt3', text: 'df.unique()' },
      { id: 'opt4', text: 'df.pivot()' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'df.isna() creates a boolean DataFrame of nulls and .sum() counts True values per column.'
  },
  {
    skillCode: 'eda-pandas',
    questionText: 'Why should vectorized Pandas/NumPy operations be used instead of `.iterrows()` loops on large DataFrames?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Vectorized operations execute in compiled C loops and are orders of magnitude faster' },
      { id: 'opt2', text: 'iterrows() cannot read numeric columns' },
      { id: 'opt3', text: 'Vectorized operations automatically save CSV files' },
      { id: 'opt4', text: 'iterrows() only reads the first 100 rows' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Row-by-row Python iteration incurs heavy per-row boxing overhead compared to columnar C/SIMD operations.'
  },
  {
    skillCode: 'eda-pandas',
    questionText: 'True or False: Performing imputation or scaling on the entire dataset BEFORE splitting into train/test sets causes data leakage.',
    type: 'true_false',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Statistics (mean, std, median) must be fit strictly on the training split and then applied to validation/test sets.'
  },

  // 10. bi-modeling (5)
  {
    skillCode: 'bi-modeling',
    questionText: 'In a star schema used for BI analytics, what do Fact tables and Dimension tables store respectively?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Fact tables store measurable event metrics & foreign keys; Dimension tables store descriptive attributes (who, what, where, when)' },
      { id: 'opt2', text: 'Fact tables store user passwords; Dimension tables store SQL queries' },
      { id: 'opt3', text: 'Dimension tables store millions of transactions; Fact tables store lookup codes' },
      { id: 'opt4', text: 'Both tables store identical denormalized text' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Star schemas separate quantitative measurements (facts) from descriptive slicing context (dimensions).'
  },
  {
    skillCode: 'bi-modeling',
    questionText: 'What is a Slowly Changing Dimension (SCD) Type 2?',
    type: 'single_mcq',
    difficulty: 'advanced',
    options: [
      { id: 'opt1', text: 'Overwriting the old attribute in place with no history' },
      { id: 'opt2', text: 'Preserving full historical versions by inserting a new dimension row with effective start/end dates' },
      { id: 'opt3', text: 'Deleting inactive dimension rows nightly' },
      { id: 'opt4', text: 'Storing dimensions as JSON blobs' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'SCD Type 2 tracks historical attribute changes so past facts remain tied to the attribute values active at that time.'
  },
  {
    skillCode: 'bi-modeling',
    questionText: 'Why is defining a centralized semantic layer / metrics store valuable for BI dashboards?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It ensures KPIs like Revenue or Churn use one canonical formula across all teams and reports' },
      { id: 'opt2', text: 'It removes the need for a database' },
      { id: 'opt3', text: 'It replaces authentication' },
      { id: 'opt4', text: 'It limits dashboards to 1 chart' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Centralized metric definitions prevent conflicting numbers across departments.'
  },
  {
    skillCode: 'bi-modeling',
    questionText: 'What does "grain" of a fact table refer to?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'The exact level of detail represented by a single row (e.g., one order line item)' },
      { id: 'opt2', text: 'The database server CPU speed' },
      { id: 'opt3', text: 'The color theme of Power BI' },
      { id: 'opt4', text: 'The compression algorithm used for backups' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Clearly defining fact grain prevents accidental double-counting during joins and aggregations.'
  },
  {
    skillCode: 'bi-modeling',
    questionText: 'True or False: Joining two fact tables directly at different grains without care can cause fan-out double counting.',
    type: 'true_false',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Many-to-many joins across mismatched grains inflate sums unless aggregated first or joined via conformed dimensions.'
  },

  // 11. docker-k8s (5)
  {
    skillCode: 'docker-k8s',
    questionText: 'What is the main benefit of using multi-stage builds in a Dockerfile?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'They copy only compiled artifacts into a minimal final image, reducing image size and attack surface' },
      { id: 'opt2', text: 'They allow containers to run without a Linux kernel' },
      { id: 'opt3', text: 'They automatically deploy to AWS S3' },
      { id: 'opt4', text: 'They replace Kubernetes ingress controllers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Multi-stage builds keep build toolchains and dev dependencies out of the production runtime image.'
  },
  {
    skillCode: 'docker-k8s',
    questionText: 'Why should `COPY package*.json ./` and `RUN npm ci` appear BEFORE `COPY . .` in a Node.js Dockerfile?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Docker layer caching reuses installed node_modules when only application source code changes' },
      { id: 'opt2', text: 'npm refuses to run after COPY . .' },
      { id: 'opt3', text: 'It reduces CPU cores needed at runtime' },
      { id: 'opt4', text: 'It converts CommonJS to ESM' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Ordering less-frequently changing layers first maximizes Docker build cache hits.'
  },
  {
    skillCode: 'docker-k8s',
    questionText: 'What is the purpose of a `.dockerignore` file?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To exclude files like node_modules, .git, and .env from the Docker build context' },
      { id: 'opt2', text: 'To stop containers automatically at midnight' },
      { id: 'opt3', text: 'To block outbound HTTP requests from containers' },
      { id: 'opt4', text: 'To encrypt container logs' }
    ],
    correctAnswers: ['opt1'],
    explanation: '.dockerignore speeds up builds and prevents sensitive files like .env from leaking into image layers.'
  },
  {
    skillCode: 'docker-k8s',
    questionText: 'Why is running a container process as a non-root `USER` recommended?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It follows least privilege, limiting impact if the application process is compromised' },
      { id: 'opt2', text: 'Root users cannot open TCP ports above 1024' },
      { id: 'opt3', text: 'Non-root users double network bandwidth' },
      { id: 'opt4', text: 'Docker Compose requires non-root users' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Running as a non-root UID reduces privilege-escalation risk inside the container.'
  },
  {
    skillCode: 'docker-k8s',
    questionText: 'True or False: Data written to a container’s writable layer is lost when the container is removed unless stored in a Volume or external database.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Container filesystems are ephemeral; persistent state requires volumes or external managed storage.'
  },

  // 12. k8s-orch (5)
  {
    skillCode: 'k8s-orch',
    questionText: 'In Kubernetes, what is the difference between a `livenessProbe` and a `readinessProbe`?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'livenessProbe restarts an unhealthy container; readinessProbe removes the Pod from Service endpoints until ready to serve traffic' },
      { id: 'opt2', text: 'readinessProbe deletes the Deployment; livenessProbe scales nodes' },
      { id: 'opt3', text: 'They perform identical actions' },
      { id: 'opt4', text: 'livenessProbe only runs during cluster upgrades' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Readiness controls traffic routing, while liveness detects deadlocked processes that need a container restart.'
  },
  {
    skillCode: 'k8s-orch',
    questionText: 'Which Kubernetes resource manages rolling updates and ensures a desired number of identical Pod replicas stay running?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'ConfigMap' },
      { id: 'opt2', text: 'Deployment' },
      { id: 'opt3', text: 'Ingress' },
      { id: 'opt4', text: 'Secret' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'A Deployment manages ReplicaSets to maintain desired replica counts and perform zero-downtime rolling updates.'
  },
  {
    skillCode: 'k8s-orch',
    questionText: 'Why do Pods behind a Kubernetes `Service` get a stable virtual IP and DNS name?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Because Pod IPs are ephemeral and change whenever Pods are rescheduled or scaled' },
      { id: 'opt2', text: 'Because Kubernetes does not assign IPs to Pods' },
      { id: 'opt3', text: 'Because Services store application databases' },
      { id: 'opt4', text: 'Because Services compile Go binaries' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'A Service provides stable service discovery and load balancing across dynamic Pod endpoints selected by labels.'
  },
  {
    skillCode: 'k8s-orch',
    questionText: 'What does setting CPU/Memory `requests` and `limits` on a Pod container achieve?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Requests guide scheduler placement; limits cap maximum resource consumption to prevent noisy-neighbor exhaustion' },
      { id: 'opt2', text: 'Requests encrypt environment variables' },
      { id: 'opt3', text: 'Limits auto-provision cloud VPCs' },
      { id: 'opt4', text: 'They disable HorizontalPodAutoscaler' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Requests reserve guaranteed capacity on nodes, while limits prevent runaway memory/CPU usage.'
  },
  {
    skillCode: 'k8s-orch',
    questionText: 'True or False: Kubernetes `ConfigMap` objects are designed for non-sensitive configuration, whereas `Secret` objects hold sensitive credentials.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Secrets separate sensitive values (and support RBAC/encryption-at-rest policies) from general ConfigMap settings.'
  },

  // 13. aws-cloud (5)
  {
    skillCode: 'aws-cloud',
    questionText: 'In AWS IAM, what does the Principle of Least Privilege mean?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Granting every developer AdministratorAccess for convenience' },
      { id: 'opt2', text: 'Granting an identity only the specific permissions required to perform its intended task' },
      { id: 'opt3', text: 'Using the root account for daily CI/CD deployments' },
      { id: 'opt4', text: 'Making all S3 buckets public' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Least privilege minimizes blast radius if credentials or roles are compromised.'
  },
  {
    skillCode: 'aws-cloud',
    questionText: 'Why should an Amazon RDS database typically reside in private subnets rather than public subnets?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'To prevent direct internet exposure while allowing application servers inside the VPC to connect' },
      { id: 'opt2', text: 'RDS cannot run SQL in public subnets' },
      { id: 'opt3', text: 'Private subnets eliminate storage charges' },
      { id: 'opt4', text: 'Public subnets do not support PostgreSQL' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Placing databases in private subnets with restrictive Security Groups isolates them from external attackers.'
  },
  {
    skillCode: 'aws-cloud',
    questionText: 'What is a key operational limitation to design for when using serverless AWS Lambda functions?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Stateless execution, cold-start latency, and maximum execution timeout limits' },
      { id: 'opt2', text: 'Lambda cannot make HTTPS requests' },
      { id: 'opt3', text: 'Lambda requires manually patching the Linux OS' },
      { id: 'opt4', text: 'Lambda only runs Python 2' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Serverless functions are ephemeral and time-bounded, requiring external state storage and connection pooling strategies.'
  },
  {
    skillCode: 'aws-cloud',
    questionText: 'What does deploying an application across multiple Availability Zones (Multi-AZ) protect against?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Single data-center power, networking, or hardware failures' },
      { id: 'opt2', text: 'Application logic bugs in SQL queries' },
      { id: 'opt3', text: 'Expired domain names' },
      { id: 'opt4', text: 'Weak user passwords' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'AZs are isolated physical locations within a region, providing high availability against facility-level outages.'
  },
  {
    skillCode: 'aws-cloud',
    questionText: 'True or False: AWS Security Groups act as stateful virtual firewalls at the instance/ENI level.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Security Groups are stateful: return traffic for an allowed inbound request is automatically permitted outbound.'
  },

  // 14. cicd-github (5)
  {
    skillCode: 'cicd-github',
    questionText: 'In GitHub Actions, how should API keys and deployment tokens be stored and referenced in workflows?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Committed directly in `.github/workflows/deploy.yml`' },
      { id: 'opt2', text: 'Stored as encrypted Repository/Environment Secrets and referenced via `${{ secrets.KEY_NAME }}`' },
      { id: 'opt3', text: 'Written in README.md' },
      { id: 'opt4', text: 'Passed in PR titles' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'GitHub Secrets are encrypted at rest and masked in workflow logs.'
  },
  {
    skillCode: 'cicd-github',
    questionText: 'Why should a CI pipeline run typecheck, lint, unit tests, and build on every pull request before merge?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To catch regressions and build failures early before broken code reaches the main branch' },
      { id: 'opt2', text: 'To slow down code reviews intentionally' },
      { id: 'opt3', text: 'To bypass peer review' },
      { id: 'opt4', text: 'To automatically delete feature branches before merge' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Automated PR status checks enforce baseline code quality and keep main deployable.'
  },
  {
    skillCode: 'cicd-github',
    questionText: 'What is a Blue-Green deployment strategy?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Running two identical production environments and switching router traffic to the newly verified environment with instant rollback capability' },
      { id: 'opt2', text: 'Deploying directly onto developer laptops' },
      { id: 'opt3', text: 'Turning off the database during deployments' },
      { id: 'opt4', text: 'Using only blue and green UI colors' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Blue-Green minimizes downtime and allows immediate traffic cutback if health checks fail.'
  },
  {
    skillCode: 'cicd-github',
    questionText: 'Why is `npm ci` preferred over `npm install` inside CI/CD build pipelines?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'npm ci installs exact versions strictly from package-lock.json and fails if the lockfile is out of sync' },
      { id: 'opt2', text: 'npm ci skips installing devDependencies always' },
      { id: 'opt3', text: 'npm ci automatically upgrades major package versions' },
      { id: 'opt4', text: 'npm ci compiles TypeScript without tsconfig.json' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'npm ci ensures deterministic, reproducible dependency trees in CI environments.'
  },
  {
    skillCode: 'cicd-github',
    questionText: 'True or False: Caching `~/.npm` or dependency directories in GitHub Actions keyed by lockfile hash speeds up CI workflows.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Actions cache keyed on hashFiles("**/package-lock.json") avoids re-downloading packages when dependencies have not changed.'
  }
];
