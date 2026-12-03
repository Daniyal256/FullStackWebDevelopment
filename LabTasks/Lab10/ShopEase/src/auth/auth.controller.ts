import { BadRequestException, Body, ConflictException, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { hashPassword, verifyPassword } from './password';
function field(body: any, key: string, trim = true): string {
  const value = body?.[key];
  if (typeof value !== 'string' || !value.trim() || value.length > 256) throw new BadRequestException(`Enter a valid ${key}`);
  return trim ? value.trim() : value;
}
const columns = 'id, name, email, phone';
@Controller('auth')
export class AuthController {
  constructor(private readonly db: DatabaseService) {}
  @Post('signup')
  async signup(@Body() body: unknown) {
    const name = field(body, 'name'), phone = field(body, 'phone');
    const email = field(body, 'email').toLowerCase(), password = field(body, 'password', false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Enter a valid email');
    if (password.length < 8 || password.length > 128) throw new BadRequestException('Use 8 to 128 characters for your password');
    try {
      const result = await this.db.pool.query(`INSERT INTO users(id,name,email,phone,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING ${columns}`, [randomUUID(),name,email,phone,await hashPassword(password)]);
      return { user: result.rows[0] };
    } catch(error) {
      if ((error as {code?:string}).code === '23505') throw new ConflictException('Email or phone already registered');
      throw error;
    }
  }
  @Post('login')
  async login(@Body() body: unknown) {
    const identifier = field(body, 'identifier').toLowerCase(), password = field(body, 'password', false);
    const result = await this.db.pool.query(`SELECT ${columns}, password_hash FROM users WHERE email=$1 OR phone=$1`, [identifier]);
    const account = result.rows[0];
    if (!account || !await verifyPassword(password, account.password_hash)) throw new UnauthorizedException('Invalid email, phone, or password');
    const { password_hash, ...user } = account;
    return { user };
  }
}
