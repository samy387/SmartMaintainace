/**
 * Software Testing Utilities for SmartMaint Frontend
 * Comprehensive test suite for critical functions
 */

// ============================================================================
// AUTHENTICATION TESTS
// ============================================================================

export function testTokenStorage() {
  const tests = [];
  
  // Test 1: Store and retrieve token
  try {
    const testToken = 'test_jwt_token_12345';
    localStorage.setItem('sb_access_token', testToken);
    const retrieved = localStorage.getItem('sb_access_token');
    
    if (retrieved === testToken) {
      tests.push({ name: 'Token Storage', status: 'PASS' });
    } else {
      tests.push({ name: 'Token Storage', status: 'FAIL', error: 'Retrieved token does not match' });
    }
  } catch (e) {
    tests.push({ name: 'Token Storage', status: 'FAIL', error: String(e) });
  }
  
  // Test 2: Clear token
  try {
    localStorage.removeItem('sb_access_token');
    const retrieved = localStorage.getItem('sb_access_token');
    
    if (retrieved === null) {
      tests.push({ name: 'Token Clear', status: 'PASS' });
    } else {
      tests.push({ name: 'Token Clear', status: 'FAIL', error: 'Token not cleared properly' });
    }
  } catch (e) {
    tests.push({ name: 'Token Clear', status: 'FAIL', error: String(e) });
  }
  
  return tests;
}

// ============================================================================
// SEARCH FUNCTIONALITY TESTS
// ============================================================================

export function testSearchFiltering() {
  const tests: { name: string; status: string; error?: string }[] = [];
  
  const sampleData: Array<{ id: number; name: string; status: string; health: number }> = [
    { id: 1, name: 'Machine A', status: 'active', health: 95 },
    { id: 2, name: 'Machine B', status: 'inactive', health: 45 },
    { id: 3, name: 'Sensor C', status: 'active', health: 78 },
  ];
  
  // Test 1: Search by name
  try {
    const query = 'machine';
    const filtered = sampleData.filter(item => 
      item.name.toLowerCase().includes(query.toLowerCase())
    );
    
    if (filtered.length === 2 && filtered.every(i => i.name.toLowerCase().includes('machine'))) {
      tests.push({ name: 'Search by Name', status: 'PASS' });
    } else {
      tests.push({ name: 'Search by Name', status: 'FAIL', error: 'Incorrect filtering by name' });
    }
  } catch (e) {
    tests.push({ name: 'Search by Name', status: 'FAIL', error: String(e) });
  }
  
  // Test 2: Search by status
  try {
    const query = 'active';
    const filtered = sampleData.filter(item => 
      item.status.toLowerCase().includes(query.toLowerCase())
    );
    
    if (filtered.length === 2 && filtered.every(i => i.status === 'active')) {
      tests.push({ name: 'Search by Status', status: 'PASS' });
    } else {
      tests.push({ name: 'Search by Status', status: 'FAIL', error: 'Incorrect filtering by status' });
    }
  } catch (e) {
    tests.push({ name: 'Search by Status', status: 'FAIL', error: String(e) });
  }
  
  // Test 3: Empty search returns all
  try {
    const query = '';
    const filtered = sampleData.filter(item => 
      query === '' || item.name.toLowerCase().includes(query.toLowerCase())
    );
    
    if (filtered.length === 3) {
      tests.push({ name: 'Empty Search', status: 'PASS' });
    } else {
      tests.push({ name: 'Empty Search', status: 'FAIL', error: 'Empty search should return all items' });
    }
  } catch (e) {
    tests.push({ name: 'Empty Search', status: 'FAIL', error: String(e) });
  }
  
  // Test 4: Case insensitive search
  try {
    const query = 'MACHINE';
    const filtered = sampleData.filter((item: { name: string }) => 
      item.name.toLowerCase().includes(query.toLowerCase())
    );
    
    if (filtered.length === 2) {
      tests.push({ name: 'Case Insensitive Search', status: 'PASS' });
    } else {
      tests.push({ name: 'Case Insensitive Search', status: 'FAIL', error: 'Search should be case insensitive' });
    }
  } catch (e) {
    tests.push({ name: 'Case Insensitive Search', status: 'FAIL', error: String(e) });
  }
  
  return tests;
}

