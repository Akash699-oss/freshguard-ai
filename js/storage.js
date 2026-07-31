// FreshGuard AI - Global State and Shared Storage Utilities

// Initialize global config if not present
if (!localStorage.getItem('freshguard_config')) {
  localStorage.setItem('freshguard_config', JSON.stringify({
    ambientTemp: 25, // °C
    ambientHumidity: 60, // %
    alertThreshold: 2, // Days before expiry
  }));
}

// Initial/default grocery items list, dynamically dated relative to current time so they are active
const DEFAULT_GROCERIES = [
  {
    id: 'g1',
    name: 'Fresh Paneer (Cottage Cheese)',
    category: 'Dairy',
    quantity: '200g',
    price: 90,
    weight: 0.2, // in kg
    purchaseDate: getRelativeDateString(-1),
    expiryDate: getRelativeDateString(2),
    baseShelfLifeDays: 3,
    freshness: 66,
    status: 'Active',
    scanned: false
  },
  {
    id: 'g2',
    name: 'Spinach (Palak)',
    category: 'Vegetables',
    quantity: '1 bunch',
    price: 30,
    weight: 0.25,
    purchaseDate: getRelativeDateString(-2),
    expiryDate: getRelativeDateString(1),
    baseShelfLifeDays: 3,
    freshness: 33,
    status: 'Active',
    scanned: true
  },
  {
    id: 'g3',
    name: 'Organic Tomatoes',
    category: 'Vegetables',
    quantity: '4 pcs',
    price: 40,
    weight: 0.4,
    purchaseDate: getRelativeDateString(-1),
    expiryDate: getRelativeDateString(3),
    baseShelfLifeDays: 4,
    freshness: 75,
    status: 'Active',
    scanned: true
  },
  {
    id: 'g4',
    name: 'Cavendish Bananas',
    category: 'Fruits',
    quantity: '6 pcs',
    price: 60,
    weight: 0.6,
    purchaseDate: getRelativeDateString(-2),
    expiryDate: getRelativeDateString(4),
    baseShelfLifeDays: 6,
    freshness: 83,
    status: 'Active',
    scanned: true
  },
  {
    id: 'g5',
    name: 'Whole Wheat Bread',
    category: 'Bakery',
    quantity: '1 loaf',
    price: 50,
    weight: 0.45,
    purchaseDate: getRelativeDateString(0),
    expiryDate: getRelativeDateString(5),
    baseShelfLifeDays: 5,
    freshness: 100,
    status: 'Active',
    scanned: false
  },
  {
    id: 'g6',
    name: 'Fresh Cow Milk',
    category: 'Dairy',
    quantity: '1L',
    price: 66,
    weight: 1.0,
    purchaseDate: getRelativeDateString(0),
    expiryDate: getRelativeDateString(3),
    baseShelfLifeDays: 3,
    freshness: 100,
    status: 'Active',
    scanned: false
  }
];

// Helper to generate ISO date strings relative to today
function getRelativeDateString(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

// Load groceries from storage, fallback to defaults
function getGroceries() {
  const stored = localStorage.getItem('freshguard_groceries');
  if (!stored) {
    localStorage.setItem('freshguard_groceries', JSON.stringify(DEFAULT_GROCERIES));
    return DEFAULT_GROCERIES;
  }
  try {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) return parsed;
    throw new Error('Not an array');
  } catch (e) {
    console.error("Storage corrupt, resetting defaults:", e);
    localStorage.setItem('freshguard_groceries', JSON.stringify(DEFAULT_GROCERIES));
    return DEFAULT_GROCERIES;
  }
}

// Save groceries to storage
function saveGroceries(items) {
  localStorage.setItem('freshguard_groceries', JSON.stringify(items));
  // Dispatch custom storage update event for responsive pages
  window.dispatchEvent(new Event('storageUpdated'));
}

// Get config settings
function getConfig() {
  return JSON.parse(localStorage.getItem('freshguard_config'));
}

// Save config settings
function saveConfig(config) {
  localStorage.setItem('freshguard_config', JSON.stringify(config));
  window.dispatchEvent(new Event('configUpdated'));
  recalculateAllFreshness();
}

// Calculate freshness dynamic decay based on purchase date, expiry date, ambient temperature & humidity
function calculateDynamicFreshness(item, config) {
  if (item.status !== 'Active') return item.freshness;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const purchase = new Date(item.purchaseDate);
  purchase.setHours(0, 0, 0, 0);

  const expiry = new Date(item.expiryDate);
  expiry.setHours(0, 0, 0, 0);

  const totalShelfLife = Math.max(1, Math.round((expiry - purchase) / (1000 * 60 * 60 * 24)));
  const daysElapsed = Math.max(0, Math.round((today - purchase) / (1000 * 60 * 60 * 24)));

  if (daysElapsed >= totalShelfLife) return 0;

  // Shelf-life degradation factors
  const baseTemp = 25; // standard base temperature
  const tempDiff = Math.max(0, config.ambientTemp - baseTemp);
  
  // Acceleration factor: shelf life degrades 8% faster per degree Celsius above 25°C
  const tempAcceleration = 1 + (tempDiff * 0.08);

  // Humidity acceleration factor: high humidity causes faster rot for bakery/veg, dry causes wilt
  const humidityDiff = Math.abs(config.ambientHumidity - 60);
  const humidityAcceleration = 1 + (humidityDiff * 0.005);

  const totalAcceleration = tempAcceleration * humidityAcceleration;
  const effectiveDaysElapsed = daysElapsed * totalAcceleration;

  const freshnessFraction = Math.max(0, 1 - (effectiveDaysElapsed / totalShelfLife));
  return Math.round(freshnessFraction * 100);
}

