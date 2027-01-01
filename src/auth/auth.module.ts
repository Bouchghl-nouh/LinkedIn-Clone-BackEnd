import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthService } from "./auth.service.js";
import { AuthController } from "./auth.controller.js";
import { UsersModule } from "../users/users.module.js";
import { JwtModule } from "@nestjs/jwt";
import { StringValue } from "ms";
import { EmailService } from "./email/email.service.js";
import { RefreshTokensService } from "./refresh-tokens/refresh-tokens.service.js";
import { PasswordTokensService } from "./password-tokens/password-tokens.service.js";
import { RefreshToken } from "./refresh-tokens/entities/refresh-token.entity.js";
import { PasswordToken } from "./password-tokens/entities/password-token.entity.js";
import { TokenModule } from "../common/token/token.module.js";
import { LocalStrategy } from "./strategies/local.strategy.js";
import { JwtStrategy } from "./strategies/jwt.strategy.js";
import { GoogleStrategy } from "./strategies/google.strategy.js";
import { BullModule } from "@nestjs/bullmq";
import { PASSWORD_RESET_QUEUE, PasswordResetQueue } from "./queues/password-reset.queue.js";
import { PasswordResetProcessor } from "./queues/password-reset.processor.js";
@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>("JWT_SECRET"),
        signOptions: {
          expiresIn: configService.getOrThrow<StringValue>("JWT_EXPIRES_IN"),
        },
      }),
    }),
    TypeOrmModule.forFeature([RefreshToken, PasswordToken]),
    TokenModule,
    BullModule.registerQueue({
      name: PASSWORD_RESET_QUEUE,
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    EmailService,
    RefreshTokensService,
    PasswordTokensService,
    LocalStrategy,
    JwtStrategy,
    GoogleStrategy,
    PasswordResetProcessor,
    PasswordResetQueue,
  ],
})
export class AuthModule {}
