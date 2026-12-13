import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

/** Turns a unique-index violation (including one lost to a race) into a 409. */
export async function onDuplicate<T>(work: Promise<T>, message: string): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
      throw new ConflictException(message);
    }
    throw error;
  }
}
