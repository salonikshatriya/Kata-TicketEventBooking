import mongoose from 'mongoose';
import { BadRequestError } from '../errors/AppError.js';

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parsePositiveInteger(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return num;
}

export function parseNonNegativeInteger(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a whole number of 0 or greater`);
  }
  return num;
}

export function parseNonNegativeNumber(value: unknown, fieldName: string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return num;
}

export function parseDate(value: unknown, fieldName: string): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new BadRequestError(`${fieldName} must be a valid date and time`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid date and time`);
  }
  return date;
}

export function validateObjectId(id: string, resourceName = 'resource'): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError(`Invalid ${resourceName} ID format`);
  }
}
