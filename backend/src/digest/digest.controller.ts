import { Controller, Get, Header, Post, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/session.guard.js';
import { MailService } from '../mail/mail.service.js';
import { CronGuard } from './cron.guard.js';
import { DigestService } from './digest.service.js';

/** Scheduled jobs, run by the GitHub Actions workflow in .github/workflows/office-cron.yml. */
@Controller('cron')
@UseGuards(CronGuard)
export class CronController {
  constructor(private readonly digest: DigestService) {}

  @Post('digest')
  sendDigest() {
    return this.digest.sendDigest();
  }

  @Post('reminders')
  sendReminders() {
    return this.digest.sendReminders();
  }
}

/** Email settings for the owner: what's set up, a preview, and a test send. */
@Controller('email')
@UseGuards(SessionGuard)
export class EmailController {
  constructor(
    private readonly digest: DigestService,
    private readonly mail: MailService,
  ) {}

  @Get('status')
  async status() {
    return {
      configured: this.mail.configured,
      scheduler: !!process.env.CRON_SECRET,
      to: await this.mail.recipient(),
      from: this.mail.from,
    };
  }

  @Get('preview')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async preview() {
    return (await this.digest.build()).html;
  }

  @Post('test')
  async test() {
    if (!this.mail.configured) throw new ServiceUnavailableException('Email is not set up yet: RESEND_API_KEY is missing.');
    const digest = await this.digest.build();
    const sent = await this.mail.send({ ...digest, subject: `[Test] ${digest.subject}` });
    if (!sent) throw new ServiceUnavailableException('Resend did not accept the email. Check the API key and sender address.');
    return { sent };
  }
}
