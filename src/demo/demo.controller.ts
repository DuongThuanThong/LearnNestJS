import { Controller, Get, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { Response } from 'express';
import { join } from 'node:path';

@Controller('demo')
export class DemoController {
  @Public()
  @Get()
  page(@Res() res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(join(process.cwd(), 'demo-xss', 'index.html'));
  }
}
