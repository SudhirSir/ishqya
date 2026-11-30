import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

@Catch(
  Prisma.PrismaClientInitializationError,
  Prisma.PrismaClientKnownRequestError,
  Prisma.PrismaClientUnknownRequestError
)
export class DatabaseExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DatabaseExceptionFilter.name);

  catch(exception: Error, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    const isInitOrConnError =
      exception instanceof Prisma.PrismaClientInitializationError ||
      exception.message.includes("Can't reach database server") ||
      exception.message.includes('Environment variable not found: DATABASE_URL');

    if (isInitOrConnError) {
      this.logger.error(`Database connection error: ${exception.message}`);
      res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        message:
          'Database is not connected yet. Configure DATABASE_URL in .env and run Prisma migrations.',
      });
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      this.logger.error(
        `Prisma error ${exception.code}: ${exception.message.split('\n').slice(-1)[0]}`
      );
      if (exception.code === 'P2002') {
        res.status(HttpStatus.CONFLICT).json({
          statusCode: HttpStatus.CONFLICT,
          message: 'That value is already in use.',
        });
        return;
      }
      if (exception.code === 'P2003') {
        res.status(HttpStatus.BAD_REQUEST).json({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Referenced account not found. Please sign in again.',
        });
        return;
      }
      if (exception.code === 'P2025') {
        res.status(HttpStatus.NOT_FOUND).json({
          statusCode: HttpStatus.NOT_FOUND,
          message: 'Requested record was not found.',
        });
        return;
      }
    } else {
      this.logger.error(`Database error: ${exception.message}`);
    }

    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'A database error occurred. Ensure Prisma migrations are applied.',
    });
  }
}
