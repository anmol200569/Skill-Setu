import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import AdmZip from 'adm-zip';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'application/octet-stream'
];

export const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.txt'];

export function validateFileMetadata(filename: string, _mimeType: string, sizeBytes: number): void {
  if (sizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File size ${(sizeBytes / (1024 * 1024)).toFixed(2)} MB exceeds maximum allowed limit of 10 MB.`
    );
  }

  const dotIdx = filename.lastIndexOf('.');
  const ext = dotIdx !== -1 ? filename.substring(dotIdx).toLowerCase() : '';

  if (ext === '.ppt') {
    throw new Error(
      'Legacy binary .ppt files are not supported. Please save or export as .pptx or .pdf and try again.'
    );
  }

  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error(`Unsupported file extension: ${ext || 'none'}. Allowed formats: PDF, DOCX, PPTX, TXT.`);
  }
}

export async function extractTextFromBuffer(
  buffer: Buffer,
  filename: string,
  _mimeType?: string
): Promise<string> {
  const dotIdx = filename.lastIndexOf('.');
  const ext = dotIdx !== -1 ? filename.substring(dotIdx).toLowerCase() : '';

  switch (ext) {
    case '.pdf': {
      const data = await pdfParse(buffer);
      return data.text.trim();
    }

    case '.docx': {
      const result = await mammoth.extractRawText({ buffer });
      return result.value.trim();
    }

    case '.pptx': {
      let slideTexts: string[];
      try {
        const zip = new AdmZip(buffer);
        const zipEntries = zip.getEntries();
        slideTexts = [];

        for (const entry of zipEntries) {
          if (entry.entryName.startsWith('ppt/slides/slide') && entry.entryName.endsWith('.xml')) {
            const xmlContent = entry.getData().toString('utf8');
            const textOnly = xmlContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            if (textOnly) {
              slideTexts.push(textOnly);
            }
          }
        }
      } catch (err: any) {
        throw new Error(`Failed to read PPTX presentation archive: ${err?.message || 'corrupt or encrypted file'}`, {
          cause: err
        });
      }

      if (slideTexts.length === 0) {
        throw new Error(
          'No readable text slides were found in this PPTX file. If slides contain only images, please paste notes or export a searchable PDF.'
        );
      }

      return slideTexts.join('\n\n');
    }

    case '.txt': {
      return buffer.toString('utf8').trim();
    }

    case '.ppt': {
      throw new Error(
        'Legacy binary .ppt files are not supported. Please save or export as .pptx or .pdf and try again.'
      );
    }

    default:
      throw new Error(`Unsupported file type: ${ext || 'unknown'}`);
  }
}

/**
 * Chunks long text for AI context windows
 */
export function chunkText(text: string, maxChunkLength: number = 4000, overlap: number = 200): string[] {
  if (text.length <= maxChunkLength) {
    return [text];
  }

  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < text.length) {
    let endIndex = startIndex + maxChunkLength;

    if (endIndex < text.length) {
      const lastBreak = text.lastIndexOf('\n\n', endIndex);
      if (lastBreak > startIndex + maxChunkLength / 2) {
        endIndex = lastBreak;
      } else {
        const lastPeriod = text.lastIndexOf('. ', endIndex);
        if (lastPeriod > startIndex + maxChunkLength / 2) {
          endIndex = lastPeriod + 1;
        }
      }
    }

    chunks.push(text.substring(startIndex, endIndex).trim());
    startIndex = endIndex - overlap;
  }

  return chunks;
}
