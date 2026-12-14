import { Test } from '@nestjs/testing';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { MapsModule } from './maps.module';

it('generates OpenAPI schemas for JavaScript DTOs without preventing backend startup', async () => {
  const module = await Test.createTestingModule({ imports: [MapsModule] }).compile();
  const app = module.createNestApplication();
  try {
    const document = SwaggerModule.createDocument(app, new DocumentBuilder().build());
    expect(document.components.schemas.AddressSearchDto.properties.text.type).toBe('string');
    expect(document.components.schemas.AddressReverseDto.properties.lat.type).toBe('number');
    expect(document.paths['/maps/search'].post).toBeDefined();
  } finally {
    await app.close();
  }
});
