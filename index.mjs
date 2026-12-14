import { createServer } from 'node:http';
import { trace } from '@opentelemetry/api';
import { InMemorySpanExporter, SimpleSpanProcessor, TracerProvider } from '@opentelemetry/sdk-trace';
import { FetchInstrumentation } from '@opentelemetry/browser-instrumentation/experimental/fetch';

globalThis.location = new URL('http://localhost/');
globalThis.document = { baseURI: location.href };

const exporter = new InMemorySpanExporter();
trace.setGlobalTracerProvider(new TracerProvider({ spanProcessors: [new SimpleSpanProcessor({ exporter })] }));

new FetchInstrumentation({ measureRequestSize: true }).enable();

const server = createServer((req, res) => {
  let size = 0;
  req.on('data', (chunk) => (size += chunk.length));
  req.on('end', () => res.end(String(size)));
});

await new Promise((resolve) => server.listen(0, resolve));
const origin = `http://localhost:${server.address().port}`;

const expectedSize = new TextEncoder().encode('sent_body').length;

const recordedBodySize = async (url) => {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const span = exporter.getFinishedSpans().find((span) => span.attributes['url.full'] === url);
  return span.attributes['http.request.body.size'];
};

console.log("1. fetch(new Request(url, { body: 'sent_body' }), {})");
console.log(`   expected: sent ${expectedSize} bytes, http.request.body.size = ${expectedSize}`);

const res1 = await fetch(new Request(`${origin}/1`, { method: 'POST', body: 'sent_body' }), {});
const actualSize1 = await res1.text();
console.log(`   actual: sent ${actualSize1} bytes, http.request.body.size = ${await recordedBodySize(`${origin}/1`)}`);

console.log("2. fetch(new Request(url, { body: 'unsent_body' }), { body: 'sent_body' })");
console.log(`   expected: sent ${expectedSize} bytes, http.request.body.size = ${expectedSize}`);

const res2 = await fetch(new Request(`${origin}/2`, { method: 'POST', body: 'unsent_body' }), { body: 'sent_body' });
const actualSize2 = await res2.text();
console.log(`   actual: sent ${actualSize2} bytes, http.request.body.size = ${await recordedBodySize(`${origin}/2`)}`);

server.close();
