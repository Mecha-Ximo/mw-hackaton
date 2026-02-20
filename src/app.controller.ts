import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  getHealth(): object {
    return {
      status: 'ok',
      uptime: process.uptime(),
    };
  }
}
