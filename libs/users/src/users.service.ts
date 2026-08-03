import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RoleName } from '@app/common';
import { User } from './entities/user.entity';
import { Role } from './entities/role.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const defaultRole = await this.roleRepo.findOne({
      where: { name: RoleName.USER },
    });

    const user = this.userRepo.create({
      ...dto,
      roles: defaultRole ? [defaultRole] : [],
    });
    return this.userRepo.save(user);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findAll(): Promise<User[]> {
    return this.userRepo.find();
  }

  async setCurrentRefreshTokenHash(userId: string, hash: string | null): Promise<void> {
    await this.userRepo.update({ id: userId }, { currentHashedRefreshToken: hash });
  }

  async assignRole(userId: string, roleName: RoleName): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const role = await this.roleRepo.findOne({ where: { name: roleName } });
    if (!role) throw new NotFoundException('Role not found');

    const already = user.roles.some((r) => r.id === role.id);
    if (!already) {
      user.roles.push(role);
      await this.userRepo.save(user);
    }
    return user;
  }
}
