// @netlify/blobs 8.2.0 (MIT, https://github.com/netlify/blobs), bundled into one file with esbuild
// so the stats functions can use Netlify Blobs without adding a package.json to the site.
// node_modules/@netlify/blobs/dist/chunk-XR3MUBBK.js
var NF_ERROR = "x-nf-error", NF_REQUEST_ID = "x-nf-request-id", BlobsInternalError = class extends Error {
  constructor(res) {
    let details = res.headers.get(NF_ERROR) || `${res.status} status code`;
    res.headers.has(NF_REQUEST_ID) && (details += `, ID: ${res.headers.get(NF_REQUEST_ID)}`), super(`Netlify Blobs has generated an internal error (${details})`), this.name = "BlobsInternalError";
  }
}, collectIterator = async (iterator) => {
  let result = [];
  for await (let item of iterator)
    result.push(item);
  return result;
};
var base64Decode = (input) => {
  let { Buffer } = globalThis;
  return Buffer ? Buffer.from(input, "base64").toString() : atob(input);
}, base64Encode = (input) => {
  let { Buffer } = globalThis;
  return Buffer ? Buffer.from(input).toString("base64") : btoa(input);
}, getEnvironment = () => {
  let { Deno, Netlify, process } = globalThis;
  return Netlify?.env ?? Deno?.env ?? {
    delete: (key) => delete process?.env[key],
    get: (key) => process?.env[key],
    has: (key) => !!process?.env[key],
    set: (key, value) => {
      process?.env && (process.env[key] = value);
    },
    toObject: () => process?.env ?? {}
  };
}, getEnvironmentContext = () => {
  let context = globalThis.netlifyBlobsContext || getEnvironment().get("NETLIFY_BLOBS_CONTEXT");
  if (typeof context != "string" || !context)
    return {};
  let data = base64Decode(context);
  try {
    return JSON.parse(data);
  } catch {
  }
  return {};
}, setEnvironmentContext = (context) => {
  let encodedContext = base64Encode(JSON.stringify(context));
  getEnvironment().set("NETLIFY_BLOBS_CONTEXT", encodedContext);
}, MissingBlobsEnvironmentError = class extends Error {
  constructor(requiredProperties) {
    super(
      `The environment has not been configured to use Netlify Blobs. To use it manually, supply the following properties when creating a store: ${requiredProperties.join(
        ", "
      )}`
    ), this.name = "MissingBlobsEnvironmentError";
  }
}, BASE64_PREFIX = "b64;", METADATA_HEADER_INTERNAL = "x-amz-meta-user", METADATA_HEADER_EXTERNAL = "netlify-blobs-metadata", METADATA_MAX_SIZE = 2 * 1024, encodeMetadata = (metadata) => {
  if (!metadata)
    return null;
  let payload = `b64;${base64Encode(JSON.stringify(metadata))}`;
  if (METADATA_HEADER_EXTERNAL.length + payload.length > METADATA_MAX_SIZE)
    throw new Error("Metadata object exceeds the maximum size");
  return payload;
}, decodeMetadata = (header) => {
  if (!header || !header.startsWith(BASE64_PREFIX))
    return {};
  let encodedData = header.slice(BASE64_PREFIX.length), decodedData = base64Decode(encodedData);
  return JSON.parse(decodedData);
}, getMetadataFromResponse = (response) => {
  if (!response.headers)
    return {};
  let value = response.headers.get(METADATA_HEADER_EXTERNAL) || response.headers.get(METADATA_HEADER_INTERNAL);
  try {
    return decodeMetadata(value);
  } catch {
    throw new Error(
      "An internal error occurred while trying to retrieve the metadata for an entry. Please try updating to the latest version of the Netlify Blobs client."
    );
  }
}, BlobsConsistencyError = class extends Error {
  constructor() {
    super(
      "Netlify Blobs has failed to perform a read using strong consistency because the environment has not been configured with a 'uncachedEdgeURL' property"
    ), this.name = "BlobsConsistencyError";
  }
}, REGION_AUTO = "auto", regions = {
  "us-east-1": !0,
  "us-east-2": !0,
  "eu-central-1": !0,
  "ap-southeast-1": !0,
  "ap-southeast-2": !0
}, isValidRegion = (input) => Object.keys(regions).includes(input), InvalidBlobsRegionError = class extends Error {
  constructor(region) {
    super(
      `${region} is not a supported Netlify Blobs region. Supported values are: ${Object.keys(regions).join(", ")}.`
    ), this.name = "InvalidBlobsRegionError";
  }
}, DEFAULT_RETRY_DELAY = getEnvironment().get("NODE_ENV") === "test" ? 1 : 5e3, MIN_RETRY_DELAY = 1e3, MAX_RETRY = 5, RATE_LIMIT_HEADER = "X-RateLimit-Reset", fetchAndRetry = async (fetch, url, options, attemptsLeft = MAX_RETRY) => {
  try {
    let res = await fetch(url, options);
    if (attemptsLeft > 0 && (res.status === 429 || res.status >= 500)) {
      let delay = getDelay(res.headers.get(RATE_LIMIT_HEADER));
      return await sleep(delay), fetchAndRetry(fetch, url, options, attemptsLeft - 1);
    }
    return res;
  } catch (error) {
    if (attemptsLeft === 0)
      throw error;
    let delay = getDelay();
    return await sleep(delay), fetchAndRetry(fetch, url, options, attemptsLeft - 1);
  }
}, getDelay = (rateLimitReset) => rateLimitReset ? Math.max(Number(rateLimitReset) * 1e3 - Date.now(), MIN_RETRY_DELAY) : DEFAULT_RETRY_DELAY, sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
}), SIGNED_URL_ACCEPT_HEADER = "application/json;type=signed-url", Client = class {
  constructor({ apiURL, consistency, edgeURL, fetch, region, siteID, token, uncachedEdgeURL }) {
    if (this.apiURL = apiURL, this.consistency = consistency ?? "eventual", this.edgeURL = edgeURL, this.fetch = fetch ?? globalThis.fetch, this.region = region, this.siteID = siteID, this.token = token, this.uncachedEdgeURL = uncachedEdgeURL, !this.fetch)
      throw new Error(
        "Netlify Blobs could not find a `fetch` client in the global scope. You can either update your runtime to a version that includes `fetch` (like Node.js 18.0.0 or above), or you can supply your own implementation using the `fetch` property."
      );
  }
  async getFinalRequest({
    consistency: opConsistency,
    key,
    metadata,
    method,
    parameters = {},
    storeName
  }) {
    let encodedMetadata = encodeMetadata(metadata), consistency = opConsistency ?? this.consistency, urlPath = `/${this.siteID}`;
    if (storeName && (urlPath += `/${storeName}`), key && (urlPath += `/${key}`), this.edgeURL) {
      if (consistency === "strong" && !this.uncachedEdgeURL)
        throw new BlobsConsistencyError();
      let headers = {
        authorization: `Bearer ${this.token}`
      };
      encodedMetadata && (headers[METADATA_HEADER_INTERNAL] = encodedMetadata), this.region && (urlPath = `/region:${this.region}${urlPath}`);
      let url2 = new URL(urlPath, consistency === "strong" ? this.uncachedEdgeURL : this.edgeURL);
      for (let key2 in parameters)
        url2.searchParams.set(key2, parameters[key2]);
      return {
        headers,
        url: url2.toString()
      };
    }
    let apiHeaders = { authorization: `Bearer ${this.token}` }, url = new URL(`/api/v1/blobs${urlPath}`, this.apiURL ?? "https://api.netlify.com");
    for (let key2 in parameters)
      url.searchParams.set(key2, parameters[key2]);
    if (this.region && url.searchParams.set("region", this.region), storeName === void 0 || key === void 0)
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    if (encodedMetadata && (apiHeaders[METADATA_HEADER_EXTERNAL] = encodedMetadata), method === "head" || method === "delete")
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    let res = await this.fetch(url.toString(), {
      headers: { ...apiHeaders, accept: SIGNED_URL_ACCEPT_HEADER },
      method
    });
    if (res.status !== 200)
      throw new BlobsInternalError(res);
    let { url: signedURL } = await res.json();
    return {
      headers: encodedMetadata ? { [METADATA_HEADER_INTERNAL]: encodedMetadata } : void 0,
      url: signedURL
    };
  }
  async makeRequest({
    body,
    consistency,
    headers: extraHeaders,
    key,
    metadata,
    method,
    parameters,
    storeName
  }) {
    let { headers: baseHeaders = {}, url } = await this.getFinalRequest({
      consistency,
      key,
      metadata,
      method,
      parameters,
      storeName
    }), headers = {
      ...baseHeaders,
      ...extraHeaders
    };
    method === "put" && (headers["cache-control"] = "max-age=0, stale-while-revalidate=60");
    let options = {
      body,
      headers,
      method
    };
    return body instanceof ReadableStream && (options.duplex = "half"), fetchAndRetry(this.fetch, url, options);
  }
}, getClientOptions = (options, contextOverride) => {
  let context = contextOverride ?? getEnvironmentContext(), siteID = context.siteID ?? options.siteID, token = context.token ?? options.token;
  if (!siteID || !token)
    throw new MissingBlobsEnvironmentError(["siteID", "token"]);
  if (options.region !== void 0 && !isValidRegion(options.region))
    throw new InvalidBlobsRegionError(options.region);
  return {
    apiURL: context.apiURL ?? options.apiURL,
    consistency: options.consistency,
    edgeURL: context.edgeURL ?? options.edgeURL,
    fetch: options.fetch,
    region: options.region,
    siteID,
    token,
    uncachedEdgeURL: context.uncachedEdgeURL ?? options.uncachedEdgeURL
  };
};

