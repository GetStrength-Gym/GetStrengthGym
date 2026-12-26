// Serves a finished build (out/) the way CloudFront does, for the end-to-end tests (ADR-014).
// It runs the real viewer-request function (ADR-007) on each request, then serves the file it
// names, or 404.html with status 404 when there is none. Usage: node e2e/server.mjs [folder] [port]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";

const out = path.resolve(process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? process.env.PORT ?? 4173);

// The function is a bare cloudfront-js-2.0 file with no exports (see its test), so load it as-is.
const context = {};
vm.runInNewContext(fs.readFileSync(new URL("../cloudfront/viewer-request.js", import.meta.url), "utf8"), context);

const types = {
  ".html": "text/html; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".xml": "application/xml", ".ics": "text/calendar; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".avif": "image/avif", ".ico": "image/x-icon", ".mp4": "video/mp4", ".webm": "video/webm",
  ".woff2": "font/woff2", ".woff": "font/woff",
};

// CloudFront's querystring object: { name: { value } }, or { name: { value, multiValue } } when repeated.
// No prototype, so a name like __proto__ is an ordinary key. A value keeps any "=" after the first.
function querystring(search) {
  const qs = Object.create(null);
  for (const part of search.split("&").filter(Boolean)) {
    const at = part.indexOf("=");
    const [name, value] = at === -1 ? [part, ""] : [part.slice(0, at), part.slice(at + 1)];
    const entry = { value };
    if (!qs[name]) qs[name] = entry;
    else qs[name].multiValue = [...(qs[name].multiValue ?? [{ value: qs[name].value }]), entry];
  }
  return qs;
}

function send(res, status, file, method) {
  res.writeHead(status, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });
  if (method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer((req, res) => {
  // The raw path, as CloudFront passes it: new URL() would read //x/y as host x and path /y.
  const at = req.url.indexOf("?");
  const [uri, search] = at === -1 ? [req.url, ""] : [req.url.slice(0, at), req.url.slice(at + 1)];
  const result = context.handler({
    request: { method: req.method, uri, querystring: querystring(search), headers: { host: { value: req.headers.host ?? "" } } },
  });
  if (result.statusCode) { // a redirect from the function
    res.writeHead(result.statusCode, { location: result.headers.location.value });
    return res.end();
  }
  let file;
  try {
    file = path.join(out, decodeURIComponent(result.uri));
  } catch {
    file = null; // a malformed %-escape: no such object
  }
  // A path outside out/ or no file is a missing object: CloudFront serves /404.html with 404.
  if (file && file.startsWith(out + path.sep) && fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
    return send(res, 200, file, req.method);
  }
  send(res, 404, path.join(out, "404.html"), req.method);
});

server.listen(port, "127.0.0.1", () => console.log(`e2e server: ${out} on http://127.0.0.1:${port}/`));
