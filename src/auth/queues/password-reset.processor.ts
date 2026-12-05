import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Job } from "bullmq";
import { EmailService } from "../email/email.service.js";
import { PasswordTokensService } from "../password-tokens/password-tokens.service.js";
import { UsersService } from "../../users/users.service.js";
import {
  PASSWORD_RESET_JOB,
  PASSWORD_RESET_QUEUE,
  PasswordResetJobData,
} from "./password-reset.queue.js";

@Processor(PASSWORD_RESET_QUEUE)
@Injectable()
export class PasswordResetProcessor extends WorkerHost {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordTokensService: PasswordTokensService,
    private readonly emailService: EmailService,
  ) {
    super();
  }
  async process(job: Job<PasswordResetJobData>): Promise<void> {
    if (job.name !== PASSWORD_RESET_JOB) {
      throw new Error(`Unsupported job: ${job.name}`);
    }
    const user = await this.usersService.findOne({
      email: job.data.email,
    });
    if (!user) {
      return;
    }
    const passwordToken = await this.passwordTokensService.create(user.id);
    await this.emailService.sendPasswordResetEmail(user.email, passwordToken);
  }
}
