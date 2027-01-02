import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environment/environment';

@Injectable({ providedIn: 'root' })
export class RichEditorUploadService {
  private readonly http = inject(HttpClient);

  async upload(file: File): Promise<string> {
    const data = new FormData();
    data.append('image', file);
    const response = await firstValueFrom(this.http.post<{ url: string }>(
      `${environment.apiUrl}/editor/images`,
      data,
      { withCredentials: true }
    ));
    return response.url;
  }
}
