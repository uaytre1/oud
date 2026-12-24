// The same bits where there is no WebAssembly (an old iPhone, Lockdown Mode, the page itself): every test of
// same-fast.test.mjs again on the JavaScript paths.
globalThis.document = {};   // js/same-wasm.js then says no
const { wasmFor } = await import('../../../js/same-wasm.js');
(await import('node:test')).test('no WebAssembly here', async () => (await import('node:assert/strict')).default.equal(wasmFor(1000), null));
await import('./same-fast.test.mjs');
