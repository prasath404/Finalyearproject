# Transport Pooling System - Complete Testing Guide

## 🎯 Prerequisites

### Start Servers
```bash
# Terminal 1: Backend
cd BACK\ END
npm start
# Should run on http://localhost:5001

# Terminal 2: Frontend  
cd agri-frontend
npm run dev
# Should run on http://localhost:5173
```

### Test Accounts
| Farmer | Phone | Password | Location | Pincode |
|--------|-------|----------|----------|---------|
| **Farmer 1** | `9876543001` | `test123` | Karnal, Haryana | `132001` |
| **Farmer 2** | `9876543002` | `test123` | Indore, MP | `452001` |
| **Farmer 3** | `9876543003` | `test123` | Delhi | `110085` |
| **Farmer 4** | `9876543004` | `test123` | Mysore, Karnataka | `570001` |
| **Farmer 5** | `9876543005` | `test123` | Coimbatore, TN | `641001` |
| **Farmer 6** | `9876543006` | `test123` | Pune, Maharashtra | `411001` |

**Create accounts if needed:**
```bash
cd BACK\ END
node create-test-farmers.js
```

---

## 🧪 Test Scenario 1: Different Origins & Destinations (Delhi→Bangalore + Haryana→MP)

### Objective
Test that farmers with completely different routes (Delhi→Bangalore and Haryana→MP) can join the same pool, with logical route optimization and feasibility validation.

### Steps
1. **Login as Farmer 3** (`9876543003` / `test123`) - Delhi
2. **Create Pool:**
   - Date: Tomorrow
   - From: `Delhi`
   - To: `Bangalore, Karnataka`
   - From Pincode: `110085`
   - To Pincode: `560001`
   - Capacity: `4`
   - **Total Space: `15` tons**
   - **Your Space Required: `6` tons**
   - Cost: `12000`
3. **Expected:** ✅ Pool created, shows "Space: 6.00/15.00 tons (9.00 available)"

4. **Logout, Login as Farmer 1** (`9876543001` / `test123`) - Haryana
5. **View All Pools:**
   - Go to Transport Pooling
   - **DO NOT search by destination** - just view all available pools
   - **Expected:** ✅ See Farmer 3's pool (Delhi→Bangalore) even though you're going to MP

6. **Join Pool with Different Destination:**
   - Click "Join Pool"
   - **Fill Join Form:**
     - Space Required: `5` tons
     - From Pincode: `132001` (Karnal, Haryana)
     - **To Pincode: `462001` (Bhopal, MP)** ⭐ Different destination!
   - Click "Join"
   - Wait 2-3 seconds

7. **Expected Results:**
   - ✅ **Route Feasibility Check:** System validates if route makes sense
   - ✅ **If route is logical (Delhi → Haryana → MP → Bangalore):** Success
   - ✅ **If route is illogical (creates >50% detour):** Error message explaining why
   - ✅ **Route shows:** Delhi → Karnal (Haryana) → Bhopal (MP) → Bangalore
   - ✅ **Space:** 11.00/15.00 tons
   - ✅ **Cost breakdown reflects:** Space (40%) + Route distance (60%)

### Verification
- [ ] All pools visible (not just destination match)
- [ ] Route feasibility validation works
- [ ] Logical route created (origins before destinations, optimized order)
- [ ] Cost reflects actual route distance
- [ ] Map shows correct waypoint order

---

## 🧪 Test Scenario 2: Space-Based Pooling with Cross-State Routes

### Objective
Test space-based pooling where farmers from different states going to the same destination can join, with proper space validation and cost distribution.

### Steps
1. **Login as Farmer 1** (`9876543001` / `test123`)
2. **Create Pool:**
   - Date: Tomorrow
   - From: `Karnal, Haryana`
   - To: `Bangalore, Karnataka`
   - From Pincode: `132001`
   - To Pincode: `560001`
   - Capacity: `4`
   - **Total Space: `10` tons** ⭐ NEW
   - **Your Space Required: `3` tons** ⭐ NEW
   - Cost: `8000`
3. **Expected:** ✅ Pool created, shows "Space: 3.00/10.00 tons (7.00 available)"

4. **Logout, Login as Farmer 2** (`9876543002` / `test123`)
5. **Search for Pools:**
   - Enter `560001` in search box
   - Click "Search"
6. **Expected:** ✅ See Farmer 1's pool with space info displayed