// node_modules/@netlify/blobs/dist/main.js
var connectLambda = (event) => {
  let rawData = base64Decode(event.blobs), data = JSON.parse(rawData), environmentContext = {
    deployID: event.headers["x-nf-deploy-id"],
    edgeURL: data.url,
    siteID: event.headers["x-nf-site-id"],
    token: data.token
  };
  setEnvironmentContext(environmentContext);
}, DEPLOY_STORE_PREFIX = "deploy:", LEGACY_STORE_INTERNAL_PREFIX = "netlify-internal/legacy-namespace/", SITE_STORE_PREFIX = "site:", Store = class _Store {
  constructor(options) {
    if (this.client = options.client, "deployID" in options) {
      _Store.validateDeployID(options.deployID);
      let name = DEPLOY_STORE_PREFIX + options.deployID;
      options.name && (name += `:${options.name}`), this.name = name;
    } else if (options.name.startsWith(LEGACY_STORE_INTERNAL_PREFIX)) {
      let storeName = options.name.slice(LEGACY_STORE_INTERNAL_PREFIX.length);
      _Store.validateStoreName(storeName), this.name = storeName;
    } else
      _Store.validateStoreName(options.name), this.name = SITE_STORE_PREFIX + options.name;
  }
  async delete(key) {
    let res = await this.client.makeRequest({ key, method: "delete", storeName: this.name });
    if (![200, 204, 404].includes(res.status))
      throw new BlobsInternalError(res);
  }
  async get(key, options) {
    let { consistency, type } = options ?? {}, res = await this.client.makeRequest({ consistency, key, method: "get", storeName: this.name });
    if (res.status === 404)
      return null;
    if (res.status !== 200)
      throw new BlobsInternalError(res);
    if (type === void 0 || type === "text")
      return res.text();
    if (type === "arrayBuffer")
      return res.arrayBuffer();
    if (type === "blob")
      return res.blob();
    if (type === "json")
      return res.json();
    if (type === "stream")
      return res.body;
    throw new BlobsInternalError(res);
  }
  async getMetadata(key, { consistency } = {}) {
    let res = await this.client.makeRequest({ consistency, key, method: "head", storeName: this.name });
    if (res.status === 404)
      return null;
    if (res.status !== 200 && res.status !== 304)
      throw new BlobsInternalError(res);
    let etag = res?.headers.get("etag") ?? void 0, metadata = getMetadataFromResponse(res);
    return {
      etag,
      metadata
    };
  }
  async getWithMetadata(key, options) {
    let { consistency, etag: requestETag, type } = options ?? {}, headers = requestETag ? { "if-none-match": requestETag } : void 0, res = await this.client.makeRequest({
      consistency,
      headers,
      key,
      method: "get",
      storeName: this.name
    });
    if (res.status === 404)
      return null;
    if (res.status !== 200 && res.status !== 304)
      throw new BlobsInternalError(res);
    let responseETag = res?.headers.get("etag") ?? void 0, metadata = getMetadataFromResponse(res), result = {
      etag: responseETag,
      metadata
    };
    if (res.status === 304 && requestETag)
      return { data: null, ...result };
    if (type === void 0 || type === "text")
      return { data: await res.text(), ...result };
    if (type === "arrayBuffer")
      return { data: await res.arrayBuffer(), ...result };
    if (type === "blob")
      return { data: await res.blob(), ...result };
    if (type === "json")
      return { data: await res.json(), ...result };
    if (type === "stream")
      return { data: res.body, ...result };
    throw new Error(`Invalid 'type' property: ${type}. Expected: arrayBuffer, blob, json, stream, or text.`);
  }
  list(options = {}) {
    let iterator = this.getListIterator(options);
    return options.paginate ? iterator : collectIterator(iterator).then(
      (items) => items.reduce(
        (acc, item) => ({
          blobs: [...acc.blobs, ...item.blobs],
          directories: [...acc.directories, ...item.directories]
        }),
        { blobs: [], directories: [] }
      )
    );
  }
  async set(key, data, { metadata } = {}) {
    _Store.validateKey(key);
    let res = await this.client.makeRequest({
      body: data,
      key,
      metadata,
      method: "put",
      storeName: this.name
    });
    if (res.status !== 200)
      throw new BlobsInternalError(res);
  }
  async setJSON(key, data, { metadata } = {}) {
    _Store.validateKey(key);
    let payload = JSON.stringify(data), headers = {
      "content-type": "application/json"
    }, res = await this.client.makeRequest({
      body: payload,
      headers,
      key,
      metadata,
      method: "put",
      storeName: this.name
    });
    if (res.status !== 200)
      throw new BlobsInternalError(res);
  }
  static formatListResultBlob(result) {
    return result.key ? {
      etag: result.etag,
      key: result.key
    } : null;
  }
  static validateKey(key) {
    if (key === "")
      throw new Error("Blob key must not be empty.");
    if (key.startsWith("/") || key.startsWith("%2F"))
      throw new Error("Blob key must not start with forward slash (/).");
    if (new TextEncoder().encode(key).length > 600)
      throw new Error(
        "Blob key must be a sequence of Unicode characters whose UTF-8 encoding is at most 600 bytes long."
      );
  }
  static validateDeployID(deployID) {
    if (!/^\w{1,24}$/.test(deployID))
      throw new Error(`'${deployID}' is not a valid Netlify deploy ID.`);
  }
  static validateStoreName(name) {
    if (name.includes("/") || name.includes("%2F"))
      throw new Error("Store name must not contain forward slashes (/).");
    if (new TextEncoder().encode(name).length > 64)
      throw new Error(
        "Store name must be a sequence of Unicode characters whose UTF-8 encoding is at most 64 bytes long."
      );
  }
  getListIterator(options) {
    let { client, name: storeName } = this, parameters = {};
    return options?.prefix && (parameters.prefix = options.prefix), options?.directories && (parameters.directories = "true"), {
      [Symbol.asyncIterator]() {
        let currentCursor = null, done = !1;
        return {
          async next() {
            if (done)
              return { done: !0, value: void 0 };
            let nextParameters = { ...parameters };
            currentCursor !== null && (nextParameters.cursor = currentCursor);
            let res = await client.makeRequest({
              method: "get",
              parameters: nextParameters,
              storeName
            }), blobs = [], directories = [];
            if (![200, 204, 404].includes(res.status))
              throw new BlobsInternalError(res);
            if (res.status === 404)
              done = !0;
            else {
              let page = await res.json();
              page.next_cursor ? currentCursor = page.next_cursor : done = !0, blobs = (page.blobs ?? []).map(_Store.formatListResultBlob).filter(Boolean), directories = page.directories ?? [];
            }
            return {
              done: !1,
              value: {
                blobs,
                directories
              }
            };
          }
        };
      }
    };
  }
}, getDeployStore = (input = {}) => {
  let context = getEnvironmentContext(), options = typeof input == "string" ? { name: input } : input, deployID = options.deployID ?? context.deployID;
  if (!deployID)
    throw new MissingBlobsEnvironmentError(["deployID"]);
  let clientOptions = getClientOptions(options, context);
  if (!clientOptions.region)
    if (clientOptions.edgeURL || clientOptions.uncachedEdgeURL) {
      if (!context.primaryRegion)
        throw new Error(
          "When accessing a deploy store, the Netlify Blobs client needs to be configured with a region, and one was not found in the environment. To manually set the region, set the `region` property in the `getDeployStore` options. If you are using the Netlify CLI, you may have an outdated version; run `npm install -g netlify-cli@latest` to update and try again."
        );
      clientOptions.region = context.primaryRegion;
    } else
      clientOptions.region = REGION_AUTO;
  let client = new Client(clientOptions);
  return new Store({ client, deployID, name: options.name });
}, getStore = (input) => {
  if (typeof input == "string") {
    let clientOptions = getClientOptions({}), client = new Client(clientOptions);
    return new Store({ client, name: input });
  }
  if (typeof input?.name == "string" && typeof input?.siteID == "string" && typeof input?.token == "string") {
    let { name, siteID, token } = input, clientOptions = getClientOptions(input, { siteID, token });
    if (!name || !siteID || !token)
      throw new MissingBlobsEnvironmentError(["name", "siteID", "token"]);
    let client = new Client(clientOptions);
    return new Store({ client, name });
  }
  if (typeof input?.name == "string") {
    let { name } = input, clientOptions = getClientOptions(input);
    if (!name)
      throw new MissingBlobsEnvironmentError(["name"]);
    let client = new Client(clientOptions);
    return new Store({ client, name });
  }
  if (typeof input?.deployID == "string") {
    let clientOptions = getClientOptions(input), { deployID } = input;
    if (!deployID)
      throw new MissingBlobsEnvironmentError(["deployID"]);
    let client = new Client(clientOptions);
    return new Store({ client, deployID });
  }
  throw new Error(
    "The `getStore` method requires the name of the store as a string or as the `name` property of an options object"
  );
};
function listStores(options = {}) {
  let context = getEnvironmentContext(), clientOptions = getClientOptions(options, context), client = new Client(clientOptions), iterator = getListIterator(client, SITE_STORE_PREFIX);
  return options.paginate ? iterator : collectIterator(iterator).then((results) => ({ stores: results.flatMap((page) => page.stores) }));
}
var formatListStoreResponse = (stores) => stores.filter((store) => !store.startsWith(DEPLOY_STORE_PREFIX)).map((store) => store.startsWith(SITE_STORE_PREFIX) ? store.slice(SITE_STORE_PREFIX.length) : store), getListIterator = (client, prefix) => {
  let parameters = {
    prefix
  };
  return {
    [Symbol.asyncIterator]() {
      let currentCursor = null, done = !1;
      return {
        async next() {
          if (done)
            return { done: !0, value: void 0 };
          let nextParameters = { ...parameters };
          currentCursor !== null && (nextParameters.cursor = currentCursor);
          let res = await client.makeRequest({
            method: "get",
            parameters: nextParameters
          });
          if (res.status === 404)
            return { done: !0, value: void 0 };
          let page = await res.json();
          return page.next_cursor ? currentCursor = page.next_cursor : done = !0, {
            done: !1,
            value: {
              ...page,
              stores: formatListStoreResponse(page.stores)
            }
          };
        }
      };
    }
  };
};
export {
  connectLambda,
  getDeployStore,
  getStore,
  listStores,
  setEnvironmentContext
};