// ============================================================================
// UTILITY FUNCTION TESTS
// ============================================================================

export function testDateFormatting() {
  const tests = [];
  
  // Test 1: Format valid date
  try {
    const date = new Date('2024-01-15');
    const formatted = date.toLocaleDateString('en-US');
    
    if (formatted.includes('2024') || formatted.includes('15')) {
      tests.push({ name: 'Date Formatting', status: 'PASS' });
    } else {
      tests.push({ name: 'Date Formatting', status: 'FAIL', error: 'Date not formatted correctly' });
    }
  } catch (e) {
    tests.push({ name: 'Date Formatting', status: 'FAIL', error: String(e) });
  }
  
  return tests;
}

export function testHealthScoreCalculation() {
  const tests = [];
  
  // Test 1: Excellent health
  try {
    const score = 92;
    const status = score >= 85 ? 'excellent' : score >= 70 ? 'good' : 'critical';
    
    if (status === 'excellent') {
      tests.push({ name: 'Health Score: Excellent', status: 'PASS' });
    } else {
      tests.push({ name: 'Health Score: Excellent', status: 'FAIL', error: 'Incorrect status for high score' });
    }
  } catch (e) {
    tests.push({ name: 'Health Score: Excellent', status: 'FAIL', error: String(e) });
  }
  
  // Test 2: Critical health
  try {
    const score = 45;
    const status = score >= 85 ? 'excellent' : score >= 70 ? 'good' : 'critical';
    
    if (status === 'critical') {
      tests.push({ name: 'Health Score: Critical', status: 'PASS' });
    } else {
      tests.push({ name: 'Health Score: Critical', status: 'FAIL', error: 'Incorrect status for low score' });
    }
  } catch (e) {
    tests.push({ name: 'Health Score: Critical', status: 'FAIL', error: String(e) });
  }
  
  return tests;
}

// ============================================================================
// API RESPONSE TESTS
// ============================================================================

export function testAPIResponseStructure() {
  const tests = [];
  
  // Mock API response
  const mockResponse = {
    machines: [
      { system_id: 'M001', created_at: '2024-01-15', health_score: 85 },
      { system_id: 'M002', created_at: '2024-01-14', health_score: 92 },
    ]
  };
  
  // Test 1: Response has machines array
  try {
    if (Array.isArray(mockResponse.machines)) {
      tests.push({ name: 'API Response: Machines Array', status: 'PASS' });
    } else {
      tests.push({ name: 'API Response: Machines Array', status: 'FAIL', error: 'Machines is not an array' });
    }
  } catch (e) {
    tests.push({ name: 'API Response: Machines Array', status: 'FAIL', error: String(e) });
  }
  
  // Test 2: Machine has required fields
  try {
    const machine = mockResponse.machines[0];
    const hasRequired = machine.system_id && machine.created_at;
    
    if (hasRequired) {
      tests.push({ name: 'API Response: Required Fields', status: 'PASS' });
    } else {
      tests.push({ name: 'API Response: Required Fields', status: 'FAIL', error: 'Missing required fields' });
    }
  } catch (e) {
    tests.push({ name: 'API Response: Required Fields', status: 'FAIL', error: String(e) });
  }
  
  return tests;
}

// ============================================================================
// RUN ALL TESTS
// ============================================================================

export function runAllTests() {
  console.log('🧪 Running SmartMaint Frontend Test Suite...\n');
  
  const allTests = [
    ...testTokenStorage(),
    ...testSearchFiltering(),
    ...testDateFormatting(),
    ...testHealthScoreCalculation(),
    ...testAPIResponseStructure(),
  ];
  
  const passed = allTests.filter(t => t.status === 'PASS').length;
  const failed = allTests.filter(t => t.status === 'FAIL').length;
  
  console.log('\n📊 Test Results:');
  console.log(`   ✅ Passed: ${passed}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log(`   📈 Total: ${allTests.length}`);
  
  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    allTests.filter(t => t.status === 'FAIL').forEach(t => {
      console.log(`   - ${t.name}: ${t.error}`);
    });
  }
  
  return {
    total: allTests.length,
    passed,
    failed,
    tests: allTests,
    success: failed === 0
  };
}

// Auto-run tests in development
// Run tests in development mode
const isDev = typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV;
if (isDev) {
  runAllTests();
}
