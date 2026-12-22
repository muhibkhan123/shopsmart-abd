/**
 * ============================================================================
 * ShopSmart Automated QA Testing & Audit Suite
 * ============================================================================
 * Runs live server on test port 5098, audits HTTP routes, HTML accessibility,
 * SEO meta tags, internal links integrity, security checks, and JSON-LD schema.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const app = require('./server.js');

const TEST_PORT = 5098;
const BASE_URL = `http://localhost:${TEST_PORT}`;

const HTML_FILES = [
  'index.html',
  'categories.html',
  'deals.html',
  'compare.html',
  'about.html',
  '404.html'
];

async function runQaAudit() {
  console.log('====================================================');
  console.log('       SHOPSMART FULL QA AUDIT & TEST SUITE         ');
  console.log('====================================================\n');

  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, testName, details = '') {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
      passedTests++;
    } else {
      console.error(`  [FAIL] ${testName} ${details ? '(' + details + ')' : ''}`);
      failedTests++;
    }
  }

  // 1. STATIC FILE AUDIT
  console.log('--- 1. STATIC FILES & CODEBASE AUDIT ---');
  HTML_FILES.forEach(file => {
    const filePath = path.join(__dirname, file);
    assert(fs.existsSync(filePath), `File exists: ${file}`);
    const content = fs.readFileSync(filePath, 'utf8');

    // Title & Meta
    assert(/<title>.+<\/title>/i.test(content), `${file} has non-empty <title> tag`);
    assert(/<meta\s+name=["']description["']/i.test(content), `${file} has <meta description>`);
    assert(/<meta\s+name=["']viewport["']/i.test(content), `${file} has responsive viewport tag`);
    
    // Accessibility
    assert(/href=["']#main-content["']/i.test(content), `${file} has accessible skip-to-content link`);
    assert(/id=["']main-content["']/i.test(content), `${file} has landmark #main-content target`);

    // No exposed passwords or private keys
    assert(!content.includes('JWT_SECRET=') && !content.includes('AIzaSy'), `${file} has zero exposed secrets`);

    // JSON-LD Schema Validation
    const jsonLdMatches = content.match(/<script\s+type=["']application\/ld\+json["']>([\s\S]*?)<\/script>/gi);
    if (jsonLdMatches) {
      jsonLdMatches.forEach((tag, idx) => {
        const jsonText = tag.replace(/<script[^>]*>/i, '').replace(/<\/script>/i, '').trim();
        try {
          JSON.parse(jsonText);
          assert(true, `${file} JSON-LD block #${idx + 1} parses as valid JSON`);
        } catch (e) {
          assert(false, `${file} JSON-LD block #${idx + 1} has invalid JSON`, e.message);
        }
      });
    }
  });

  // Verify CSS and Shared JS
  assert(fs.existsSync(path.join(__dirname, 'shopsmart-styles.css')), 'File exists: shopsmart-styles.css');
  assert(fs.existsSync(path.join(__dirname, 'shopsmart-shared.js')), 'File exists: shopsmart-shared.js');
  assert(fs.existsSync(path.join(__dirname, 'sitemap.xml')), 'File exists: sitemap.xml');
  assert(fs.existsSync(path.join(__dirname, 'robots.txt')), 'File exists: robots.txt');

  // 2. LIVE HTTP ROUTES & API AUDIT
  console.log('\n--- 2. LIVE HTTP ROUTES & ENDPOINTS AUDIT ---');
  const server = app.listen(TEST_PORT, async () => {
    try {
      // Test HTML Page Routes
      const pageRoutes = [
        { path: '/', expected: 200, name: 'Root /' },
        { path: '/index.html', expected: 200, name: 'Direct /index.html' },
        { path: '/categories', expected: 200, name: 'Clean /categories' },
        { path: '/categories.html', expected: 200, name: 'Direct /categories.html' },
        { path: '/deals', expected: 200, name: 'Clean /deals' },
        { path: '/deals.html', expected: 200, name: 'Direct /deals.html' },
        { path: '/compare', expected: 200, name: 'Clean /compare' },
        { path: '/compare.html', expected: 200, name: 'Direct /compare.html' },
        { path: '/about', expected: 200, name: 'Clean /about' },
        { path: '/about.html', expected: 200, name: 'Direct /about.html' },
        { path: '/sitemap.xml', expected: 200, name: 'Sitemap XML' },
        { path: '/robots.txt', expected: 200, name: 'Robots TXT' },
        { path: '/shopsmart-styles.css', expected: 200, name: 'CSS Stylesheet' },
        { path: '/shopsmart-shared.js', expected: 200, name: 'Shared JavaScript' },
        { path: '/non-existent-page-test-404', expected: 404, name: '404 Error Route' }
      ];

      for (const route of pageRoutes) {
        const res = await fetch(`${BASE_URL}${route.path}`, {
          headers: { 'Accept': 'text/html,application/xhtml+xml,text/css,application/javascript,*/*' }
        });
        assert(res.status === route.expected, `HTTP ${route.name} returns ${route.expected}`, `Got ${res.status}`);
      }

      // Test API Endpoints
      console.log('\n--- 3. REST API ENDPOINTS AUDIT ---');
      const healthRes = await fetch(`${BASE_URL}/api/health`);
      assert(healthRes.status === 200, 'GET /api/health returns 200');
      const healthData = await healthRes.json();
      assert(healthData.status === 'OK' && healthData.totalProducts >= 12, 'Health returns status OK & full curated + Amazon catalog');

      const productsRes = await fetch(`${BASE_URL}/api/products?q=sony`);
      assert(productsRes.status === 200, 'GET /api/products?q=sony returns 200');
      const productsData = await productsRes.json();
      assert(productsData.count >= 1, 'Search query returned results');

      const singleRes = await fetch(`${BASE_URL}/api/products/p1`);
      assert(singleRes.status === 200, 'GET /api/products/p1 returns 200');
      const singleData = await singleRes.json();
      assert(singleData.stores.length === 5, 'Single product has 5 stores for comparison');

      const reviewRes = await fetch(`${BASE_URL}/api/products/p1/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: 'QA Engineer', rating: 5, comment: 'Verified deal accuracy!' })
      });
      assert(reviewRes.status === 201, 'POST /api/products/p1/reviews returns 201 Created');

      const recRes = await fetch(`${BASE_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredCategories: ['Laptops'], browsingHistory: ['p2'] })
      });
      assert(recRes.status === 200, 'POST /api/recommendations returns 200');
      const recData = await recRes.json();
      assert(recData.recommendations.length > 0, 'Recommendation engine returned personalized picks');

      console.log('\n====================================================');
      console.log(`TOTAL PASSED: ${passedTests} | TOTAL FAILED: ${failedTests}`);
      console.log(failedTests === 0 ? 'STATUS: ALL QA TESTS PASSED (100% READY)' : 'STATUS: SOME TESTS FAILED');
      console.log('====================================================');
    } catch (err) {
      console.error('Audit exception:', err);
    } finally {
      server.close();
    }
  });
}

runQaAudit();
