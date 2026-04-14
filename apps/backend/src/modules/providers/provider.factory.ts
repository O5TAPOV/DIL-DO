import { Injectable } from '@nestjs/common';
import { IEducationProvider } from './provider.interface';
import { GoogleClassroomProvider } from './google-classroom.provider';
import { CanvasProvider } from './canvas.provider';

@Injectable()
export class ProviderFactory {
  private providers: Map<string, IEducationProvider> = new Map();

  constructor() {
    this.registerProvider(new GoogleClassroomProvider());
    this.registerProvider(new CanvasProvider());
  }


  registerProvider(provider: IEducationProvider) {
    this.providers.set(provider.id, provider);
  }

  getProvider(id: string): IEducationProvider {
    const provider = this.providers.get(id);
    if (!provider) {
      throw new Error(`Provider ${id} not found`);
    }
    return provider;
  }
}
