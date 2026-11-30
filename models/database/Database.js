import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Patrón Singleton para PrismaClient
 * Mantiene una única instancia de conexión hacia PostgreSQL en todo el ciclo de vida.
 */
class Database {
  constructor() {
    if (Database.instance) {
      return Database.instance;
    }

    this.prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });

    Database.instance = this;
  }

  static getInstance() {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  get client() {
    return this.prisma;
  }

  async close() {
    await this.prisma.$disconnect();
  }
}

export default Database;