7. **Join Pool:**
   - Click "Join Pool"
   - **Fill Join Form:**
     - Space Required: `2.5` tons
     - From Pincode: (leave empty - uses current location)
     - To Pincode: (leave empty - uses pool destination)
   - Click "Join"
   - Wait 2-3 seconds
8. **Expected:** 
   - ✅ Success message
   - ✅ Pool shows 2/4 participants
   - ✅ Space shows: 5.50/10.00 tons (4.50 available)
   - ✅ Route optimized
   - ✅ Map shows: Karnal (S) → Indore (1) → Bangalore (E)
   - ✅ Cost breakdown shows fair shares based on space (40%) + route (60%)

### Verification
- [ ] Pool shows space usage correctly
- [ ] Join form validates space requirement
- [ ] Space validation prevents joining if insufficient space
- [ ] Cost breakdown reflects space-based calculation
- [ ] Route optimization works with multiple origins

---

## 🧪 Test Scenario 2: Space Limit Reached Before Farmer Limit

### Objective
Test that pool becomes full when space is exhausted, even if farmer capacity is not reached.

### Steps
1. **Continue from Scenario 1** (Pool has 2 participants, 5.50/10.00 tons used)
2. **Login as Farmer 3** (`9876543003` / `test123`)
3. **Search and Join:**
   - Search `560001`
   - Click "Join Pool"
   - **Fill Join Form:**
     - Space Required: `5` tons (this will exceed available 4.50 tons)
   - Click "Join"
4. **Expected:** ❌ Error: "Insufficient space. Available: 4.50 tons, Required: 5.00 tons"

5. **Try Again with Valid Space:**
   - Space Required: `4` tons
   - Click "Join"
6. **Expected:**
   - ✅ Success
   - ✅ Pool shows 3/4 participants
   - ✅ Space shows: 9.50/10.00 tons (0.50 available)
   - ✅ Pool status may still be "Open" (farmer limit not reached)

7. **Login as Farmer 4** (`9876543004` / `test123`)
8. **Try to Join:**
   - Space Required: `1` ton (exceeds 0.50 available)
9. **Expected:** ❌ Error: "Insufficient space"

10. **Try with Valid Space:**
    - Space Required: `0.5` tons
    - Click "Join"
11. **Expected:**
    - ✅ Success
    - ✅ Pool status: "Full" (space limit reached)
    - ✅ Space shows: 10.00/10.00 tons (0.00 available)

### Verification
- [ ] Space validation prevents over-allocation
- [ ] Pool becomes "Full" when space exhausted
- [ ] Pool can be full even if farmer count < capacity
- [ ] Shares are fair (not equal, based on distance)
- [ ] Total of shares = Total cost

---

## 🧪 Test Scenario 3: Multiple Origins and Destinations

### Objective
Test that farmers with different origins AND different destinations can join the same pool, with proper route optimization.

### Steps
1. **Login as Farmer 1** (`9876543001` / `test123`)
2. **Create New Pool:**
   - Date: Day after tomorrow
   - From: `Delhi`
   - To: `Bangalore, Karnataka`
   - From Pincode: `110085`
   - To Pincode: `560001`
   - Capacity: `4`
   - **Total Space: `15` tons**
   - **Your Space Required: `5` tons**
   - Cost: `12000`

3. **Login as Farmer 2** (`9876543002` / `test123`)
4. **Join Pool with Different Destination:**
   - Search `560001`
   - Click "Join Pool"
   - **Fill Join Form:**
     - Space Required: `4` tons
     - From Pincode: `452001` (Indore, MP)
     - **To Pincode: `462001` (Bhopal, MP)** ⭐ Different destination!
   - Click "Join"
   - Wait 2-3 seconds

5. **Expected:**
   - ✅ Success
   - ✅ Route shows: Delhi → Indore → Bangalore → Bhopal
   - ✅ Map displays all origins and destinations
   - ✅ Cost breakdown accounts for different destinations
   - ✅ Space: 9.00/15.00 tons

6. **Login as Farmer 3** (`9876543003` / `test123`)
7. **Join with Another Different Destination:**
   - Space Required: `3` tons
   - From Pincode: (leave empty - uses Delhi)
   - **To Pincode: `411001` (Pune, Maharashtra)**
   - Click "Join"

8. **Expected:**
   - ✅ Route optimized: Delhi → Indore → Bangalore → Bhopal → Pune
   - ✅ All destinations included in route
   - ✅ Cost reflects multi-destination route

### Verification
- [ ] Multiple destinations handled correctly
- [ ] Route optimization includes all destinations
- [ ] Map shows all waypoints (origins + destinations)
- [ ] Cost calculation accounts for longer route

