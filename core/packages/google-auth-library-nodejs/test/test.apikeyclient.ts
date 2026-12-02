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

import {strict as assert} from 'assert';
import {afterEach, before, describe, it} from 'mocha';
import * as nock from 'nock';

import {ApiKeyClient, DEFAULT_UNIVERSE} from '../src';

describe('ApiKeyClient', () => {
  const API_KEY = 'test-api-key';

  before(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
  });

  describe('constructor', () => {
    it('should throw when apiKey is missing or empty', () => {
      assert.throws(
        () => new ApiKeyClient({apiKey: ''}),
        /Must provide a non-empty API key string\./,
      );
      assert.throws(
        () =>
          new ApiKeyClient({
            apiKey: undefined as unknown as string,
          }),
        /Must provide a non-empty API key string\./,
      );
    });

    it('should default universeDomain to DEFAULT_UNIVERSE', () => {
      const client = new ApiKeyClient({apiKey: API_KEY});
      assert.strictEqual(client.apiKey, API_KEY);
      assert.strictEqual(client.universeDomain, DEFAULT_UNIVERSE);
    });

    it('should accept an explicit universeDomain', () => {
      const client = new ApiKeyClient({
        apiKey: API_KEY,
        universeDomain: 'example.com',
      });
      assert.strictEqual(client.universeDomain, 'example.com');
    });
  });

  describe('#getAccessToken', () => {
    it('should return an empty object', async () => {
      const client = new ApiKeyClient({apiKey: API_KEY});
      const token = await client.getAccessToken();

      assert.deepStrictEqual(token, {});
    });
  });

  describe('#getRequestHeaders', () => {
    it('should return the X-Goog-Api-Key header', async () => {
      const client = new ApiKeyClient({apiKey: API_KEY});
      const headers = await client.getRequestHeaders();

      assert.strictEqual(headers.get('X-Goog-Api-Key'), API_KEY);
      assert.strictEqual(headers.get('x-goog-user-project'), null);
    });

    it('should include x-goog-user-project when quotaProjectId is set', async () => {
      const client = new ApiKeyClient({
        apiKey: API_KEY,
        quotaProjectId: 'quota-project',
      });
      const headers = await client.getRequestHeaders();

      assert.strictEqual(headers.get('X-Goog-Api-Key'), API_KEY);
      assert.strictEqual(headers.get('x-goog-user-project'), 'quota-project');
    });
  });

  describe('#request', () => {
    it('should attach X-Goog-Api-Key without mutating caller options', async () => {
      const url = 'https://example.com';
      const payload = {ok: true};
      const scope = nock(url)
        .get('/')
        .matchHeader('x-goog-api-key', API_KEY)
        .matchHeader('x-custom', 'value')
        .matchHeader('x-goog-user-project', 'caller-project')
        .reply(200, payload);

      const client = new ApiKeyClient({
        apiKey: API_KEY,
        quotaProjectId: 'quota-project',
      });
      const opts = {
        url,
        headers: {
          'x-custom': 'value',
          'x-goog-user-project': 'caller-project',
        },
      };
      const response = await client.request(opts);

      assert.deepStrictEqual(response.data, payload);
      assert.deepStrictEqual(opts.headers, {
        'x-custom': 'value',
        'x-goog-user-project': 'caller-project',
      });
      scope.done();
    });
  });
});
