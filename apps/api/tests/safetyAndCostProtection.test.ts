import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import AdmZip from 'adm-zip';
import { createApp, isOriginAllowed } from '../src/app';
import { getPrismaClient, prisma } from '../src/lib/prisma';
import {
  cleanupExpiredRateLimitRows,
  resetRateLimiters
} from '../src/middleware/rateLimiter';
import {
  extractTextFromBuffer,
  validateFileMetadata
} from '../src/services/fileExtractionService';

const app = createApp();

function createRealPdfBuffer(text: string): Buffer {
  const escaped = text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const streamContent = `BT\n/F1 12 Tf\n72 720 Td\n(${escaped}) Tj\nET\n`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'latin1')} >>\nstream\n${streamContent}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

function createRealDocxBuffer(text: string): Buffer {
  const zip = new AdmZip();
  zip.addFile(
    '[Content_Types].xml',
    Buffer.from(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
      'utf8'
    )
  );
  zip.addFile(
    '_rels/.rels',
    Buffer.from(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
      'utf8'
    )
  );
  zip.addFile(
    'word/document.xml',
    Buffer.from(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>${text}</w:t></w:r></w:p>
  </w:body>
</w:document>`,
      'utf8'
    )
  );
  return zip.toBuffer();
}

function createRealPptxBuffer(slideText: string): Buffer {
  const zip = new AdmZip();
  zip.addFile(
    'ppt/slides/slide1.xml',
    Buffer.from(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${slideText}</a:t></a:r></a:p></p:txBody></p:sp></p:txBody></p:spTree></p:cSld>
</p:sld>`,
      'utf8'
    )
  );
  return zip.toBuffer();
}

