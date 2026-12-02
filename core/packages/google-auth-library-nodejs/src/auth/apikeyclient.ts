// Copyright 2026 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {Gaxios, GaxiosOptions} from 'gaxios';
import {
  AuthClient,
  AuthClientOptions,
  GetAccessTokenResponse,
} from './authclient';

export interface ApiKeyClientOptions extends AuthClientOptions {
  /**
   * The API key string sent in the `X-Goog-Api-Key` header.
   */
  apiKey: string;
}

/**
 * An {@link AuthClient} that authenticates requests with an API key via the
 * `X-Goog-Api-Key` header.
 */
export class ApiKeyClient extends AuthClient {
  apiKey: string;

  constructor(options: ApiKeyClientOptions) {
    super(options);

    if (typeof options?.apiKey !== 'string' || !options.apiKey) {
      throw new Error('Must provide a non-empty API key string.');
    }

    this.apiKey = options.apiKey;
  }

  /**
   * Sends a request with the `X-Goog-Api-Key` header attached.
   *
   * @param opts Request options passed to `Gaxios`.
   * @returns The response of the request.
   */
  async request<T>(opts: GaxiosOptions) {
    const authHeaders = await this.getRequestHeaders();
    const headers = Gaxios.mergeHeaders(authHeaders, opts.headers);
    headers.set('X-Goog-Api-Key', this.apiKey);

    return this.transporter.request<T>({...opts, headers});
  }

  /**
   * A required method of the base class. API keys do not mint access tokens,
   * so this always returns an empty object.
   *
   * @returns {}
   */
  async getAccessToken(): Promise<GetAccessTokenResponse> {
    return {};
  }

  /**
   * Returns headers containing `X-Goog-Api-Key` (and shared metadata headers
   * such as `x-goog-user-project` when configured).
   *
   * @returns Request headers for the API key.
   */
  async getRequestHeaders(): Promise<Headers> {
    const headers = new Headers({'X-Goog-Api-Key': this.apiKey});
    return this.addSharedMetadataHeaders(headers);
  }
}
