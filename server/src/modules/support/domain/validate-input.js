import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

// Babel does not emit DTO metatypes, so DTOs are validated explicitly (project convention).
export function validateInput(Dto, value) {
  const instance = plainToInstance(
    Dto,
    value && typeof value === 'object' ? value : {},
  );
  const errors = validateSync(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length) {
    const messages = errors.flatMap((error) =>
      error.constraints
        ? Object.values(error.constraints)
        : [`Trường ${error.property} không hợp lệ`],
    );
    throw new BadRequestException({
      code: 'SUPPORT_INPUT_INVALID',
      message: messages,
    });
  }
  return instance;
}

export const isUniqueViolation = (error, field) =>
  error?.code === 'P2002' &&
  (!field ||
    [].concat(error.meta?.target || []).some((t) => String(t).includes(field)));
