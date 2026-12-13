import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { del, issueSignedToken, parseStoreIdFromDelegationToken, presignUrl } from '@vercel/blob';

export const FILE_KINDS = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], maxBytes: 10 * 1024 * 1024 },
  document: {
    types: [
      'application/pdf',
      'application/epub+zip',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
    ],
    maxBytes: 100 * 1024 * 1024,
  },
} as const;
export type FileKind = keyof typeof FILE_KINDS;

const HOUR = 60 * 60 * 1000;

/**
 * Files live in a PRIVATE Vercel Blob store: nobody can open them without a
 * signed link. The browser uploads straight to Blob with a one-time signed
 * upload link (so big PDFs never pass through the API), and every file the API
 * returns comes with a read link that expires within the hour.
 */
@Injectable()
export class FilesService {
  private readonly log = new Logger('Files');
  private readToken?: { delegationToken: string; clientSigningToken: string; validUntil: number };

  private get token() {
    return process.env.BLOB_READ_WRITE_TOKEN;
  }

  get enabled() {
    return !!this.token;
  }

  async uploadUrl(kind: FileKind, name: string, type: string, size: number) {
    if (!this.token) throw new ServiceUnavailableException('File uploads are not set up yet.');
    const rule = FILE_KINDS[kind];
    if (!(rule.types as readonly string[]).includes(type)) throw new BadRequestException('That file type is not supported.');
    if (size > rule.maxBytes) throw new BadRequestException(`That file is too big (max ${rule.maxBytes / 1024 / 1024} MB).`);

    const safe = name.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'file';
    const path = `${kind}s/${randomUUID()}-${safe}`;
    const validUntil = Date.now() + 15 * 60 * 1000;
    const signed = await issueSignedToken({
      token: this.token,
      pathname: path,
      operations: ['put'],
      validUntil,
      allowedContentTypes: [type],
      maximumSizeInBytes: rule.maxBytes,
    });
    const { presignedUrl } = await presignUrl(signed, {
      operation: 'put',
      pathname: path,
      access: 'private',
      validUntil,
      allowedContentTypes: [type],
      maximumSizeInBytes: rule.maxBytes,
    });
    // The browser sends these with its PUT (the same ones the Blob SDK sends).
    const headers = {
      'x-api-version': '13',
      'x-vercel-blob-access': 'private',
      'x-content-type': type,
      'x-vercel-blob-store-id': parseStoreIdFromDelegationToken(signed.delegationToken),
    };
    return { uploadUrl: presignedUrl, path, headers };
  }

  /** A read link for a stored file, valid for up to an hour. */
  async readUrl(path: string | null | undefined) {
    if (!path || !this.token) return null;
    // One store-wide read token is reused (signing each link is local and instant).
    if (!this.readToken || this.readToken.validUntil - Date.now() < 10 * 60 * 1000) {
      this.readToken = await issueSignedToken({ token: this.token, pathname: '*', operations: ['get'], validUntil: Date.now() + HOUR });
    }
    const { presignedUrl } = await presignUrl(this.readToken, { operation: 'get', pathname: path, access: 'private' });
    return presignedUrl;
  }

  /** Best effort: a failed delete only leaves an orphan file behind. */
  async remove(path: string | null | undefined) {
    if (!path || !this.token) return;
    try {
      await del(path, { token: this.token });
    } catch (e) {
      this.log.warn(`Could not delete ${path}: ${(e as Error).message}`);
    }
  }
}
