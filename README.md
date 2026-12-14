```
$ npm install
$ npm start
> open-telemetry-opentelemetry-browser-issue@1.0.0 start
> node index.mjs
1. fetch(new Request(url, { body: 'sent_body' }), {})
   expected: sent 9 bytes, http.request.body.size = 9
   actual: sent 9 bytes, http.request.body.size = undefined
2. fetch(new Request(url, { body: 'unsent_body' }), { body: 'sent_body' })
   expected: sent 9 bytes, http.request.body.size = 9
   actual: sent 9 bytes, http.request.body.size = 11
```
