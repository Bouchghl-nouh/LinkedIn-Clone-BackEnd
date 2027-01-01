import { ConflictException, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, Repository } from "typeorm";
import { RegisterUserDto, UpdateUserDto } from "./dto/user.dto.js";
import { User } from "./entities/user.entity.js";
import { GoogleUserPayload } from "../auth/strategies/google.strategy.js";
@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  constructor(@InjectRepository(User) private readonly userRepository: Repository<User>) {}

  async create(registerUserDto: RegisterUserDto): Promise<User> {
    const { email } = registerUserDto;
    const existingUser = await this.userRepository.findOneBy({ email });
    if (existingUser) {
      throw new ConflictException("Email already exists");
    }
    const user = this.userRepository.create(registerUserDto);
    return await this.userRepository.save(user);
  }
  async validateOrCreateGoogleUser(googleUser: GoogleUserPayload): Promise<User> {
    const user = await this.userRepository.findOneBy({ email: googleUser.email });
    if (user?.isVerified) {
      return user;
    }
    if (user?.id && !user.isVerified) {
      throw new ConflictException(
        "Email not verified. Please verify your email before logging in with Google.",
      );
    }
    const newUser = this.userRepository.create({
      ...googleUser,
      isVerified: true,
    });
    return await this.userRepository.save(newUser);
  }
  async update(id: number, updateUserDto: UpdateUserDto, manager?: EntityManager): Promise<User> {
    const repository = manager ? manager.getRepository(User) : this.userRepository;
    await repository.update(id, updateUserDto);
    return repository.findOneByOrFail({ id });
  }
  findOne(params: { id?: number; email?: string }): Promise<User | null> {
    return this.userRepository.findOneBy(params);
  }
  findAll() {
    this.logger.log(`Fetching all users`);
    return `This action returns all users with token`;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
