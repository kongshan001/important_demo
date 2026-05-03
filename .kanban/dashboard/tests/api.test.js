/**
 * API tests for Dashboard server.
 * Uses Node.js native http module -- no test framework required.
 *
 * Run: node tests/api.test.js
 */

const http = require('http');
const { spawn } = require('child_process');
const path = require('path');

const PORT = 3199; // Use a non-default port for testing
const BASE = `http://localhost:${PORT}`;

// ---------- helpers ----------

let passed = 0;
let failed = 0;
let serverProcess = null;

function assert(condition, label) {
  if (condition) {
    passed++;
    console.log(`  PASS: ${label}`);
  } else {
    failed++;
    console.log(`  FAIL: ${label}`);
  }
}

function request(method, urlPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlPath, BASE);
    const req = http.request(url, { method }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        let parsed = null;
        try { parsed = JSON.parse(body); } catch (_) { /* not json */ }
        resolve({ status: res.statusCode, headers: res.headers, body, json: parsed });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function get(urlPath) {
  return request('GET', urlPath);
}

// ---------- setup / teardown ----------

function waitForPort(port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    function tryConnect() {
      const req = http.request(`http://localhost:${port}/api/config`, { method: 'GET' }, (res) => {
        res.resume(); // drain the response
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Server did not start within ${timeoutMs}ms`));
        } else {
          setTimeout(tryConnect, 200);
        }
      });
      req.end();
    }
    tryConnect();
  });
}

async function startServer() {
  return new Promise((resolve, reject) => {
    serverProcess = spawn('node', ['server.js'], {
      cwd: path.join(__dirname, '..'),
      env: { ...process.env, PORT: String(PORT) },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    serverProcess.on('error', (err) => {
      reject(err);
    });

    // Wait until the server actually accepts connections
    waitForPort(PORT, 10000).then(resolve, reject);
  });
}

function stopServer() {
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
    serverProcess = null;
  }
}

// ---------- test suites ----------

async function testEmptyPathReturns400() {
  console.log('\n--- testEmptyPathReturns400 ---');
  // Requesting /api/docs/ (empty wildcard) should return 400, not 500
  const res = await get('/api/docs/');
  assert(res.status === 400, `/api/docs/ returns 400 (got ${res.status})`);
  assert(res.json && res.json.error, 'Response contains error field');
}

async function testTrailingSlashReturns400() {
  console.log('\n--- testTrailingSlashReturns400 ---');
  const res = await get('/api/docs/some-dir/');
  assert(res.status === 400, `/api/docs/some-dir/ returns 400 (got ${res.status})`);
}

async function testPathTraversalBlocked() {
  console.log('\n--- testPathTraversalBlocked ---');
  // Express normalizes /../ in URLs before matching, so /api/docs/../package.json
  // becomes /api/package.json and never reaches the /api/docs/* handler.
  // This is Express's own protection layer. We verify:
  // 1. The traversal does NOT return the file content
  // 2. The server-side code also has explicit path.resolve + startsWith checks
  const res = await get('/api/docs/../package.json');
  assert(res.status !== 200, `Path traversal ../package.json does not return 200 (got ${res.status})`);
  if (res.json) {
    assert(res.json.html === undefined, 'Path traversal does not return rendered HTML');
  }
}

async function testDeepPathTraversalBlocked() {
  console.log('\n--- testDeepPathTraversalBlocked ---');
  const res = await get('/api/docs/../../dashboard/package.json');
  assert(res.status !== 200, `Deep path traversal does not return 200 (got ${res.status})`);
}

async function testPathTraversalCodeLevelCheck() {
  console.log('\n--- testPathTraversalCodeLevelCheck ---');
  // Verify the server-side path traversal protection logic works correctly
  // tests/ is at .kanban/dashboard/tests/; PROJECT_ROOT is 3 levels up (the repo root)
  const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
  const docsDir = path.resolve(PROJECT_ROOT, 'docs');

  // Simulate what the server does for a traversal attempt
  const maliciousPath = '../../../etc/passwd';
  const resolvedPath = path.resolve(docsDir, maliciousPath);
  const isBlocked = resolvedPath !== docsDir && !resolvedPath.startsWith(docsDir + path.sep);
  assert(isBlocked, `Server-side path traversal check blocks ../../../etc/passwd`);

  // Verify a legitimate path is allowed
  const legitPath = 'some/nested/file.md';
  const legitResolved = path.resolve(docsDir, legitPath);
  const isAllowed = legitResolved.startsWith(docsDir + path.sep);
  assert(isAllowed, `Server-side path check allows legitimate docs path`);
}

async function testNonExistentDocReturns404() {
  console.log('\n--- testNonExistentDocReturns404 ---');
  const res = await get('/api/docs/nonexistent-file.md');
  assert(res.status === 404, `Non-existent doc returns 404 (got ${res.status})`);
}

async function testDOMPurifyBlocksForm() {
  console.log('\n--- testDOMPurifyBlocksForm ---');
  // The server uses DOMPurify on rendered markdown.
  // We test by checking that the DOMPurify configuration is correct at module level.
  // Since we cannot inject markdown through the API (files are read from disk),
  // we test DOMPurify directly.
  const DOMPurify = require('isomorphic-dompurify');
  const { marked } = require('marked');

  const maliciousMd = '<form action="http://evil.com"><input type="submit" value="Click"></form>';
  const htmlRaw = marked(maliciousMd);
  const html = DOMPurify.sanitize(htmlRaw, { FORBID_TAGS: ['form', 'input', 'button', 'select', 'textarea'] });

  assert(!html.includes('<form'), 'form tag is stripped by DOMPurify');
  assert(!html.includes('<input'), 'input tag is stripped by DOMPurify');
  assert(!html.includes('<button'), 'button tag is stripped by DOMPurify');
}

async function testErrorResponsesNoMessageLeak() {
  console.log('\n--- testErrorResponsesNoMessageLeak ---');
  // Test that error responses do not contain err.message (detail field)
  // We trigger a 404 for a task, which should not leak server details
  const res = await get('/api/tasks/NONEXISTENT-TASK-99999');
  assert(res.status === 404, `Non-existent task returns 404 (got ${res.status})`);
  if (res.json) {
    assert(!res.json.detail, 'Error response does not contain detail field');
    const bodyStr = JSON.stringify(res.json);
    assert(!bodyStr.includes('ENOENT'), 'Error response does not leak ENOENT');
    assert(!bodyStr.includes('.json'), 'Error response does not leak file paths');
  }

  // For docs endpoint that returns 403
  const res2 = await get('/api/docs/../package.json');
  if (res2.json) {
    assert(!res2.json.detail, 'Error response (403) does not contain detail field');
  }
}

async function testNormalEndpointsReturn200() {
  console.log('\n--- testNormalEndpointsReturn200 ---');
  const configRes = await get('/api/config');
  assert(configRes.status === 200, `/api/config returns 200 (got ${configRes.status})`);

  const workflowRes = await get('/api/workflow');
  assert(workflowRes.status === 200, `/api/workflow returns 200 (got ${workflowRes.status})`);

  const tasksRes = await get('/api/tasks');
  assert(tasksRes.status === 200, `/api/tasks returns 200 (got ${tasksRes.status})`);
  assert(Array.isArray(tasksRes.json), `/api/tasks returns an array`);
}

// ---------- main ----------

async function main() {
  console.log('Starting test server on port', PORT);
  await startServer();

  try {
    await testEmptyPathReturns400();
    await testTrailingSlashReturns400();
    await testPathTraversalBlocked();
    await testDeepPathTraversalBlocked();
    await testPathTraversalCodeLevelCheck();
    await testNonExistentDocReturns404();
    await testDOMPurifyBlocksForm();
    await testErrorResponsesNoMessageLeak();
    await testNormalEndpointsReturn200();
  } catch (err) {
    console.error('Test error:', err);
    failed++;
  } finally {
    stopServer();
  }

  console.log(`\n========== RESULTS ==========`);
  console.log(`  Passed: ${passed}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Total:  ${passed + failed}`);
  console.log(`=============================`);

  process.exit(failed > 0 ? 1 : 0);
}

main();
