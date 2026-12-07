import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import apiClient from '../src/lib/api.js';
import { listEnquiries, getEnquiryStats } from '../src/services/enquiry.service.js';

const readSrc = (relPath) => fs.readFileSync(path.resolve('src', relPath), 'utf8');

const listPages = [
  'pages/orders/OrdersListPage.jsx',
  'pages/banners/BannersListPage.jsx',
  'pages/categories/CategoriesPage.jsx',
  'pages/rooms/RoomsPage.jsx',
  'pages/products/ProductsListPage.jsx',
  'pages/reviews/ReviewsListPage.jsx',
  'pages/enquiries/EnquiriesPage.jsx',
  'pages/offers/OffersListPage.jsx',
];

const debouncedApiPages = [
  'pages/orders/OrdersListPage.jsx',
  'pages/banners/BannersListPage.jsx',
  'pages/rooms/RoomsPage.jsx',
  'pages/products/ProductsListPage.jsx',
  'pages/reviews/ReviewsListPage.jsx',
  'pages/enquiries/EnquiriesPage.jsx',
];

describe('Standardized Search & Filter Toolbar Audit Tests', () => {
  test('1. FilterToolbar.jsx implements required props, responsive layouts, and shared controls', () => {
    const src = readSrc('components/ui/FilterToolbar.jsx');
    assert.ok(src.includes('CustomDropdown'), 'FilterToolbar must reuse CustomDropdown');
    assert.ok(src.includes('SearchBar'), 'FilterToolbar must reuse SearchBar');
    assert.ok(src.includes('FilterTabs'), 'FilterToolbar must export FilterTabs');
    assert.ok(src.includes('Reset filters'), 'FilterToolbar must include Reset filters action');
    assert.ok(src.includes('RotateCcw'), 'FilterToolbar must use RotateCcw icon for reset');
    assert.ok(src.includes('singleRow'), 'FilterToolbar must support single-row layout for simple filters');
    assert.ok(src.includes('col-span-full'), 'FilterToolbar must support full-width search row for multi-filter pages');
  });

  test('2. useDebouncedSearch.js implements 350ms debounce, immediate clear, and flushSearch', () => {
    const src = readSrc('hooks/useDebouncedSearch.js');
    assert.ok(src.includes('350'), 'Debounce delay must be 350ms');
    assert.ok(src.includes('if (!value.trim()) setQuery(\'\')'), 'Clearing search must immediately reset query');
    assert.ok(src.includes('flushSearch'), 'Hook must expose flushSearch to prevent stale search on filter change');
  });

  test('3. useListQuery.js resets pagination on load change and aborts stale requests', () => {
    const src = readSrc('hooks/useListQuery.js');
    assert.ok(src.includes('AbortController'), 'useListQuery must abort superseded requests');
    assert.ok(src.includes('cursor?.load === load ? cursor.page : 1'), 'useListQuery must reset page to 1 when load changes');
    assert.ok(src.includes('initialLoading'), 'useListQuery must distinguish initialLoading from background pending');
  });

  test('4. All list pages use FilterToolbar without native <select> or standalone Search/Apply buttons', () => {
    for (const page of listPages) {
      const src = readSrc(page);
      assert.ok(src.includes('FilterToolbar'), `${page} must use FilterToolbar`);
      assert.ok(src.includes('useListQuery'), `${page} must use useListQuery`);
      assert.ok(src.includes('onReset='), `${page} must wire onReset`);
      assert.ok(src.includes('canReset='), `${page} must wire canReset`);
      assert.ok(!/<select\b/i.test(src), `${page} must not use native <select> elements`);
      assert.ok(!/>\s*(Search|Apply Filters)\s*<\/Button>/i.test(src), `${page} must not have standalone Search or Apply Filters buttons`);
    }
  });

  test('5. All API-backed searchable list pages use useDebouncedSearch and flushSearch', () => {
    for (const page of debouncedApiPages) {
      const src = readSrc(page);
      assert.ok(src.includes('useDebouncedSearch'), `${page} must use useDebouncedSearch`);
      assert.ok(src.includes('flushSearch'), `${page} must pass flushSearch as onApply`);
    }
  });

  test('6. OrdersListPage preserves date-range validation and responsive wrapping', () => {
    const src = readSrc('pages/orders/OrdersListPage.jsx');
    assert.ok(src.includes('max={endDate || undefined}'), 'Start date must enforce max={endDate}');
    assert.ok(src.includes('min={startDate || undefined}'), 'End date must enforce min={startDate}');
    assert.ok(src.includes('flex-wrap items-center gap-2'), 'Date range inputs must wrap cleanly on mobile');
  });

  test('7. Dashboard components reuse FilterTabs from FilterToolbar', () => {
    const headerSrc = readSrc('components/dashboard/DashboardHeader.jsx');
    const chartSrc = readSrc('components/dashboard/OrdersAnalyticsChart.jsx');
    assert.ok(headerSrc.includes('FilterTabs'), 'DashboardHeader must reuse FilterTabs');
    assert.ok(chartSrc.includes('FilterTabs'), 'OrdersAnalyticsChart must reuse FilterTabs');
  });
});

describe('Enquiry Service Signal & Query Tests', () => {
  let originalGet;

  beforeEach(() => {
    originalGet = apiClient.get;
  });

  afterEach(() => {
    apiClient.get = originalGet;
  });

  test('listEnquiries forwards query params and AbortSignal', async () => {
    let capturedConfig = null;
    apiClient.get = async (_url, config) => {
      capturedConfig = config;
      return { data: { data: { enquiries: [] }, meta: { page: 1, totalPages: 1, total: 0 } } };
    };

    const controller = new AbortController();
    await listEnquiries({ page: 2, sort: 'oldest', search: 'sofa', status: 'NEW' }, controller.signal);
    assert.deepEqual(capturedConfig.params, { page: 2, sort: 'oldest', search: 'sofa', status: 'NEW' });
    assert.equal(capturedConfig.signal, controller.signal);
  });

  test('getEnquiryStats forwards AbortSignal', async () => {
    let capturedConfig = null;
    apiClient.get = async (_url, config) => {
      capturedConfig = config;
      return { data: { data: { stats: { total: 5 } } } };
    };

    const controller = new AbortController();
    const stats = await getEnquiryStats(controller.signal);
    assert.equal(stats.total, 5);
    assert.equal(capturedConfig.signal, controller.signal);
  });
});
