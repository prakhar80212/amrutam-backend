// import { Injectable } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { Repository } from 'typeorm';
// import { User, UserRole } from './user.entity';

// @Injectable()
// export class UsersService {
//   constructor(
//     @InjectRepository(User)
//     private repo: Repository<User>,
//   ) {}

//   async create(email: string, password: string, role: UserRole = UserRole.PATIENT) {
//     const user = this.repo.create({ email, password, role });
//     return this.repo.save(user);
//   }

//   findByEmail(email: string) {
//     return this.repo.findOne({ where: { email } });
//   }

//   findById(id: string) {
//     return this.repo.findOne({ where: { id } });
//   }
// }

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './user.entity';

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private repo: Repository<User>,
  ) {}

  // ⭐ create user
  async create(data: CreateUserInput) {
    const user = this.repo.create(data);
    return this.repo.save(user);
  }

  // ⭐ find by email
  findByEmail(email: string) {
    return this.repo.findOne({ where: { email } });
  }

  // ⭐ find by id (for /me later)
  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }

  // ⭐ count users (for admin bootstrap)
  countUsers() {
    return this.repo.count();
  }

  async save(user: User) {
  return this.repo.save(user);
}
}