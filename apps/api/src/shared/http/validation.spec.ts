import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsNotEmpty, IsString } from 'class-validator';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { loadEnv } from '../config/env';
import { configureApp } from './configure-app';

class SampleValidationDto {
  @IsString()
  @IsNotEmpty()
  title!: string;
}

@Controller('test-validation')
class SampleValidationController {
  @Post()
  create(@Body() dto: SampleValidationDto) {
    return dto;
  }
}

describe('Global ValidationPipe', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SampleValidationController],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, loadEnv({ NODE_ENV: 'test' }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts valid whitelisted DTO fields', async () => {
    await request(app.getHttpServer())
      .post('/test-validation')
      .send({ title: 'Calculus 101' })
      .expect(201)
      .expect({ title: 'Calculus 101' });
  });

  it('rejects unknown request body fields with 400 Bad Request', async () => {
    const response = await request(app.getHttpServer())
      .post('/test-validation')
      .send({ title: 'Calculus 101', unknownField: 'evil' })
      .expect(400);

    expect(response.body.statusCode).toBe(400);
    expect(response.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('property unknownField should not exist'),
      ]),
    );
  });
});