---

## 🧪 Test Scenario 4: Space-Based Cost Distribution

### Objective
Test that cost is distributed fairly based on both space used (40%) and route contribution (60%).

### Steps
1. **Login as Farmer 1** (`9876543001` / `test123`)
2. **Create Pool:**
   - From: `Karnal, Haryana` (132001)
   - To: `Bangalore` (560001)
   - **Total Space: `20` tons**
   - **Your Space Required: `10` tons** (50% of total)
   - Cost: `10000`

3. **Login as Farmer 2** (`9876543002` / `test123`)
4. **Join with Less Space:**
   - Space Required: `5` tons (25% of total)
   - Click "Join"

5. **Login as Farmer 3** (`9876543003` / `test123`)
6. **Join with Even Less Space:**
   - Space Required: `5` tons (25% of total)
   - Click "Join"

7. **Expected Cost Distribution:**
   - ✅ Farmer 1 (10 tons, 50% space, longer route): ~₹4500-5000
   - ✅ Farmer 2 (5 tons, 25% space, medium route): ~₹2500-3000
   - ✅ Farmer 3 (5 tons, 25% space, shorter route): ~₹2000-2500
   - ✅ Total = ₹10000 (within rounding)

### Verification
- [ ] Cost reflects space proportion (40% weight)
- [ ] Cost reflects route distance (60% weight)
- [ ] Larger space users pay more
- [ ] Longer route users pay more
- [ ] Total matches pool cost

---

## 🧪 Test Scenario 5: Search Functionality

### Objective
Test destination-based search with various scenarios.

### Steps
1. **Login as Farmer 2**
2. **Test A: Search by Destination**
   - Enter `560001` (Bangalore)
   - Click "Search"
   - **Expected:** ✅ Shows all pools going to Bangalore

3. **Test B: Clear Search**
   - Click "Clear" button
   - **Expected:** ✅ Shows all available pools (within 500km)

4. **Test C: Invalid Pincode**
   - Enter `56000` (5 digits)
   - **Expected:** ✅ Search button disabled
   - Enter `560001` (6 digits)
   - **Expected:** ✅ Search button enabled

5. **Test D: Non-Existent Destination**
   - Enter `999999`
   - Click "Search"
   - **Expected:** ✅ "No pools available" message

### Verification
- [ ] Search filters correctly by destination
- [ ] Clear button works
- [ ] Input validation works
- [ ] Empty results handled gracefully

---

## 🧪 Test Scenario 6: Pool Capacity & Status Management (Space + Farmers)

### Objective
Test pool capacity limits and status changes.

### Steps
1. **Login as Farmer 1**
2. **Create Small Pool:**
   - Capacity: `2`
   - Cost: `5000`
   - Other details as needed
3. **Expected:** ✅ Pool created with status "Open"

4. **Login as Farmer 2**
5. **Join Pool:**
   - Search and join
   - **Expected:** ✅ Pool status changes to "Full" (2/2)

6. **Login as Farmer 3**
7. **Try to Join Full Pool:**
   - Search and try to join
   - **Expected:** ✅ Error: "Pool is full" or no join button

8. **Login as Farmer 1**
9. **View Pool:**
   - Check "My Pools"
   - **Expected:** ✅ Status shows "Full"

### Verification
- [ ] Pool status updates correctly
- [ ] Full pools cannot be joined
- [ ] Status visible in UI
- [ ] Capacity limits enforced

---

## 🧪 Test Scenario 6: Cost Calculation & Fair Share

### Objective
Verify Shapley value cost splitting works correctly.

### Steps
1. **Create Pool with Known Costs:**
   - Login as Farmer 1
   - Create pool: Haryana → Bangalore
   - Cost: `10000`
   - Capacity: `4`

2. **Join as Farmer 2** (MP)
   - Join the pool
   - Wait for optimization
   - **Check Cost Breakdown:**
     - **Expected:** ✅ Shows 2 entries
     - **Expected:** ✅ Each share > ₹0
     - **Expected:** ✅ Sum of shares = Total cost
     - **Expected:** ✅ Shares are different (not equal split)

3. **Join as Farmer 3** (Delhi)
   - Join the pool
   - Wait for optimization
   - **Check Cost Breakdown:**
     - **Expected:** ✅ Shows 3 entries
     - **Expected:** ✅ All shares > ₹0
     - **Expected:** ✅ Sum = Total cost
     - **Expected:** ✅ Shares reflect distance contribution

