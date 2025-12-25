/**
 * Script to create test farmer accounts
 * Run: node create-test-farmers.js
 */

const axios = require('axios');
const BASE_URL = 'http://localhost:5001/api';

const testFarmers = [
  {
    name: 'Rajesh Kumar (Haryana)',
    phone: '9876543001',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Karnal',
      village: 'Karnal',
      pincode: '132001'
    },
    preferredLanguage: 'en'
  },
  {
    name: 'Suresh Patel (MP)',
    phone: '9876543002',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Indore',
      village: 'Indore',
      pincode: '452001'
    },
    preferredLanguage: 'en'
  },
  {
    name: 'Amit Sharma (Delhi)',
    phone: '9876543003',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Delhi',
      village: 'Delhi',
      pincode: '110085'
    },
    preferredLanguage: 'en'
  },
  {
    name: 'Kumar Reddy (Karnataka)',
    phone: '9876543004',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Mysore',
      village: 'Mysore',
      pincode: '570001'
    },
    preferredLanguage: 'en'
  },
  {
    name: 'Ramesh Iyer (TN)',
    phone: '9876543005',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Coimbatore',
      village: 'Coimbatore',
      pincode: '641001'
    },
    preferredLanguage: 'en'
  },
  {
    name: 'Vikram Singh (Multi-State)',
    phone: '9876543006',
    password: 'test123',
    role: 'farmer',
    location: {
      district: 'Pune',
      village: 'Pune',
      pincode: '411001'
    },
    preferredLanguage: 'en'
  }
];

async function createFarmers() {
  console.log('🚀 Creating Test Farmer Accounts...\n');
  console.log('='.repeat(60));
  
  const results = {
    created: [],
    exists: [],
    failed: []
  };

  for (const farmer of testFarmers) {
    try {
      const response = await axios.post(`${BASE_URL}/auth/register`, farmer);
      if (response.data.success) {
        results.created.push(farmer);
        console.log(`✅ Created: ${farmer.name} (${farmer.phone})`);
        console.log(`   Location: ${farmer.location.district}, ${farmer.location.pincode}`);
      }
    } catch (error) {
      if (error.response?.data?.message?.includes('already registered')) {
        results.exists.push(farmer);
        console.log(`⚠️  Exists: ${farmer.name} (${farmer.phone})`);
      } else {
        results.failed.push({ farmer, error: error.response?.data?.message || error.message });
        console.log(`❌ Failed: ${farmer.name} - ${error.response?.data?.message || error.message}`);
      }
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Summary:');
  console.log(`   ✅ Created: ${results.created.length}`);
  console.log(`   ⚠️  Already Exists: ${results.exists.length}`);
  console.log(`   ❌ Failed: ${results.failed.length}`);
  
  if (results.created.length > 0) {
    console.log('\n✅ New Accounts Created:');
    results.created.forEach(f => {
      console.log(`   - ${f.name}`);
      console.log(`     Phone: ${f.phone} | Password: ${f.password}`);
    });
  }

  if (results.exists.length > 0) {
    console.log('\n⚠️  Existing Accounts (can login):');
    results.exists.forEach(f => {
      console.log(`   - ${f.name}`);
      console.log(`     Phone: ${f.phone} | Password: ${f.password}`);
    });
  }

  console.log('\n' + '='.repeat(60));
  console.log('🎯 Test Scenarios:');
  console.log('   1. Farmer 1 (Haryana) → Create pool to Bangalore');
  console.log('   2. Farmer 2 (MP) → Search with destination: 560001');
  console.log('   3. Farmer 2 should see Farmer 1\'s pool');
  console.log('   4. Farmer 2 joins → Route optimizes');
  console.log('   5. Farmer 3 (Delhi) joins → 3-way optimization');
  console.log('   6. Check map visualization of optimized route');
  console.log('='.repeat(60));
}

createFarmers().catch(console.error);

