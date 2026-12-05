import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import ms, { StringValue } from "ms";
import { TokenService } from "../../common/token/token.service.js";
import { DataSource, Repository, EntityManager } from "typeorm";
import { RefreshToken } from "./entities/refresh-token.entity.js";
import { User } from "../../users/entities/user.entity.js";

@Injectable()
export class RefreshTokensService {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly tokenService: TokenService,
  ) {}

  generateRefreshToken(): {
    rawToken: string;
    tokenHash: string;
    expiresAt: Date;
  } {
    const expiresIn = this.configService.getOrThrow<StringValue>("REFRESH_TOKEN_EXPIRES_IN");
    return this.tokenService.generateWithExpiration(ms(expiresIn));
  }

  async create(userId: number, manager?: EntityManager): Promise<string> {
    const repository = manager ? manager.getRepository(RefreshToken) : this.refreshTokenRepository;
    const { rawToken, tokenHash, expiresAt } = this.generateRefreshToken();
    const refreshToken = repository.create({
      tokenHash,
      userId,
      expiresAt,
    });
    await repository.save(refreshToken);
    return rawToken;
  }

  async refresh(refreshToken: string): Promise<{ refreshToken: string; userId: number }> {
    const hashedRefreshToken = this.tokenService.hash(refreshToken);
    const tokenCandidate = await this.refreshTokenRepository.findOne({
      where: { tokenHash: hashedRefreshToken },
    });
    if (!tokenCandidate) {
      throw new UnauthorizedException("Invalid refresh token");
    }
    return this.dataSource.transaction(async (manager) => {
      await manager.findOneOrFail(User, {
        where: { id: tokenCandidate.userId },
        lock: { mode: "pessimistic_write" },
      });
      const existingToken = await manager.findOne(RefreshToken, {
        where: { tokenHash: hashedRefreshToken },
        lock: { mode: "pessimistic_write" },
      });
      if (!existingToken || existingToken.expiresAt < new Date()) {
        throw new UnauthorizedException("Invalid refresh token");
      }
      await manager.delete(RefreshToken, { id: existingToken.id });
      const rawToken = await this.create(existingToken.userId, manager);
      return { refreshToken: rawToken, userId: existingToken.userId };
    });
  }

  delete(refreshToken: string) {
    const tokenHash = this.tokenService.hash(refreshToken);
    return this.refreshTokenRepository.delete({ tokenHash });
  }

  deleteAllForUser(userId: number, manager?: EntityManager) {
    const repository = manager ? manager.getRepository(RefreshToken) : this.refreshTokenRepository;
    return repository.delete({ userId });
  }
}
