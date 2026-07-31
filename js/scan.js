// FreshGuard AI - Camera & OCR Scanner Controller

document.addEventListener('DOMContentLoaded', () => {
  const video = document.getElementById('scanner-video');
  const fallbackImg = document.getElementById('scanner-fallback-img');
  const hudOverlay = document.getElementById('hud-overlay');
  const scanPrompt = document.getElementById('scan-prompt');
  
  const btnSnap = document.getElementById('btn-snap');
  const btnUploadReceipt = document.getElementById('btn-upload-receipt');
  const filePicker = document.getElementById('file-picker');
  
  const scanWelcomeBox = document.getElementById('scan-welcome-box');
  const scanLoader = document.getElementById('scan-loader');
  const scanForm = document.getElementById('scan-form');
  const bulkOcrPanel = document.getElementById('bulk-ocr-panel');
  const bulkItemsList = document.getElementById('bulk-items-list');
  const btnAddBulk = document.getElementById('btn-add-bulk');
  
  // Simulated database of single scans
  const SCAN_LIBRARY = [
    { name: 'Organic Roma Tomatoes', category: 'Vegetables', quantity: '4 pcs', price: 45, weight: 0.4, freshness: 85, shelfLifeDays: 3, boundingBox: { top: '35%', left: '35%', width: '30%', height: '30%' } },
    { name: 'Yellow Cavendish Bananas', category: 'Fruits', quantity: '6 pcs', price: 55, weight: 0.65, freshness: 75, shelfLifeDays: 4, boundingBox: { top: '30%', left: '25%', width: '50%', height: '40%' } },
    { name: 'Premium Paneer Block', category: 'Dairy', quantity: '200g', price: 90, weight: 0.2, freshness: 90, shelfLifeDays: 2, boundingBox: { top: '40%', left: '40%', width: '25%', height: '25%' } },
    { name: 'Whole Wheat Bread', category: 'Bakery', quantity: '1 loaf', price: 50, weight: 0.4, freshness: 95, shelfLifeDays: 5, boundingBox: { top: '25%', left: '30%', width: '40%', height: '50%' } },
    { name: 'Fresh Bell Peppers (Capsicum)', category: 'Vegetables', quantity: '3 pcs', price: 70, weight: 0.35, freshness: 80, shelfLifeDays: 5, boundingBox: { top: '30%', left: '35%', width: '35%', height: '35%' } }
  ];

  // Try to start live camera
  let streamActive = false;
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    .then(stream => {
      video.srcObject = stream;
      video.style.display = 'block';
      fallbackImg.style.display = 'none';
      scanPrompt.innerHTML = '✓ Live AI Camera Engine Active. Fit item in frame.';
      streamActive = true;
    })
    .catch(err => {
      console.log("Webcam error fallback active:", err);
      video.style.display = 'none';
      fallbackImg.style.display = 'block';
      scanPrompt.innerHTML = '⚠️ Live Camera Unavailable. Running Photo upload fallback mode.';
    });

  // Simulated Camera Snap
  btnSnap.addEventListener('click', () => {
    // 1. Enter loading state
    clearOverlays();
    scanWelcomeBox.style.display = 'none';
    scanForm.style.display = 'none';
    bulkOcrPanel.style.display = 'none';
    scanLoader.style.display = 'flex';

    // 2. Perform 1.5s simulated computer vision inspection
    setTimeout(() => {
      scanLoader.style.display = 'none';
      
      // Select a random grocery item from library
      const itemData = SCAN_LIBRARY[Math.floor(Math.random() * SCAN_LIBRARY.length)];
      
      // Populate single item form
      document.getElementById('item-name').value = itemData.name;
      document.getElementById('item-category').value = itemData.category;
      document.getElementById('item-quantity').value = itemData.quantity;
      document.getElementById('item-price').value = itemData.price;
      document.getElementById('item-weight').value = '';
      
      // Fetch dynamic estimation from backend server
      const todayStr = new Date().toISOString().split('T')[0];
      fetch('/inventory/estimate-expiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          food_name: itemData.name,
          purchase_date: todayStr
        })
      })
      .then(res => {
        if (!res.ok) throw new Error('API error');
        return res.json();
      })
      .then(apiData => {
        document.getElementById('item-expiry').value = apiData.estimated_expiry_date;
        showToast(`AI calculated expiry via ${apiData.source === 'lookup' ? 'database lookup' : 'Claude API'}!`, 'success');
      })
      .catch(err => {
        console.error("Estimation failed, using local fallback:", err);
        const fallbackExp = new Date();
        fallbackExp.setDate(fallbackExp.getDate() + itemData.shelfLifeDays);
        document.getElementById('item-expiry').value = fallbackExp.toISOString().split('T')[0];
      });

      // Update Ripeness indicator text & progress bar width
      document.getElementById('scan-freshness-pct').textContent = `${itemData.freshness}% (${getFreshnessText(itemData.freshness)})`;
      const freshBar = document.getElementById('scan-freshness-bar');
      freshBar.className = `freshness-bar-fill ${getFreshnessClass(itemData.freshness)}`;
      freshBar.style.width = `${itemData.freshness}%`;
      
      document.getElementById('scan-confidence-badge').textContent = `${Math.floor(Math.random() * 8) + 89}% CV Confidence`;

      // Show form
      scanForm.style.display = 'flex';

      // 3. Inject simulated bounding box overlay over the view
      createSimulatedBoundingBox(itemData);

      showToast(`AI Identified: "${itemData.name}"!`, 'info');
    }, 1500);
  });

  // Helper to determine status descriptor
  function getFreshnessText(pct) {
    if (pct >= 80) return 'Fresh & Crispy';
    if (pct >= 40) return 'Ripe - Use Soon';
    return 'Overripe - Spoilage Risk';
  }

  function getFreshnessClass(pct) {
    if (pct >= 70) return 'fresh';
    if (pct >= 30) return 'expiring';
    return 'spoiled';
  }

  // Draw simulated bounding box on scanner screen
  function createSimulatedBoundingBox(item) {
    const parent = document.getElementById('scanner-view');
    const bb = document.createElement('div');
    bb.className = 'detected-bb';
    bb.style.top = item.boundingBox.top;
    bb.style.left = item.boundingBox.left;
    bb.style.width = item.boundingBox.width;
    bb.style.height = item.boundingBox.height;
    bb.innerHTML = `
      <div style="font-size:0.7rem; color:var(--info); font-weight:700;">CLASSIFYING...</div>
      <div>${item.name.split(' ')[1] || item.name}</div>
    `;
    parent.appendChild(bb);
  }

  function clearOverlays() {
    const bbs = document.querySelectorAll('.detected-bb');
    bbs.forEach(b => b.remove());
  }

  // Trigger file selection when clicking receipt upload
  btnUploadReceipt.addEventListener('click', () => {
    filePicker.click();
  });

  // Handle file select simulation
  filePicker.addEventListener('change', (e) => {
    if (e.target.files.length === 0) return;

    // 1. Enter loading state
    clearOverlays();
    scanWelcomeBox.style.display = 'none';
    scanForm.style.display = 'none';
    bulkOcrPanel.style.display = 'none';
    scanLoader.style.display = 'flex';
    
    // Fallback receipt image preview swap to visual scan simulation
    video.style.display = 'none';
    fallbackImg.style.display = 'block';
    fallbackImg.src = 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?q=80&w=800&auto=format&fit=crop'; // receipt/desk visual
    scanPrompt.innerHTML = 'Analyzing Receipt Text (OCR)...';

    // 2. Perform 1.8s receipt OCR simulation
    setTimeout(() => {
      scanLoader.style.display = 'none';
      bulkOcrPanel.style.display = 'flex';
      
      const bulkItems = [
        { name: 'Red Gala Apples', category: 'Fruits', quantity: '1 kg', price: 160, weight: 1.0, baseShelfLifeDays: 8 },
        { name: 'Milky Mist Paneer Pack', category: 'Dairy', quantity: '200g', price: 90, weight: 0.2, baseShelfLifeDays: 2 },
        { name: 'Fresh Button Mushrooms', category: 'Vegetables', quantity: '1 packet', price: 60, weight: 0.25, baseShelfLifeDays: 3 }
      ];

      bulkItemsList.innerHTML = '';
      
      bulkItems.forEach((item, idx) => {
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + item.baseShelfLifeDays);
        const expStr = expiry.toISOString().split('T')[0];

        const row = document.createElement('div');
        row.className = 'ingredient-checklist-item';
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        
        row.innerHTML = `
          <div style="display:flex; gap:0.75rem; align-items:center;">
            <div style="font-size:1.3rem;">📋</div>
            <div>
              <div style="font-weight:600; font-size:0.95rem;">${item.name}</div>
              <div style="font-size:0.8rem; color:var(--text-secondary);">
                Qty: ${item.quantity} • Est: ${item.baseShelfLifeDays} days shelf life
              </div>
            </div>
          </div>
          <div style="font-size: 0.9rem; font-weight:700; color: var(--primary);">₹${item.price}</div>
        `;
        
        // Embed the actual data in row datasets
        row.setAttribute('data-name', item.name);
        row.setAttribute('data-category', item.category);
        row.setAttribute('data-quantity', item.quantity);
        row.setAttribute('data-price', item.price);
        row.setAttribute('data-weight', item.weight);
        row.setAttribute('data-expiry', expStr);
        row.setAttribute('data-base-days', item.baseShelfLifeDays);
        
        bulkItemsList.appendChild(row);
      });
      
      showToast('Receipt parsed successfully!', 'success');
    }, 1800);
  });

  // Single Item Add Form submission
  scanForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('item-name').value;
    const category = document.getElementById('item-category').value;
    const quantity = document.getElementById('item-quantity').value;
    const price = parseFloat(document.getElementById('item-price').value);
    const weight = parseFloat(document.getElementById('item-weight').value);
    const expiry = document.getElementById('item-expiry').value;

    const expiryDate = new Date(expiry);
    const purchaseDate = new Date();
    const shelfLifeDays = Math.max(1, Math.round((expiryDate - purchaseDate) / (1000 * 60 * 60 * 24)));

    addGrocery({
      name,
      category,
      quantity,
      price,
      weight,
      expiryDate: expiry,
      purchaseDate: purchaseDate.toISOString().split('T')[0],
      baseShelfLifeDays: shelfLifeDays,
      scanned: true
    });

    // Reset page view
    scanForm.style.display = 'none';
    clearOverlays();
    scanWelcomeBox.style.display = 'block';
    
    // Reset scanner camera
    if (streamActive) {
      video.style.display = 'block';
      fallbackImg.style.display = 'none';
      scanPrompt.innerHTML = '✓ Live AI Camera Engine Active. Fit item in frame.';
    }
  });

  // Bulk Items save triggers
  btnAddBulk.addEventListener('click', () => {
    const rows = bulkItemsList.querySelectorAll('.ingredient-checklist-item');
    let addedCount = 0;
    
    rows.forEach(row => {
      addGrocery({
        name: row.getAttribute('data-name') || '',
        category: row.getAttribute('data-category') || 'Others',
        quantity: row.getAttribute('data-quantity') || '1 unit',
        price: parseFloat(row.getAttribute('data-price')) || 0,
        weight: parseFloat(row.getAttribute('data-weight')) || 0.1,
        expiryDate: row.getAttribute('data-expiry') || '',
        purchaseDate: new Date().toISOString().split('T')[0],
        baseShelfLifeDays: parseInt(row.getAttribute('data-base-days')) || 5,
        scanned: true
      });
      addedCount++;
    });

    showToast(`Successfully added ${addedCount} items in bulk!`, 'success');
    
    // Redirect to inventory view
    setTimeout(() => {
      window.location.href = 'inventory.html';
    }, 800);
  });
});
