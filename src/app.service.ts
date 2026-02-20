import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Hello World!';
  }

  getInfo(): object {
    return {
      message: 'Welcome to the NestJS API',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    };
  }
}
