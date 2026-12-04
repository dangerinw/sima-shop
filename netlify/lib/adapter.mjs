export function wrapVercelHandler(handler) {
  return async (webReq) => {
    const url = new URL(webReq.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const headers = Object.fromEntries(webReq.headers.entries());

    let body;
    if (webReq.method !== 'GET' && webReq.method !== 'HEAD') {
      try {
        body = await webReq.json();
      } catch (_) {
        body = {};
      }
    }

    const req = {
      method: webReq.method,
      query,
      headers,
      body
    };

    const resHeaders = new Headers();
    let statusCode = 200;
    let resolved = false;
    let resolveFn;

    const donePromise = new Promise((resolve) => {
      resolveFn = resolve;
    });

    const res = {
      setHeader(k, v) {
        resHeaders.set(k, String(v));
      },
      status(code) {
        statusCode = code;
        return res;
      },
      json(data) {
        if (!resHeaders.has('Content-Type')) {
          resHeaders.set('Content-Type', 'application/json; charset=utf-8');
        }
        resolved = true;
        resolveFn(new Response(JSON.stringify(data), { status: statusCode, headers: resHeaders }));
        return res;
      },
      send(data) {
        resolved = true;
        const payload = typeof data === 'string' ? data : JSON.stringify(data);
        resolveFn(new Response(payload, { status: statusCode, headers: resHeaders }));
        return res;
      },
      end(data = '') {
        if (!resolved) {
          resolved = true;
          resolveFn(new Response(data || null, { status: statusCode, headers: resHeaders }));
        }
        return res;
      }
    };

    await handler(req, res);
    if (!resolved) {
      return new Response(null, { status: statusCode, headers: resHeaders });
    }
    return donePromise;
  };
}
