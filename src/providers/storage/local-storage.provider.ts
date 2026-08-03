import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigurationService } from '../../config/configuration.service';
import { StorageProvider } from '../interfaces';

@Injectable()
export class LocalStorageProvider implements StorageProvider, OnModuleInit {
  readonly name = 'local';
  private readonly logger = new Logger(LocalStorageProvider.name);
  private basePath: string;

  constructor(private readonly config: ConfigurationService) {
    this.basePath = path.resolve(this.config.storageLocalPath);
  }

  onModuleInit(): void {
    if (!fs.existsSync(this.basePath)) {
      fs.mkdirSync(this.basePath, { recursive: true });
      this.logger.log(`Created storage directory: ${this.basePath}`);
    }
  }

  private resolveKey(key: string): string {
    const resolved = path.resolve(this.basePath, key);
    if (!resolved.startsWith(this.basePath)) {
      throw new Error('Invalid storage key: path traversal detected');
    }
    return resolved;
  }

  async upload(key: string, localPath: string): Promise<string> {
    const dest = this.resolveKey(key);
    const dir = path.dirname(dest);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.copyFileSync(localPath, dest);
    return key;
  }

  async download(key: string, localPath: string): Promise<void> {
    const src = this.resolveKey(key);
    if (!fs.existsSync(src)) {
      throw new Error(`File not found: ${key}`);
    }
    const dir = path.dirname(localPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.copyFileSync(src, localPath);
  }

  async delete(key: string): Promise<void> {
    const filePath = this.resolveKey(key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  async getUrl(key: string): Promise<string> {
    return `/storage/${key}`;
  }

  async exists(key: string): Promise<boolean> {
    return fs.existsSync(this.resolveKey(key));
  }

  async healthCheck(): Promise<boolean> {
    return fs.existsSync(this.basePath);
  }
}