### Verification
- [ ] Cost breakdown is NOT empty
- [ ] All shares are > ₹0
- [ ] Sum of shares equals total cost
- [ ] Shares are fair (not equal, based on distance)
- [ ] Frontend displays correctly (not showing ₹0)

---

## 🧪 Test Scenario 8: Map Visualization & Route Display

### Objective
Test interactive map showing optimized routes.

### Steps
1. **Create Pool with 2+ Participants:**
   - Use pool from Scenario 1 or 2
   - Ensure it has 2+ farmers

2. **View Pool Details:**
   - Click on pool card
   - Scroll to map section

3. **Verify Map Elements:**
   - **Expected:** ✅ Green marker (S) - Start point
   - **Expected:** ✅ Blue markers (1, 2, 3...) - Pickup points
   - **Expected:** ✅ Red marker (E) - End point
   - **Expected:** ✅ Blue dashed line connecting all points
   - **Expected:** ✅ Map auto-zoomed to show entire route

4. **Test Map Interaction:**
   - Zoom in/out
   - Pan around
   - Click markers
   - **Expected:** ✅ Map is interactive
   - **Expected:** ✅ Markers show location info

### Verification
- [ ] Map loads correctly
- [ ] All waypoints marked
- [ ] Route line visible
- [ ] Map is interactive
- [ ] Auto-zoom works

---

## ✅ Complete Verification Checklist

After running all scenarios, verify:

### Core Functionality
- [ ] ✅ Pools can be created
- [ ] ✅ Search by destination works
- [ ] ✅ Cross-state pooling works
- [ ] ✅ Farmers can join pools
- [ ] ✅ Route optimization works
- [ ] ✅ Map visualization works

### Cost & Fair Share
- [ ] ✅ Cost breakdown is calculated
- [ ] ✅ All shares are > ₹0 (NOT ₹0)
- [ ] ✅ Sum of shares = Total cost
- [ ] ✅ Shares are fair (distance-based)
- [ ] ✅ Frontend displays correctly

### Edge Cases
- [ ] ✅ Full pools cannot be joined
- [ ] ✅ Cannot join own pool
- [ ] ✅ Search validation works
- [ ] ✅ Empty results handled
- [ ] ✅ Status updates correctly

---

## 🐛 Troubleshooting

### Issue: Cost shows ₹0
**Solution:**
1. Wait 2-3 seconds after joining for optimization
2. Refresh the page
3. Check backend logs for errors
4. Verify pool has 2+ participants

### Issue: Map not showing
**Solution:**
1. Check internet connection
2. Verify pool has optimized route
3. Check browser console for errors
4. Refresh page

### Issue: Search not finding pools
**Solution:**
1. Verify pool has correct `toPincode`
2. Check pool date is in future
3. Verify pool status is "Open"
4. Clear search and try again

### Issue: Route not optimizing
**Solution:**
1. Wait 2-3 seconds after joining
2. Refresh page
3. Check backend is running
4. Verify pool has 2+ participants

---

## 📊 Expected Results Summary

| Scenario | Key Verification |
|----------|------------------|
| **1. Cross-State** | Different origins → same destination works |
| **2. Multi-Participant** | 3+ farmers, route optimized, map shows all |
| **3. Local Pooling** | Same state, shorter routes, lower costs |
| **4. Search** | Filters by destination, clear works |
| **5. Capacity** | Full pools blocked, status updates |
| **6. Cost Calculation** | Fair shares > ₹0, sum = total |
| **7. Map** | All waypoints, route line, interactive |

---

## 🎯 Success Criteria

**System is working correctly if:**
- ✅ All 7 scenarios pass
- ✅ Cost breakdown shows proper values (NOT ₹0)
- ✅ Map displays optimized routes
- ✅ Search finds pools correctly
- ✅ Cross-state pooling works
- ✅ Fair share calculation is accurate

---

## 🚀 Quick Start Commands

```bash
# Create test accounts
cd BACK\ END && node create-test-farmers.js

# Test API directly
curl 'http://localhost:5001/api/pooling/nearby-optimized?pincode=452001&destinationPincode=560001' \
  -H 'Authorization: Bearer YOUR_TOKEN'

# Check pools in database
cd BACK\ END && node -e "
const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const Pool = mongoose.model('Pool', new mongoose.Schema({}, { strict: false }));
  const pools = await Pool.find({});
  console.log('Total pools:', pools.length);
  process.exit(0);
});
"
```

---

**Follow these scenarios in order. Each builds on the previous. If any step fails, check troubleshooting section.**

