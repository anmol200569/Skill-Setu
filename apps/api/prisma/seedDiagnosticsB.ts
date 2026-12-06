import { DiagnosticQuestionSeed } from './seedDiagnosticsA';

export const diagnosticQuestionsB: DiagnosticQuestionSeed[] = [
  // 15. ml-foundations (5)
  {
    skillCode: 'ml-foundations',
    questionText: 'When a machine learning model achieves 99% accuracy on training data but 62% on unseen test data, what is occurring?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Underfitting (high bias)' },
      { id: 'opt2', text: 'Overfitting (high variance)' },
      { id: 'opt3', text: 'Zero-shot generalization' },
      { id: 'opt4', text: 'Gradient vanishing' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Overfitting happens when a model memorizes training noise and fails to generalize to held-out data.'
  },
  {
    skillCode: 'ml-foundations',
    questionText: 'Why is Accuracy a misleading metric for a fraud-detection dataset where 99.5% of transactions are legitimate?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'A trivial classifier predicting "legitimate" always gets 99.5% accuracy while catching 0% of fraud; Precision/Recall/PR-AUC are better' },
      { id: 'opt2', text: 'Accuracy cannot be computed for binary labels' },
      { id: 'opt3', text: 'Accuracy ignores true negatives' },
      { id: 'opt4', text: 'Accuracy requires continuous regression targets' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Imbalanced classification requires metrics like F1-score, Precision-Recall AUC, or confusion-matrix analysis.'
  },
  {
    skillCode: 'ml-foundations',
    questionText: 'What is the primary role of L2 regularization (Ridge) in linear or neural models?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'To penalize large weights and shrink coefficients smoothly to reduce overfitting' },
      { id: 'opt2', text: 'To double the number of features' },
      { id: 'opt3', text: 'To convert classification into clustering' },
      { id: 'opt4', text: 'To remove the need for a loss function' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Adding lambda * sum(w^2) to the loss discourages overly complex models with extreme parameter weights.'
  },
  {
    skillCode: 'ml-foundations',
    questionText: 'What is k-fold cross-validation used for?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Reliably estimating generalization performance and tuning hyperparameters across multiple train/val splits' },
      { id: 'opt2', text: 'Compressing model weights for mobile devices' },
      { id: 'opt3', text: 'Labeling unlabeled datasets automatically' },
      { id: 'opt4', text: 'Replacing GPUs with CPUs' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'k-fold CV reduces variance in validation estimates by averaging scores over k rotating folds.'
  },
  {
    skillCode: 'ml-foundations',
    questionText: 'True or False: K-Means clustering is an unsupervised learning algorithm that does not require ground-truth labels.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'K-Means partitions unlabeled feature vectors into k clusters by minimizing within-cluster variance.'
  },

  // 16. llm-genai (5)
  {
    skillCode: 'llm-genai',
    questionText: 'What is temperature in LLM generation, and how does setting temperature to 0.0 affect model output?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It sets execution speed; 0.0 means maximum latency' },
      { id: 'opt2', text: 'It controls output sampling randomness; 0.0 yields greedy decoding with deterministic top-token choices' },
      { id: 'opt3', text: 'It limits maximum token length to zero' },
      { id: 'opt4', text: 'It enables multi-modal image inputs' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Temperature scales logits prior to softmax; 0.0 performs greedy decoding for consistent, factual outputs.'
  },
  {
    skillCode: 'llm-genai',
    questionText: 'Why should applications enforce schema validation (e.g., Zod) on LLM JSON responses even when using `responseMimeType: "application/json"`?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Models can still omit required fields, emit unexpected enum values, or violate business invariants' },
      { id: 'opt2', text: 'JSON cannot represent arrays' },
      { id: 'opt3', text: 'Zod converts JSON into SQL automatically' },
      { id: 'opt4', text: 'Browsers block unvalidated JSON' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Runtime schema validation prevents malformed LLM outputs from corrupting database writes or UI state.'
  },
  {
    skillCode: 'llm-genai',
    questionText: 'What is prompt injection in an LLM-powered application?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Untrusted user or document text crafted to override system instructions or exfiltrate hidden context' },
      { id: 'opt2', text: 'Compressing prompts to fit a context window' },
      { id: 'opt3', text: 'Caching system instructions for faster inference' },
      { id: 'opt4', text: 'Using few-shot examples in a prompt' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Prompt injection exploits LLMs treating untrusted input text as authoritative instructions.'
  },
  {
    skillCode: 'llm-genai',
    questionText: 'What does "few-shot prompting" mean?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Including a small number of input-output examples inside the prompt to guide format and reasoning' },
      { id: 'opt2', text: 'Retraining the full model weights on millions of rows' },
      { id: 'opt3', text: 'Calling an API fewer than 3 times' },
      { id: 'opt4', text: 'Lowering maxOutputTokens to 10' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Few-shot examples condition in-context behavior without modifying model weights.'
  },
  {
    skillCode: 'llm-genai',
    questionText: 'True or False: Function calling (tool use) allows an LLM to emit structured arguments so the host application can execute verified actions or queries.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Tool calling lets the model request structured function invocations handled safely by application code.'
  },

  // 17. rag-vector (5)
  {
    skillCode: 'rag-vector',
    questionText: 'Which similarity metric is most commonly preferred for normalized text embedding vector comparison in pgvector?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Manhattan distance (L1)' },
      { id: 'opt2', text: 'Cosine distance / Inner product' },
      { id: 'opt3', text: 'Hamming distance' },
      { id: 'opt4', text: 'Levenshtein distance' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'For unit-normalized embeddings, cosine distance and negative inner product accurately measure semantic direction.'
  },
  {
    skillCode: 'rag-vector',
    questionText: 'Why do RAG ingestion pipelines typically include chunk overlap (e.g., 10-20%) between adjacent text chunks?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'To preserve context when key sentences or definitions span a chunk boundary' },
      { id: 'opt2', text: 'To double vector storage bills intentionally' },
      { id: 'opt3', text: 'Because embeddings cannot encode more than 5 words' },
      { id: 'opt4', text: 'To remove punctuation' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Overlap prevents splitting an answer across two disconnected chunks during retrieval.'
  },
  {
    skillCode: 'rag-vector',
    questionText: 'What advantage does Hybrid Search (combining BM25 keyword search + dense vector search) offer over pure vector search?',
    type: 'single_mcq',
    difficulty: 'advanced',
    options: [
      { id: 'opt1', text: 'It captures both semantic meaning and exact matches for product codes, error IDs, and rare acronyms' },
      { id: 'opt2', text: 'It eliminates the need for chunking' },
      { id: 'opt3', text: 'It guarantees zero LLM hallucinations' },
      { id: 'opt4', text: 'It requires no database indexes' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Dense vectors excel at paraphrases, while lexical search excels at exact identifiers and rare terms.'
  },
  {
    skillCode: 'rag-vector',
    questionText: 'Why is an HNSW or IVFFlat index used on pgvector columns in production?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'To perform fast approximate nearest-neighbor (ANN) search instead of slow O(N) exact scans' },
      { id: 'opt2', text: 'To convert PNGs into PDFs' },
      { id: 'opt3', text: 'To enforce unique email constraints' },
      { id: 'opt4', text: 'To generate embeddings inside SQL triggers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'ANN indexes like HNSW keep vector retrieval latency low as document collections scale.'
  },
  {
    skillCode: 'rag-vector',
    questionText: 'True or False: Re-ranking retrieved top-K chunks with a cross-encoder before passing them to the LLM often improves answer precision.',
    type: 'true_false',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Cross-encoders jointly attend over query + chunk, yielding higher relevance ranking than bi-encoder cosine alone.'
  },

  // 18. pytorch-tf (5)
  {
    skillCode: 'pytorch-tf',
    questionText: 'In PyTorch, why is `optimizer.zero_grad()` called before `loss.backward()` in a standard training loop?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Because PyTorch accumulates gradients into `.grad` by default across backward passes' },
      { id: 'opt2', text: 'To reset model weights to zero every step' },
      { id: 'opt3', text: 'To move tensors from GPU to CPU' },
      { id: 'opt4', text: 'To disable Dropout layers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Clearing gradients prevents gradients from previous mini-batches from summing into the current step.'
  },
  {
    skillCode: 'pytorch-tf',
    questionText: 'What changes when you switch a PyTorch model to `model.eval()` and wrap inference in `with torch.no_grad():`?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Dropout/BatchNorm use inference behavior and autograd graph tracking is disabled, saving memory and time' },
      { id: 'opt2', text: 'The model automatically fine-tunes on test labels' },
      { id: 'opt3', text: 'All tensors become integer64' },
      { id: 'opt4', text: 'GPU usage increases tenfold' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'eval() sets deterministic inference layers and no_grad() avoids storing intermediate activations for backprop.'
  },
  {
    skillCode: 'pytorch-tf',
    questionText: 'What mechanism in the Transformer architecture allows each token to weigh relationships with all other tokens in the sequence?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Multi-Head Self-Attention' },
      { id: 'opt2', text: 'Max Pooling 2D' },
      { id: 'opt3', text: 'K-Means Centroids' },
      { id: 'opt4', text: 'Decision Tree Gini Impurity' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Self-attention computes Query-Key compatibility scores to aggregate contextual Value representations across tokens.'
  },
  {
    skillCode: 'pytorch-tf',
    questionText: 'Why are activation functions like ReLU or GELU necessary between linear layers in deep neural networks?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Without non-linear activations, stacked linear layers collapse into a single linear transformation' },
      { id: 'opt2', text: 'They convert text to UTF-8' },
      { id: 'opt3', text: 'They prevent GPU memory allocation' },
      { id: 'opt4', text: 'They replace loss functions' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Non-linearity allows neural networks to approximate complex non-linear decision boundaries.'
  },
  {
    skillCode: 'pytorch-tf',
    questionText: 'True or False: Transfer learning / fine-tuning adapts a pretrained model’s learned representations to a specialized task with much less data.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Fine-tuning leverages general features learned during large-scale pretraining.'
  },

  // 19. appsec-owasp (5)
  {
    skillCode: 'appsec-owasp',
    questionText: 'Which security defense effectively neutralizes SQL Injection in modern web backends?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Storing database passwords in base64 strings' },
      { id: 'opt2', text: 'Using parameterized queries / prepared statements instead of string concatenation' },
      { id: 'opt3', text: 'Enabling CORS with Access-Control-Allow-Origin: *' },
      { id: 'opt4', text: 'Encrypting client IP addresses in session logs' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Parameterized queries ensure user inputs are bound strictly as data values, never executable SQL.'
  },
  {
    skillCode: 'appsec-owasp',
    questionText: 'What is Cross-Site Scripting (XSS) and the primary defense against it in React apps?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Injecting malicious scripts into rendered pages; prevented by automatic JSX escaping and avoiding unsafe raw HTML injection' },
      { id: 'opt2', text: 'Slowing down CSS animations; prevented by Tailwind' },
      { id: 'opt3', text: 'Brute-forcing SSH keys; prevented by Redis' },
      { id: 'opt4', text: 'Overloading CPU threads; prevented by Web Workers' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'JSX escapes text by default; avoid dangerouslySetInnerHTML or sanitize untrusted HTML and validate URLs (blocking javascript:).'
  },
  {
    skillCode: 'appsec-owasp',
    questionText: 'What does Broken Object Level Authorization (BOLA / IDOR) mean in an API?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'An authenticated user can access or modify another user’s record simply by changing an ID parameter in the request' },
      { id: 'opt2', text: 'A server returns 404 for missing images' },
      { id: 'opt3', text: 'Passwords are shorter than 8 characters' },
      { id: 'opt4', text: 'A TLS certificate expired' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Always scope queries by `req.user.id` or verify ownership/RBAC before returning or mutating a resource.'
  },
  {
    skillCode: 'appsec-owasp',
    questionText: 'Why should passwords never be stored using plain SHA-256 hashes without salt or key stretching?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Fast unsalted hashes are vulnerable to rainbow tables and GPU brute-force attacks; use Argon2id or bcrypt' },
      { id: 'opt2', text: 'SHA-256 only accepts numbers' },
      { id: 'opt3', text: 'PostgreSQL cannot store hex strings' },
      { id: 'opt4', text: 'SHA-256 is reversible with base64 decode' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Memory-hard, salted password hashing functions like Argon2id or bcrypt make offline cracking prohibitively slow.'
  },
  {
    skillCode: 'appsec-owasp',
    questionText: 'True or False: Checking user permissions only in the frontend UI is sufficient to secure admin endpoints.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt2'],
    explanation: 'Client UI checks are purely UX; attackers can call API routes directly, so authorization must be enforced on the server.'
  },

  // 20. auth-iam (5)
  {
    skillCode: 'auth-iam',
    questionText: 'What is the security purpose of PKCE (Proof Key for Code Exchange) in OAuth 2.0 public clients like SPAs?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It prevents authorization code interception attacks without needing a static client_secret in browser code' },
      { id: 'opt2', text: 'It stores user passwords in localStorage' },
      { id: 'opt3', text: 'It disables token expiration' },
      { id: 'opt4', text: 'It replaces HTTPS' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'PKCE binds the authorization code exchange to a dynamically generated code_verifier.'
  },
  {
    skillCode: 'auth-iam',
    questionText: 'What happens if an API verifies JWTs without checking the signature or `exp` (expiration) claim?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Attackers can forge arbitrary user/role claims or replay expired tokens indefinitely' },
      { id: 'opt2', text: 'The JWT shrinks in byte size' },
      { id: 'opt3', text: 'The browser automatically refreshes the token' },
      { id: 'opt4', text: 'CORS becomes stricter' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Base64-encoded JWT payloads are readable by anyone; cryptographic signature and expiry verification are mandatory.'
  },
  {
    skillCode: 'auth-iam',
    questionText: 'Why should `SUPABASE_SERVICE_ROLE_KEY` NEVER be exposed in frontend (`VITE_*`) code?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'It bypasses Row Level Security (RLS) and grants full admin access to the entire project' },
      { id: 'opt2', text: 'Vite cannot bundle strings longer than 32 chars' },
      { id: 'opt3', text: 'It slows down CSS rendering' },
      { id: 'opt4', text: 'It only works on localhost' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Frontend bundles are public to any user; privileged keys must stay strictly server-side.'
  },
  {
    skillCode: 'auth-iam',
    questionText: 'In RBAC (Role-Based Access Control), what is the difference between Authentication (401) and Authorization (403)?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Authentication verifies who the user is (401 if missing/invalid); Authorization checks whether their role permits the action (403 if denied)' },
      { id: 'opt2', text: '403 means server crashed; 401 means rate limit exceeded' },
      { id: 'opt3', text: 'They mean the exact same thing' },
      { id: 'opt4', text: 'Authorization runs before login' }
    ],
    correctAnswers: ['opt1'],
    explanation: '401 Unauthorized indicates unauthenticated identity; 403 Forbidden indicates authenticated identity lacking permission.'
  },
  {
    skillCode: 'auth-iam',
    questionText: 'True or False: Setting `HttpOnly`, `Secure`, and `SameSite` flags on session cookies protects against XSS cookie theft and CSRF.',
    type: 'true_false',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'HttpOnly blocks JS document.cookie access, Secure requires HTTPS, and SameSite mitigates cross-site request forgery.'
  },

  // 21. netsec-threat (5)
  {
    skillCode: 'netsec-threat',
    questionText: 'What does an overly permissive CORS configuration (`origin: *` with `credentials: true`) risk?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Allowing arbitrary malicious websites to make credentialed cross-origin requests and read responses' },
      { id: 'opt2', text: 'Blocking localhost development' },
      { id: 'opt3', text: 'Breaking PostgreSQL indexes' },
      { id: 'opt4', text: 'Preventing static CSS loading' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'CORS origins should be restricted to an explicit allowlist of trusted frontend domains.'
  },
  {
    skillCode: 'netsec-threat',
    questionText: 'Why is rate limiting critical on AI generation and authentication endpoints?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To defend against brute-force credential stuffing, DoS, and runaway LLM API cost abuse' },
      { id: 'opt2', text: 'To compress HTTP headers' },
      { id: 'opt3', text: 'To disable TLS' },
      { id: 'opt4', text: 'To cache React components' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Rate limiting bounds per-user/IP request frequency and protects downstream compute and billing.'
  },
  {
    skillCode: 'netsec-threat',
    questionText: 'What security benefits do HTTP headers set by `helmet` (such as `X-Content-Type-Options: nosniff` and `CSP`) provide?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'They instruct browsers to prevent MIME-sniffing, clickjacking, and unauthorized script execution' },
      { id: 'opt2', text: 'They speed up SQL joins' },
      { id: 'opt3', text: 'They replace user login' },
      { id: 'opt4', text: 'They auto-scale Kubernetes pods' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Defense-in-depth HTTP security headers harden browser behavior against common client-side exploits.'
  },
  {
    skillCode: 'netsec-threat',
    questionText: 'What is TLS termination at a reverse proxy or load balancer?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Decrypting incoming HTTPS traffic at the edge/proxy before forwarding to internal application servers' },
      { id: 'opt2', text: 'Disabling encryption for all external users' },
      { id: 'opt3', text: 'Deleting SSL certificates every hour' },
      { id: 'opt4', text: 'Blocking port 443' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'TLS termination centralizes certificate management and offloads cryptographic work at the edge.'
  },
  {
    skillCode: 'netsec-threat',
    questionText: 'True or False: Returning HTTP 429 Too Many Requests with a `Retry-After` header is the standard response when a rate limit is exceeded.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: '429 Too Many Requests informs clients cleanly when to back off and retry.'
  },

  // 22. tech-writing (5)
  {
    skillCode: 'tech-writing',
    questionText: 'What is the primary purpose of an Architecture Decision Record (ADR)?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To document the context, options considered, decision made, and trade-offs/consequences for a significant technical choice' },
      { id: 'opt2', text: 'To replace unit tests' },
      { id: 'opt3', text: 'To track daily employee attendance' },
      { id: 'opt4', text: 'To store database passwords' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'ADRs preserve the "why" behind architectural decisions for future maintainers.'
  },
  {
    skillCode: 'tech-writing',
    questionText: 'What makes a blameless post-mortem effective after a production outage?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Focusing on systemic gaps, timeline facts, root causes, and concrete preventive action items rather than blaming individuals' },
      { id: 'opt2', text: 'Hiding the incident from stakeholders' },
      { id: 'opt3', text: 'Rewriting git history to remove the commit' },
      { id: 'opt4', text: 'Writing only "fixed it" with no follow-up' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Blameless post-mortems foster psychological safety and turn outages into lasting system improvements.'
  },
  {
    skillCode: 'tech-writing',
    questionText: 'Which elements are essential in clear REST API documentation for external or frontend consumers?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Method, path, auth requirements, request schema/examples, and success + error status responses' },
      { id: 'opt2', text: 'Only the server CPU model' },
      { id: 'opt3', text: 'Only internal variable names without examples' },
      { id: 'opt4', text: 'Raw binary memory dumps' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Concrete request/response contracts and error codes let consumers integrate without reading backend source.'
  },
  {
    skillCode: 'tech-writing',
    questionText: 'When writing an RFC (Request for Comments) for a cross-team change, what should appear near the top?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'A concise problem statement, goals, non-goals, and proposed approach summary' },
      { id: 'opt2', text: '500 lines of unannotated stack traces' },
      { id: 'opt3', text: 'Only UI screenshots with no text' },
      { id: 'opt4', text: 'A list of unrelated bugs' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Leading with goals, non-goals, and context aligns reviewers quickly on scope.'
  },
  {
    skillCode: 'tech-writing',
    questionText: 'True or False: README setup instructions should document every required environment variable and how to verify the app locally.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Accurate env documentation and quickstart steps allow new contributors to run and test reliably.'
  },

  // 23. stakeholder-mgt (5)
  {
    skillCode: 'stakeholder-mgt',
    questionText: 'When presenting an engineering delay or technical debt trade-off to non-technical executives, what is the best framing?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Translate technical constraints into user impact, delivery timeline options, risks, and clear recommendations' },
      { id: 'opt2', text: 'Recite low-level compiler flags and dependency trees' },
      { id: 'opt3', text: 'Wait until the launch date passes before mentioning risks' },
      { id: 'opt4', text: 'Commit to impossible deadlines to avoid hard conversations' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Outcome-oriented options empower leadership to make informed scope vs. timeline decisions.'
  },
  {
    skillCode: 'stakeholder-mgt',
    questionText: 'How should conflicting feature requests from two key stakeholders be handled?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'Align both parties on shared business goals, quantify impact vs. effort, and document the agreed priority order' },
      { id: 'opt2', text: 'Say yes to both secretly and miss both deadlines' },
      { id: 'opt3', text: 'Ignore whichever stakeholder emailed second' },
      { id: 'opt4', text: 'Build neither feature' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Transparent prioritization anchored in shared goals builds trust even when saying no.'
  },
  {
    skillCode: 'stakeholder-mgt',
    questionText: 'When is the ideal time to communicate a newly discovered scope risk that affects a milestone?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'As early as possible once verified, accompanied by mitigation options' },
      { id: 'opt2', text: 'On the day of the release demo' },
      { id: 'opt3', text: 'Only after the project finishes' },
      { id: 'opt4', text: 'Never, if the team works weekends' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Early transparency gives stakeholders time to adjust launch plans or scope cleanly.'
  },
  {
    skillCode: 'stakeholder-mgt',
    questionText: 'What makes a weekly status update most useful to busy stakeholders?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'A brief summary of progress, current status (Green/Yellow/Red), blockers/decisions needed, and next milestones' },
      { id: 'opt2', text: 'Every git commit hash from the week' },
      { id: 'opt3', text: 'A 10-page narrative essay' },
      { id: 'opt4', text: 'No summary, just a link to Jira' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Structured executive summaries highlight risks and decisions needed without burying readers in noise.'
  },
  {
    skillCode: 'stakeholder-mgt',
    questionText: 'True or False: Saying "no, not now" with clear reasoning and an alternative path is healthier than overpromising.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Predictable delivery and honest trade-offs sustain long-term stakeholder credibility.'
  },

  // 24. agile-teamwork (5)
  {
    skillCode: 'agile-teamwork',
    questionText: 'What is the main goal of an Agile Sprint Retrospective?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'To reflect on team processes, celebrate what worked, and agree on 1-2 actionable improvements for the next sprint' },
      { id: 'opt2', text: 'To demo new UI to external customers' },
      { id: 'opt3', text: 'To assign blame for missed story points' },
      { id: 'opt4', text: 'To write production SQL migrations' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Retrospectives drive continuous process improvement within the delivery team.'
  },
  {
    skillCode: 'agile-teamwork',
    questionText: 'What characterizes a high-quality, constructive code review comment?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Explaining the "why" objectively, distinguishing blocking bugs from optional nits, and suggesting clear improvements' },
      { id: 'opt2', text: 'Commenting "this code is terrible" with no explanation' },
      { id: 'opt3', text: 'Approving 2,000-line PRs in 5 seconds without reading' },
      { id: 'opt4', text: 'Blocking merges solely over personal formatting preferences already handled by a linter' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Respectful, specific feedback improves code quality and mentors teammates.'
  },
  {
    skillCode: 'agile-teamwork',
    questionText: 'Why is keeping Pull Requests small and focused on one logical change recommended?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Small PRs are faster to review thoroughly, easier to test, and safer to revert if needed' },
      { id: 'opt2', text: 'Git refuses commits over 50 lines' },
      { id: 'opt3', text: 'Small PRs skip CI pipelines' },
      { id: 'opt4', text: 'Small PRs eliminate merge conflicts forever' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Review quality drops sharply on huge PRs; incremental changes reduce defect escape rates.'
  },
  {
    skillCode: 'agile-teamwork',
    questionText: 'During a daily standup, what should teammates focus on sharing?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Progress toward the sprint goal, upcoming focus, and any blockers needing help' },
      { id: 'opt2', text: 'Deep 30-minute architecture debates involving everyone' },
      { id: 'opt3', text: 'Line-by-line code walkthroughs' },
      { id: 'opt4', text: 'Quarterly HR policies' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Standups surface blockers quickly; detailed discussions should move to targeted follow-ups.'
  },
  {
    skillCode: 'agile-teamwork',
    questionText: 'True or False: Pair programming helps spread domain knowledge across a team and catch design issues early.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Pairing reduces bus-factor silos and accelerates onboarding on complex modules.'
  },

  // 25. prod-discovery (5)
  {
    skillCode: 'prod-discovery',
    questionText: 'What is the most important thing to establish first in a Product Requirements Document (PRD)?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'The user problem being solved, target users, and measurable success criteria' },
      { id: 'opt2', text: 'Exact CSS hex codes for every button' },
      { id: 'opt3', text: 'Database table column types before validating user need' },
      { id: 'opt4', text: 'Which framework version engineers must install' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Anchoring on the user problem and success metrics prevents building polished solutions to the wrong problem.'
  },
  {
    skillCode: 'prod-discovery',
    questionText: 'What defines an effective Minimum Viable Product (MVP)?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'The smallest reliable slice that delivers core user value and tests your key hypothesis with real users' },
      { id: 'opt2', text: 'A broken prototype with dead buttons and fake data' },
      { id: 'opt3', text: 'A product with every conceivable enterprise feature before launch' },
      { id: 'opt4', text: 'An internal slide deck with no working software' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'An MVP is minimal in scope yet genuinely usable so real feedback is trustworthy.'
  },
  {
    skillCode: 'prod-discovery',
    questionText: 'During user discovery interviews, why should you ask about past behavior ("Tell me about the last time you...") instead of hypothetical futures ("Would you use...")?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'People reliably recall real past friction, whereas hypothetical future questions trigger polite optimism bias' },
      { id: 'opt2', text: 'Future questions are illegal under GDPR' },
      { id: 'opt3', text: 'Past behavior questions take 2 seconds' },
      { id: 'opt4', text: 'Users do not know what features exist' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Grounded behavioral stories reveal actual workarounds, pain severity, and willingness to act.'
  },
  {
    skillCode: 'prod-discovery',
    questionText: 'Why is including an explicit "Non-Goals / Out of Scope" section valuable in a PRD?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'It prevents scope creep and aligns design/engineering on what NOT to build in the current release' },
      { id: 'opt2', text: 'It lists competitors to copy' },
      { id: 'opt3', text: 'It replaces QA testing' },
      { id: 'opt4', text: 'It hides missing requirements' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Clear boundaries protect delivery velocity and focus.'
  },
  {
    skillCode: 'prod-discovery',
    questionText: 'True or False: Prioritization frameworks like RICE (Reach, Impact, Confidence, Effort) help compare feature ideas objectively.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'RICE structures trade-offs by balancing expected user impact and confidence against engineering effort.'
  },

  // 26. product-analytics (5)
  {
    skillCode: 'product-analytics',
    questionText: 'What is a "North Star Metric" for a product?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'A single core metric that best captures the recurring value delivered to users and correlates with long-term growth' },
      { id: 'opt2', text: 'Total number of lines of code deployed' },
      { id: 'opt3', text: 'Pageviews on the 404 error page' },
      { id: 'opt4', text: 'Server uptime percentage alone' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'A North Star Metric aligns teams around real customer value (e.g., weekly completed learning milestones) rather than vanity metrics.'
  },
  {
    skillCode: 'product-analytics',
    questionText: 'Why is cohort retention analysis more informative than looking only at total Monthly Active Users (MAU)?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'High acquisition spend can mask severe churn in MAU, whereas cohorts show whether new users actually stick over time' },
      { id: 'opt2', text: 'MAU cannot be plotted on a line chart' },
      { id: 'opt3', text: 'Cohorts only count paying enterprise users' },
      { id: 'opt4', text: 'Retention ignores signup dates' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Cohort curves reveal true product-market fit and whether onboarding changes improved retention.'
  },
  {
    skillCode: 'product-analytics',
    questionText: 'In a multi-step onboarding funnel (Signup -> Profile -> First Assessment -> Course), what does funnel drop-off analysis identify?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'The exact step where the highest proportion of users abandon the flow so you can fix friction there first' },
      { id: 'opt2', text: 'Which CSS font loads fastest' },
      { id: 'opt3', text: 'How much RAM the browser uses' },
      { id: 'opt4', text: 'The database backup schedule' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Funnel conversion rates pinpoint the highest-leverage UX bottlenecks.'
  },
  {
    skillCode: 'product-analytics',
    questionText: 'In an A/B experiment, why should you wait for the predetermined sample size instead of stopping as soon as p < 0.05 on day 1?',
    type: 'single_mcq',
    difficulty: 'advanced',
    options: [
      { id: 'opt1', text: 'Peeking and stopping early inflates false-positive rates and misses novelty/day-of-week effects' },
      { id: 'opt2', text: 'p-values always equal 1.0 on day 1' },
      { id: 'opt3', text: 'A/B tests cannot run on weekends' },
      { id: 'opt4', text: 'Analytics tools only update monthly' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Repeated significance testing without sequential correction causes spurious winners.'
  },
  {
    skillCode: 'product-analytics',
    questionText: 'True or False: "Vanity metrics" like raw cumulative signups look impressive on slides but do not indicate whether users are active or succeeding.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Actionable metrics tie directly to engagement, retention, and outcomes rather than monotonically rising totals.'
  },

  // 27. user-research (5)
  {
    skillCode: 'user-research',
    questionText: 'During a moderated usability test, what should the facilitator do when a participant struggles to find a button?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Observe quietly, ask what they expect to happen, and avoid leading them to the answer immediately' },
      { id: 'opt2', text: 'Take the mouse and click it for them right away' },
      { id: 'opt3', text: 'Tell them they failed the test' },
      { id: 'opt4', text: 'End the session immediately' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Resisting the urge to rescue users reveals genuine mental-model mismatches and discoverability flaws.'
  },
  {
    skillCode: 'user-research',
    questionText: 'What does WCAG contrast compliance (at least 4.5:1 for normal text) ensure?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Text remains legible for users with low vision, color deficiency, or glare on mobile screens' },
      { id: 'opt2', text: 'Images download twice as fast' },
      { id: 'opt3', text: 'Forms automatically submit without validation' },
      { id: 'opt4', text: 'Fonts always render in serif' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Sufficient foreground/background luminance contrast is fundamental to accessible UI design.'
  },
  {
    skillCode: 'user-research',
    questionText: 'Why are interactive keyboard focus states (`:focus-visible`) and `aria-label` attributes essential on icon-only buttons?',
    type: 'single_mcq',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'Keyboard users need visible focus rings to know where they are, and screen readers need labels to announce button purpose' },
      { id: 'opt2', text: 'They prevent Tailwind from purging CSS' },
      { id: 'opt3', text: 'They increase Lighthouse SEO spam' },
      { id: 'opt4', text: 'They disable mobile touch events' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Without accessible names and focus indicators, icon buttons are unusable for assistive technology and keyboard-only navigation.'
  },
  {
    skillCode: 'user-research',
    questionText: 'What is the value of creating a Customer Journey Map before redesigning a multi-step workflow?',
    type: 'single_mcq',
    difficulty: 'intermediate',
    options: [
      { id: 'opt1', text: 'It visualizes every touchpoint, user emotion, and pain point end-to-end across screens' },
      { id: 'opt2', text: 'It generates backend Prisma migrations' },
      { id: 'opt3', text: 'It replaces usability testing' },
      { id: 'opt4', text: 'It enforces dark mode colors' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Journey mapping exposes dropped context and dead ends between individual pages.'
  },
  {
    skillCode: 'user-research',
    questionText: 'True or False: Empty states and error states are critical UX touchpoints that should guide the user on what to do next.',
    type: 'true_false',
    difficulty: 'beginner',
    options: [
      { id: 'opt1', text: 'True' },
      { id: 'opt2', text: 'False' }
    ],
    correctAnswers: ['opt1'],
    explanation: 'Clear empty and error states prevent confusion and dead ends by offering actionable recovery paths.'
  }
];