describe('Task 4: Cost Protection, Upload Validation & Production Security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimiters();
    delete process.env.ENFORCE_RATE_LIMIT_IN_TESTS;
  });

  afterEach(() => {
    delete process.env.ENFORCE_RATE_LIMIT_IN_TESTS;
    resetRateLimiters();
  });

  describe('Per-User AI Rate Limits & Daily Caps (Fail-Open In-Memory Path)', () => {
    it('enforces per-user AI Mentor minute rate limit with friendly 429 message without blocking other users', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';
      vi.spyOn(getPrismaClient(), '$queryRaw').mockRejectedValue(
        new Error('relation "rate_limit_counters" does not exist')
      );
      vi.spyOn(prisma.chatMessage, 'count').mockResolvedValue(0);
      vi.spyOn(prisma.profile, 'findUnique').mockResolvedValue({
        userId: 'test-learner-uuid',
        preferredLanguage: 'en',
        targetRole: { title: 'Full-Stack Developer', skillsRequired: [] }
      } as any);
      vi.spyOn(prisma.role, 'findFirst').mockResolvedValue({
        id: 'role-1',
        title: 'Full-Stack Developer',
        skillsRequired: []
      } as any);
      vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'create').mockResolvedValue({
        id: 'msg-1',
        createdAt: new Date()
      } as any);

      for (let i = 0; i < 10; i++) {
        const okRes = await request(app)
          .post('/api/v1/assistant/chat')
          .set('Authorization', 'Bearer test-learner-token')
          .send({ message: `Question ${i}` });
        expect(okRes.status).toBe(200);
      }

      const blockedRes = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'One too many' });
      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.error).toBe('TooManyRequests');
      expect(blockedRes.body.message).toContain('too quickly');

      // Different user (trainer) retains independent quota
      const otherUserRes = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-trainer-token')
        .send({ message: 'Separate user check' });
      expect(otherUserRes.status).toBe(200);
    });

    it('enforces AI Mentor daily cap (40/day) with friendly reset guidance', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';
      vi.spyOn(getPrismaClient(), '$queryRaw').mockRejectedValue(
        new Error('relation "rate_limit_counters" does not exist')
      );
      vi.spyOn(prisma.chatMessage, 'count').mockResolvedValueOnce(40);

      const res = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'Over daily limit' });

      expect(res.status).toBe(429);
      expect(res.body.error).toBe('DailyLimitExceeded');
      expect(res.body.message).toMatch(/daily ai mentor limit/i);
    });

    it('enforces AI Quiz generation minute limit (5/min) and daily cap (15/day)', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';
      vi.spyOn(getPrismaClient(), '$queryRaw').mockRejectedValue(
        new Error('relation "rate_limit_counters" does not exist')
      );
      vi.spyOn(prisma.quiz, 'count').mockResolvedValueOnce(15);

      const dailyBlocked = await request(app)
        .post('/api/v1/quizzes/generate')
        .set('Authorization', 'Bearer test-learner-token')
        .send({
          title: 'Daily Cap Quiz Test',
          topicOrText: 'Distributed systems consensus and replication fundamentals for backend roles.'
        });

      expect(dailyBlocked.status).toBe(429);
      expect(dailyBlocked.body.error).toBe('DailyLimitExceeded');
      expect(dailyBlocked.body.message).toMatch(/daily ai quiz generation limit/i);

      resetRateLimiters();
      vi.spyOn(prisma.quiz, 'count').mockResolvedValue(0);

      // 5 invalid/burst requests pass rate limiter and hit Zod 400; 6th hits 429 burst limit
      for (let i = 0; i < 5; i++) {
        const res = await request(app)
          .post('/api/v1/quizzes/generate')
          .set('Authorization', 'Bearer test-learner-token')
          .send({ title: 'x' });
        expect(res.status).toBe(400);
      }

      const burstBlocked = await request(app)
        .post('/api/v1/quizzes/generate')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ title: 'x' });
      expect(burstBlocked.status).toBe(429);
      expect(burstBlocked.body.error).toBe('TooManyRequests');
      expect(burstBlocked.body.message).toMatch(/wait a minute/i);
    });
  });

  describe('Persistent Postgres Rate Limiter (rate_limit_counters)', () => {
    it('allows requests on happy path via atomic $queryRaw upsert and returns quota headers', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';

      const counts = new Map<string, number>();
      const queryRawSpy = vi
        .spyOn(getPrismaClient(), '$queryRaw')
        .mockImplementation(((_strings: TemplateStringsArray, ...values: unknown[]) => {
          const limitKey = String(values[0]);
          const nextCount = (counts.get(limitKey) || 0) + 1;
          counts.set(limitKey, nextCount);
          return Promise.resolve([{ request_count: nextCount }]) as any;
        }) as any);
      vi.spyOn(getPrismaClient(), '$executeRaw').mockResolvedValue(0 as any);

      vi.spyOn(prisma.profile, 'findUnique').mockResolvedValue({
        userId: 'test-learner-uuid',
        preferredLanguage: 'en',
        targetRole: { title: 'Full-Stack Developer', skillsRequired: [] }
      } as any);
      vi.spyOn(prisma.role, 'findFirst').mockResolvedValue({
        id: 'role-1',
        title: 'Full-Stack Developer',
        skillsRequired: []
      } as any);
      vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'create').mockResolvedValue({
        id: 'msg-pg-1',
        createdAt: new Date()
      } as any);

      const res = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'Explain Postgres indexing cleanly' });

      expect(res.status).toBe(200);
      expect(queryRawSpy).toHaveBeenCalledTimes(2); // mentor 1-min + mentor daily
      expect(res.headers['x-ratelimit-limit']).toBe('10');
      expect(res.headers['x-ratelimit-remaining']).toBe('9');
      expect(res.headers['x-dailylimit-limit']).toBe('40');
      expect(res.headers['x-dailylimit-remaining']).toBe('39');
    });

    it('blocks over-limit requests when Postgres returns count above threshold', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';

      // 1. Mentor minute over-limit (11 > 10)
      vi.spyOn(getPrismaClient(), '$queryRaw').mockResolvedValueOnce([{ request_count: 11 }] as any);
      const mentorMinRes = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'Over mentor minute limit' });
      expect(mentorMinRes.status).toBe(429);
      expect(mentorMinRes.body.error).toBe('TooManyRequests');
      expect(mentorMinRes.headers['x-ratelimit-remaining']).toBe('0');

      // 2. Mentor daily over-limit (10 <= 10 minute, then 41 > 40 day)
      vi.spyOn(getPrismaClient(), '$queryRaw')
        .mockResolvedValueOnce([{ request_count: 1 }] as any)
        .mockResolvedValueOnce([{ request_count: 41 }] as any);
      const mentorDayRes = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'Over mentor daily limit' });
      expect(mentorDayRes.status).toBe(429);
      expect(mentorDayRes.body.error).toBe('DailyLimitExceeded');
      expect(mentorDayRes.headers['x-dailylimit-remaining']).toBe('0');

      // 3. Quiz minute over-limit (6 > 5)
      vi.spyOn(getPrismaClient(), '$queryRaw').mockResolvedValueOnce([{ request_count: 6 }] as any);
      const quizMinRes = await request(app)
        .post('/api/v1/quizzes/generate')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ title: 'Over Quiz Minute' });
      expect(quizMinRes.status).toBe(429);
      expect(quizMinRes.body.error).toBe('TooManyRequests');

      // 4. Quiz daily over-limit (1 <= 5 minute, then 16 > 15 day)
      vi.spyOn(getPrismaClient(), '$queryRaw')
        .mockResolvedValueOnce([{ request_count: 1 }] as any)
        .mockResolvedValueOnce([{ request_count: 16 }] as any);
      const quizDayRes = await request(app)
        .post('/api/v1/quizzes/generate')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ title: 'Over Quiz Daily' });
      expect(quizDayRes.status).toBe(429);
      expect(quizDayRes.body.error).toBe('DailyLimitExceeded');
    });

    it('fails open without 500 when rate_limit_counters is missing or DB errors', async () => {
      process.env.ENFORCE_RATE_LIMIT_IN_TESTS = 'true';
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(getPrismaClient(), '$queryRaw').mockRejectedValue(
        new Error('ERROR: relation "rate_limit_counters" does not exist')
      );
      vi.spyOn(prisma.chatMessage, 'count').mockRejectedValue(new Error('DB temporarily unreachable'));
      vi.spyOn(prisma.profile, 'findUnique').mockResolvedValue({
        userId: 'test-learner-uuid',
        preferredLanguage: 'en',
        targetRole: { title: 'Full-Stack Developer', skillsRequired: [] }
      } as any);
      vi.spyOn(prisma.role, 'findFirst').mockResolvedValue({
        id: 'role-1',
        title: 'Full-Stack Developer',
        skillsRequired: []
      } as any);
      vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'findMany').mockResolvedValue([]);
      vi.spyOn(prisma.chatMessage, 'create').mockResolvedValue({
        id: 'msg-fallback-1',
        createdAt: new Date()
      } as any);

      const res = await request(app)
        .post('/api/v1/assistant/chat')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ message: 'Should fail open gracefully' });

      expect(res.status).toBe(200);
      expect(warnSpy).toHaveBeenCalled();
    });

    it('runs expired-row cleanup opportunistically (~1%) and never throws if cleanup fails', async () => {
      const execSpy = vi.spyOn(getPrismaClient(), '$executeRaw').mockResolvedValue(3 as any);

      expect(await cleanupExpiredRateLimitRows(0.5)).toBe(false);
      expect(execSpy).not.toHaveBeenCalled();

      expect(await cleanupExpiredRateLimitRows(0.005)).toBe(true);
      expect(execSpy).toHaveBeenCalledTimes(1);

      vi.spyOn(console, 'warn').mockImplementation(() => {});
      execSpy.mockRejectedValueOnce(new Error('cleanup error'));
      expect(await cleanupExpiredRateLimitRows(0.001)).toBe(false);
    });
  });

  describe('Real Document Extraction & Upload Validation (.pdf, .docx, .pptx)', () => {
    it('extracts text cleanly from real PDF, DOCX, and PPTX buffers and via /api/v1/quizzes/upload', async () => {
      const pdfBuf = createRealPdfBuffer('PostgreSQL indexing and query planning notes.');
      const docxBuf = createRealDocxBuffer('TypeScript generics and discriminated unions guide.');
      const pptxBuf = createRealPptxBuffer('Microservices resilience and circuit breaker slides.');

      const pdfText = await extractTextFromBuffer(pdfBuf, 'lecture.pdf', 'application/pdf');
      const docxText = await extractTextFromBuffer(
        docxBuf,
        'notes.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      const pptxText = await extractTextFromBuffer(
        pptxBuf,
        'slides.pptx',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );

      expect(pdfText).toContain('PostgreSQL indexing');
      expect(docxText).toContain('TypeScript generics');
      expect(pptxText).toContain('Microservices resilience');

      vi.spyOn(prisma.upload, 'create').mockResolvedValue({ id: 'up-1' } as any);

      const uploadPdf = await request(app)
        .post('/api/v1/quizzes/upload')
        .set('Authorization', 'Bearer test-learner-token')
        .attach('file', pdfBuf, { filename: 'lecture.pdf', contentType: 'application/pdf' });
      expect(uploadPdf.status).toBe(200);
      expect(uploadPdf.body.extractedText).toContain('PostgreSQL indexing');

      const uploadDocx = await request(app)
        .post('/api/v1/quizzes/upload')
        .set('Authorization', 'Bearer test-learner-token')
        .attach('file', docxBuf, {
          filename: 'notes.docx',
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        });
      expect(uploadDocx.status).toBe(200);
      expect(uploadDocx.body.extractedText).toContain('TypeScript generics');

      const uploadPptx = await request(app)
        .post('/api/v1/quizzes/upload')
        .set('Authorization', 'Bearer test-learner-token')
        .attach('file', pptxBuf, {
          filename: 'slides.pptx',
          contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        });
      expect(uploadPptx.status).toBe(200);
      expect(uploadPptx.body.extractedText).toContain('Microservices resilience');
    });

    it('rejects empty, oversized, legacy .ppt, spoofed MIME, and corrupt files with clear errors', async () => {
      expect(() => validateFileMetadata('empty.pdf', 'application/pdf', 0)).toThrow(/empty/i);
      expect(() =>
        validateFileMetadata('huge.pdf', 'application/pdf', 5 * 1024 * 1024)
      ).toThrow(/4 MB/i);
      expect(() =>
        validateFileMetadata('legacy.ppt', 'application/vnd.ms-powerpoint', 2048)
      ).toThrow(/Legacy binary \.ppt/i);
      expect(() =>
        validateFileMetadata('malware.exe', 'application/x-msdownload', 1024)
      ).toThrow(/Unsupported file extension/i);
      expect(() => validateFileMetadata('fake.pdf', 'image/png', 1024)).toThrow(
        /Unsupported file MIME type/i
      );

      // Server Multer middleware rejects >4 MB multipart uploads with a clear 413 message
      const oversizedRes = await request(app)
        .post('/api/v1/quizzes/upload')
        .set('Authorization', 'Bearer test-learner-token')
        .attach('file', Buffer.alloc(4 * 1024 * 1024 + 1024, 'a'), {
          filename: 'oversized.txt',
          contentType: 'text/plain'
        });
      expect(oversizedRes.status).toBe(413);
      expect(oversizedRes.body.error).toBe('UploadError');
      expect(oversizedRes.body.message).toContain('4 MB');

      await expect(
        extractTextFromBuffer(Buffer.from('not-a-valid-zip'), 'corrupt.pptx')
      ).rejects.toThrow(/Failed to read PPTX/i);
      await expect(
        extractTextFromBuffer(Buffer.from('not-a-real-pdf'), 'corrupt.pdf')
      ).rejects.toThrow(/Failed to read PDF/i);
    });
  });

  describe('Production CORS & Frontend Secret Safety', () => {
    it('keeps production CORS strict while allowing project-scoped *.vercel.app previews in preview deployments', () => {
      // Production (VERCEL_ENV='production' or undefined): strictly configured + live prod domain only
      expect(
        isOriginAllowed(
          'https://turbo-amber-ue8igyf.vercel.app',
          'production',
          'https://custom.skillsetu.app',
          'production'
        )
      ).toBe(true);
      expect(
        isOriginAllowed(
          'https://custom.skillsetu.app',
          'production',
          'https://custom.skillsetu.app',
          'production'
        )
      ).toBe(true);

      // Must block preview URLs, arbitrary vercel apps, third-party domains, and localhost in production
      expect(
        isOriginAllowed(
          'https://skill-setu-git-fix-make-it-work-anmol200569s-projects.vercel.app',
          'production',
          'https://turbo-amber-ue8igyf.vercel.app',
          'production'
        )
      ).toBe(false);
      expect(
        isOriginAllowed(
          'https://evil-attacker.com',
          'production',
          'https://turbo-amber-ue8igyf.vercel.app',
          'production'
        )
      ).toBe(false);
      expect(
        isOriginAllowed(
          'https://random-app.vercel.app',
          'production',
          'https://turbo-amber-ue8igyf.vercel.app',
          'production'
        )
      ).toBe(false);
      expect(
        isOriginAllowed(
          'http://localhost:5173',
          'production',
          'https://turbo-amber-ue8igyf.vercel.app',
          'production'
        )
      ).toBe(false);

      // Vercel Preview (VERCEL_ENV='preview'): allows this project's *.vercel.app previews (and VERCEL_URL/BRANCH_URL)
      expect(
        isOriginAllowed(
          'https://skill-setu-git-fix-make-it-work-anmol200569s-projects.vercel.app',
          'production',
          '',
          'preview'
        )
      ).toBe(true);
      expect(
        isOriginAllowed(
          'https://turbo-amber-ue8igyf-abc123def.vercel.app',
          'production',
          '',
          'preview'
        )
      ).toBe(true);
      expect(
        isOriginAllowed(
          'https://skill-setu-abc123-team.vercel.app',
          'production',
          '',
          'preview',
          { vercelUrl: 'skill-setu-abc123-team.vercel.app' }
        )
      ).toBe(true);

      // Even in preview, blocks unrelated *.vercel.app apps, spoofed subdomains, and third-party sites
      expect(isOriginAllowed('https://random-app.vercel.app', 'production', '', 'preview')).toBe(
        false
      );
      expect(
        isOriginAllowed('https://my-skill-setu.vercel.app', 'production', '', 'preview')
      ).toBe(false);
      expect(
        isOriginAllowed('https://skill-setu.evil.vercel.app', 'production', '', 'preview')
      ).toBe(false);
      expect(isOriginAllowed('https://evil-attacker.com', 'production', '', 'preview')).toBe(false);

      // Localhost allowed in dev
      expect(isOriginAllowed('http://localhost:5173', 'development', '')).toBe(true);
    });

    it('contains zero server-only secret identifiers inside frontend source code', () => {
      const webSrcDir = path.resolve(__dirname, '../../web/src');
      const secretTokens = [
        'GEMINI_API_KEY',
        'SUPABASE_SERVICE_ROLE_KEY',
        'SUPABASE_JWT_SECRET',
        'DATABASE_URL',
        'DIRECT_URL'
      ];

      function collectFiles(dir: string): string[] {
        const out: string[] = [];
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) out.push(...collectFiles(full));
          else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
        }
        return out;
      }

      const files = collectFiles(webSrcDir);
      expect(files.length).toBeGreaterThan(20);
      for (const file of files) {
        const content = fs.readFileSync(file, 'utf8');
        for (const token of secretTokens) {
          expect(content, `Secret token ${token} found in frontend file ${file}`).not.toContain(
            token
          );
        }
      }
    });
  });
});
