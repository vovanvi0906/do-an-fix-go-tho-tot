// FixGo Backend Service
import 'dotenv/config';
import { requestLogging } from './common/middleware/request-logging';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(requestLogging);

  // 1. Cấu hình Global Prefix
  app.setGlobalPrefix('api');

  // 2. Kích hoạt CORS hỗ trợ mọi kết nối từ Mobile LAN, Web, Emulator
  app.enableCors({
    origin: true,
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,X-Requested-With,X-Request-ID,ngrok-skip-browser-warning',
    exposedHeaders: ['X-Request-ID'],
  });

  // 3. Kích hoạt Global ValidationPipe với whitelist & transformation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 4. Cấu hình OpenAPI / Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('On-Demand Services API (ProjectConnect / FixGo)')
    .setDescription(
      'Hệ thống API kết nối dịch vụ sửa chữa gia đình theo thời gian thực (On-Demand)',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  const httpServer = await app.listen(port, '0.0.0.0');
  // Keep sockets open longer than 5s so mobile photo/camera uploads over USB do not hit dead pooled sockets.
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
  console.log(
    `🚀 Backend Server running on: http://localhost:${port}/api and http://0.0.0.0:${port}/api`,
  );
  console.log(
    `📚 Swagger API Docs available at: http://localhost:${port}/api/docs`,
  );
}

bootstrap();
