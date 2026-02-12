// import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
// import { UsersService } from '../users/users.service';
// import * as bcrypt from 'bcrypt';
// import { JwtService } from '@nestjs/jwt';

// @Injectable()
// export class AuthService {
//   constructor(
//     private usersService: UsersService,
//     private jwtService: JwtService,
//   ) {}

//   async register(email: string, password: string) {
//     const existingUser = await this.usersService.findByEmail(email);
//     if (existingUser) throw new BadRequestException('Email already exists');

//     const hashedPassword = await bcrypt.hash(password, 10);
//     const user = await this.usersService.create(email, hashedPassword);

//     return this.generateToken(user.id, user.email,user.role);
//   }

//   async login(email: string, password: string) {
//     const user = await this.usersService.findByEmail(email);
//     if (!user) throw new UnauthorizedException('Invalid credentials');

//     const match = await bcrypt.compare(password, user.password);
//     if (!match) throw new UnauthorizedException('Invalid credentials');

//     return this.generateToken(user.id, user.email,user.role);
//   }

//     private generateToken(userId: string, email: string, role?: string) {
//     const payload = { sub: userId, email, role };
//     return {
//         access_token: this.jwtService.sign(payload),
//     };
//     }
// }


import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  // ⭐ REGISTER
  async register(name: string, email: string, password: string) {
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) throw new BadRequestException('Email already exists');

    const hashedPassword = await bcrypt.hash(password, 10);

    // ⭐ ADMIN AUTO BOOTSTRAP LOGIC
    // First registered user becomes ADMIN automatically
    const usersCount = await this.usersService.countUsers();
    const role = usersCount === 0 ? UserRole.ADMIN : UserRole.PATIENT;

    const user = await this.usersService.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    return this.buildAuthResponse(user);
  }

  // ⭐ LOGIN
  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    return this.buildAuthResponse(user);
  }

  // ⭐ COMMON RESPONSE BUILDER
  private buildAuthResponse(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}