// Recalculate freshness scores for active items based on current settings
function recalculateAllFreshness() {
  const items = getGroceries();
  const config = getConfig();
  const updatedItems = items.map(item => {
    if (item.status === 'Active') {
      item.freshness = calculateDynamicFreshness(item, config);
    }
    return item;
  });
  saveGroceries(updatedItems);
}

// Insert new grocery item
function addGrocery(item) {
  const items = getGroceries();
  const newItem = {
    id: 'g_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
    name: item.name,
    category: item.category || 'Others',
    quantity: item.quantity || '1 unit',
    price: parseFloat(item.price) || 0,
    weight: parseFloat(item.weight) || 0.1,
    purchaseDate: item.purchaseDate || getRelativeDateString(0),
    expiryDate: item.expiryDate || getRelativeDateString(5),
    baseShelfLifeDays: item.baseShelfLifeDays || 5,
    freshness: 100,
    status: 'Active',
    scanned: item.scanned || false
  };
  
  // Dynamic initial freshness estimation
  const config = getConfig();
  newItem.freshness = calculateDynamicFreshness(newItem, config);
  
  items.unshift(newItem);
  saveGroceries(items);
  showToast(`Added "${newItem.name}" to inventory!`, 'success');
  return newItem;
}

// Update specific grocery item
function updateGrocery(id, updatedFields) {
  const items = getGroceries();
  const idx = items.findIndex(i => i.id === id);
  if (idx !== -1) {
    items[idx] = { ...items[idx], ...updatedFields };
    // Recalculate dynamic freshness if dates changed
    if (updatedFields.purchaseDate || updatedFields.expiryDate) {
      items[idx].freshness = calculateDynamicFreshness(items[idx], getConfig());
    }
    saveGroceries(items);
    return items[idx];
  }
  return null;
}

// Delete item completely
function deleteGrocery(id) {
  const items = getGroceries();
  const filtered = items.filter(i => i.id !== id);
  saveGroceries(filtered);
}

// Mark an item as Consumed (Success!) or Disposed (Wasted)
function changeGroceryStatus(id, newStatus) {
  const items = getGroceries();
  const idx = items.findIndex(i => i.id === id);
  if (idx !== -1) {
    const item = items[idx];
    item.status = newStatus;
    saveGroceries(items);
    
    if (newStatus === 'Consumed') {
      showToast(`Marked "${item.name}" as consumed. Great job avoiding waste!`, 'success');
    } else if (newStatus === 'Disposed') {
      showToast(`Marked "${item.name}" as discarded. Let's aim to minimize this.`, 'warning');
    }
  }
}

// Calculate comprehensive dashboard metrics
function getMetrics() {
  const items = getGroceries();
  
  let totalActive = 0;
  let totalConsumedValue = 0;
  let totalWastedValue = 0;
  let totalWeightSaved = 0; // in kg
  let totalWeightWasted = 0; // in kg

  // Seed metrics base for simulated savings history
  let initialSavedValue = 1840;
  let initialWastedValue = 420;
  let initialCarbonOffset = 18.2; // kg of CO2 offset

  items.forEach(item => {
    if (item.status === 'Active') {
      totalActive++;
    } else if (item.status === 'Consumed') {
      totalConsumedValue += item.price;
      totalWeightSaved += item.weight;
    } else if (item.status === 'Disposed') {
      totalWastedValue += item.price;
      totalWeightWasted += item.weight;
    }
  });

  const cumulativeSavedValue = initialSavedValue + totalConsumedValue;
  const cumulativeWastedValue = initialWastedValue + totalWastedValue;
  // CO2 avoidance: ~1.9 kg of CO2 offset per 1 kg of food saved (standard index)
  const cumulativeCarbonOffset = parseFloat((initialCarbonOffset + (totalWeightSaved * 1.9)).toFixed(2));
  
  // Calculate category distribution of active items
  const categoryDist = {};
  items.filter(i => i.status === 'Active').forEach(item => {
    categoryDist[item.category] = (categoryDist[item.category] || 0) + 1;
  });

  // Calculate items expiring within the critical threshold (default 2 days)
  const expiringSoonCount = items.filter(item => {
    if (item.status !== 'Active') return false;
    const daysLeft = getDaysRemaining(item.expiryDate);
    return daysLeft >= 0 && daysLeft <= getConfig().alertThreshold;
  }).length;

  return {
    activeCount: totalActive,
    expiringSoonCount,
    moneySaved: cumulativeSavedValue,
    moneyWasted: cumulativeWastedValue,
    carbonOffset: cumulativeCarbonOffset,
    weightSaved: totalWeightSaved,
    categoryDist
  };
}

// Helper to count remaining days to expiry date
function getDaysRemaining(expiryDateStr) {
  const today = new Date();
  today.setHours(0,0,0,0);
  const expiry = new Date(expiryDateStr);
  expiry.setHours(0,0,0,0);
  const diffTime = expiry - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Toast notification injector
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Custom Icon based on type
  let iconSVG = '';
  if (type === 'success') {
    iconSVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
  } else if (type === 'warning') {
    iconSVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
  } else if (type === 'danger') {
    iconSVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  } else {
    iconSVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.innerHTML = `
    ${iconSVG}
    <div style="font-size: 0.9rem; font-weight: 500;">${message}</div>
  `;
  container.appendChild(toast);

  // Auto remove toast
  setTimeout(() => {
    toast.style.animation = 'toast-in 0.3s reverse forwards';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

// Initial calculation call on page load to set up current freshness states
recalculateAllFreshness();
