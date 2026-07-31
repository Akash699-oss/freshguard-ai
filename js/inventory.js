// FreshGuard AI - Pantry Inventory Controller

document.addEventListener('DOMContentLoaded', () => {
  const inventoryListContainer = document.getElementById('inventory-list-container');
  
  // Search & Filter elements
  const searchInput = document.getElementById('search-input');
  const filterCategory = document.getElementById('filter-category');
  const filterStatus = document.getElementById('filter-status');
  const sortSelect = document.getElementById('sort-select');
  
  // Modal elements
  const editModal = document.getElementById('edit-modal');
  const modalForm = document.getElementById('modal-form');
  const modalTitle = document.getElementById('modal-title');
  const editItemId = document.getElementById('edit-item-id');
  const btnAddManual = document.getElementById('btn-add-manual');
  const btnModalClose = document.getElementById('btn-modal-close');

  // Input fields in Modal
  const inputName = document.getElementById('edit-name');
  const inputCategory = document.getElementById('edit-category');
  const inputQuantity = document.getElementById('edit-quantity');
  const inputPrice = document.getElementById('edit-price');
  const inputWeight = document.getElementById('edit-weight');
  const inputPurchaseDate = document.getElementById('edit-purchase-date');
  const inputExpiryDate = document.getElementById('edit-expiry-date');

  // Load and render items
  function renderInventory() {
    inventoryListContainer.innerHTML = '';
    const items = getGroceries();
    
    // Apply filters
    const query = searchInput.value.toLowerCase().trim();
    const catFilter = filterCategory.value;
    const statusFilter = filterStatus.value;
    const sortBy = sortSelect.value;

    let filteredItems = items.filter(item => {
      // Name Search match
      const nameMatch = item.name.toLowerCase().includes(query);
      
      // Category match
      const catMatch = catFilter === 'All' || item.category === catFilter;
      
      // Status match
      const statusMatch = statusFilter === 'All' || item.status === statusFilter;

      return nameMatch && catMatch && statusMatch;
    });

    // Apply Sorting
    filteredItems.sort((a, b) => {
      if (sortBy === 'expiry-asc') {
        return getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate);
      } else if (sortBy === 'freshness-desc') {
        return b.freshness - a.freshness;
      } else if (sortBy === 'purchase-desc') {
        return new Date(b.purchaseDate) - new Date(a.purchaseDate);
      } else if (sortBy === 'name-asc') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    if (filteredItems.length === 0) {
      inventoryListContainer.innerHTML = `
        <div class="glass-panel" style="grid-column: 1 / -1; text-align: center; color: var(--text-secondary); padding: 3rem 1rem;">
          <div style="font-size: 2.5rem; margin-bottom: 1rem;">🔍</div>
          <h3>No items found</h3>
          <p style="font-size: 0.9rem; margin-top: 0.25rem;">Try adjusting your filters, searching for a different keyword, or adding a new item manually.</p>
        </div>
      `;
      return;
    }

    filteredItems.forEach(item => {
      const daysRemaining = getDaysRemaining(item.expiryDate);
      const isOverdue = daysRemaining < 0;

      // Determine card sub-styling
      let freshnessClass = 'fresh';
      if (item.freshness < 30) freshnessClass = 'spoiled';
      else if (item.freshness < 70) freshnessClass = 'expiring';

      const card = document.createElement('div');
      card.className = `glass-panel grocery-card ${freshnessClass}`;
      
      // Emoji based on category
      let emoji = '📦';
      if (item.category === 'Dairy') emoji = '🥛';
      else if (item.category === 'Vegetables') emoji = '🥬';
      else if (item.category === 'Fruits') emoji = '🍎';
      else if (item.category === 'Bakery') emoji = '🍞';
      else if (item.category === 'Meat') emoji = '🥩';

      // Build card content
      card.innerHTML = `
        <div class="grocery-card-header" style="display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 1rem;">
          <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
            <h3 style="font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; gap: 0.5rem;">
              <span>${emoji}</span>
              <span>${item.name}</span>
            </h3>
            <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">
              ${item.quantity}
            </span>
          </div>
          <span style="font-size: 0.8rem; color: var(--text-secondary);">
            ${item.category}
          </span>
        </div>

        <!-- Freshness Progress Indicator & Days Left Badge -->
        <div class="freshness-tracker" style="margin-bottom: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.8rem;">
              <span>Freshness:</span>
              <span style="color: ${item.freshness > 60 ? 'var(--primary)' : item.freshness >= 30 ? 'var(--warning)' : 'var(--danger)'}; font-weight: 700;">
                ${item.freshness}%
              </span>
            </div>
            <span class="badge ${item.freshness > 60 ? 'badge-primary' : item.freshness >= 30 ? 'badge-warning' : 'badge-danger'}" style="font-size: 0.75rem; font-weight: 700; padding: 2px 8px;">
              ${item.status === 'Active' ? (isOverdue ? 'Expired' : `${daysRemaining}d left`) : item.status}
            </span>
          </div>
          <div class="freshness-bar-bg" style="height: 6px; background: rgba(255, 255, 255, 0.05); border-radius: 99px; overflow: hidden; width: 100%;">
            <div class="freshness-bar-fill" style="width: ${item.freshness}%; height: 100%; border-radius: 99px; background: ${item.freshness > 60 ? 'var(--primary)' : item.freshness >= 30 ? 'var(--warning)' : 'var(--danger)'}; box-shadow: 0 0 8px ${item.freshness > 60 ? 'var(--primary-glow)' : item.freshness >= 30 ? 'var(--warning-glow)' : 'var(--danger-glow)'};"></div>
          </div>
        </div>

        <div class="grocery-card-actions" style="display: flex; gap: 0.5rem; width: 100%; border-top: 1px solid var(--border-color); padding-top: 0.75rem;">
          ${item.status === 'Active' ? `
            <button class="btn btn-outline btn-sm action-consume-btn" style="flex: 1; padding: 0.4rem; color:var(--primary); border-color:rgba(16,185,129,0.25);" title="Mark Consumed">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              Consume
            </button>
            <button class="btn btn-outline btn-sm action-waste-btn" style="flex: 1; padding: 0.4rem; color:var(--warning); border-color:rgba(245,158,11,0.25);" title="Mark Discarded">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              Waste
            </button>
          ` : ''}
          <button class="btn btn-secondary btn-sm action-edit-btn" style="${item.status === 'Active' ? 'margin-left: auto;' : 'width: 100%;'}" title="Edit details">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn btn-secondary btn-sm action-delete-btn" style="color:var(--danger); border-color:rgba(239,68,68,0.2);" title="Remove Permanently">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
          </button>
        </div>
      `;

      // Bind Action Button Events dynamically
      if (item.status === 'Active') {
        card.querySelector('.action-consume-btn').addEventListener('click', () => {
          changeGroceryStatus(item.id, 'Consumed');
        });
        card.querySelector('.action-waste-btn').addEventListener('click', () => {
          changeGroceryStatus(item.id, 'Disposed');
        });
      }

      card.querySelector('.action-edit-btn').addEventListener('click', () => {
        openEditModal(item);
      });

      card.querySelector('.action-delete-btn').addEventListener('click', () => {
        if (confirm(`Are you sure you want to permanently delete "${item.name}"?`)) {
          deleteGrocery(item.id);
          showToast(`Deleted "${item.name}" from library.`, 'danger');
        }
      });

      inventoryListContainer.appendChild(card);
    });
  }

  // Filter listener events
  searchInput.addEventListener('input', renderInventory);
  filterCategory.addEventListener('change', renderInventory);
  filterStatus.addEventListener('change', renderInventory);
  sortSelect.addEventListener('change', renderInventory);

  // Reset expiry input UI styles back to calculated state
  function resetExpiryFieldState() {
    inputExpiryDate.setAttribute('readonly', 'readonly');
    inputExpiryDate.style.background = 'rgba(255, 255, 255, 0.03)';
    inputExpiryDate.style.cursor = 'not-allowed';
    inputExpiryDate.style.borderColor = 'rgba(255, 255, 255, 0.08)';
    inputExpiryDate.style.color = 'var(--text-secondary)';
    
    // Clear badge
    const badge = document.getElementById('modal-expiry-source-badge');
    if (badge) badge.innerHTML = '';
  }

  // Override click handler
  const btnOverrideExpiry = document.getElementById('btn-override-expiry');
  if (btnOverrideExpiry) {
    btnOverrideExpiry.addEventListener('click', () => {
      inputExpiryDate.removeAttribute('readonly');
      inputExpiryDate.style.background = 'rgba(255, 255, 255, 0.05)';
      inputExpiryDate.style.cursor = 'default';
      inputExpiryDate.style.borderColor = 'var(--border-color-hover)';
      inputExpiryDate.style.color = 'var(--text-primary)';
      showToast('Manual expiry date override enabled', 'info');
      inputExpiryDate.focus();
    });
  }

  // Automatically estimate expiry date from backend API
  inputName.addEventListener('change', () => {
    const foodName = inputName.value.trim();
    const purchaseDate = inputPurchaseDate.value;
    
    if (!foodName || !purchaseDate) return;
    
    inputExpiryDate.style.borderColor = 'var(--info)';
    
    fetch('/inventory/estimate-expiry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        food_name: foodName,
        purchase_date: purchaseDate
      })
    })
    .then(res => {
      if (!res.ok) throw new Error('Failed to estimate expiry');
      return res.json();
    })
    .then(data => {
      inputExpiryDate.value = data.estimated_expiry_date;
      
      // Render source badge next to label
      const badge = document.getElementById('modal-expiry-source-badge');
      if (badge) {
        if (data.source === 'lookup') {
          badge.innerHTML = `<span style="font-size:0.7rem; font-weight:700; background:rgba(16,185,129,0.15); color:var(--primary); padding:2px 8px; border-radius:99px; border:1px solid rgba(16,185,129,0.25);">📋 Database</span>`;
        } else {
          badge.innerHTML = `<span style="font-size:0.7rem; font-weight:700; background:rgba(139,92,246,0.15); color:#a78bfa; padding:2px 8px; border-radius:99px; border:1px solid rgba(139,92,246,0.25);">✨ AI Estimated</span>`;
        }
      }
      
      // Update tooltip helper text dynamically if needed
      const tooltip = document.querySelector('.tooltip-trigger');
      if (tooltip && inputCategory.value) {
        tooltip.setAttribute('title', `Estimated based on average shelf life for ${inputCategory.value.toLowerCase()} items.`);
      }

      showToast(`Expiry estimated via ${data.source === 'lookup' ? 'database lookup' : 'Claude AI'}`, 'success');
    })
    .catch(err => {
      console.error("Backend estimation error, using 5-day fallback:", err);
      const fallbackDate = new Date(purchaseDate);
      fallbackDate.setDate(fallbackDate.getDate() + 5);
      inputExpiryDate.value = fallbackDate.toISOString().split('T')[0];
    })
    .finally(() => {
      inputExpiryDate.style.borderColor = 'rgba(255, 255, 255, 0.08)';
    });
  });

  inputPurchaseDate.addEventListener('change', () => {
    if (inputName.value.trim()) {
      inputName.dispatchEvent(new Event('change'));
    }
  });

  // Modal Open for Add Manual
  btnAddManual.addEventListener('click', () => {
    modalTitle.textContent = 'Add Grocery Item';
    editItemId.value = '';
    modalForm.reset();
    resetExpiryFieldState();
    
    // Autofill default dates (today & default fetch)
    const today = new Date();
    inputPurchaseDate.value = today.toISOString().split('T')[0];
    
    // Run an initial estimation if name has any text
    if (inputName.value.trim()) {
      inputName.dispatchEvent(new Event('change'));
    } else {
      // Default placeholder until name typed
      const defaultExp = new Date();
      defaultExp.setDate(today.getDate() + 5);
      inputExpiryDate.value = defaultExp.toISOString().split('T')[0];
    }
    
    editModal.classList.add('open');
  });

  // Modal Open for Edit
  function openEditModal(item) {
    modalTitle.textContent = 'Edit Grocery Item';
    editItemId.value = item.id;
    resetExpiryFieldState();
    
    inputName.value = item.name;
    inputCategory.value = item.category;
    inputQuantity.value = item.quantity;
    inputPrice.value = item.price;
    inputWeight.value = item.weight;
    inputPurchaseDate.value = item.purchaseDate;
    inputExpiryDate.value = item.expiryDate;
    
    editModal.classList.add('open');
  }

  // Modal Close
  btnModalClose.addEventListener('click', () => {
    editModal.classList.remove('open');
  });

  // Close modal when clicking on backdrop
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) {
      editModal.classList.remove('open');
    }
  });

  // Handle Form Submission
  modalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const id = editItemId.value;
    const name = inputName.value;
    const category = inputCategory.value;
    const quantity = inputQuantity.value;
    const price = parseFloat(inputPrice.value);
    const weight = parseFloat(inputWeight.value);
    const purchaseDate = inputPurchaseDate.value;
    const expiryDate = inputExpiryDate.value;

    const purchase = new Date(purchaseDate);
    const expiry = new Date(expiryDate);
    const baseShelfLifeDays = Math.max(1, Math.round((expiry - purchase) / (1000 * 60 * 60 * 24)));

    if (id) {
      // Edit existing
      updateGrocery(id, {
        name,
        category,
        quantity,
        price,
        weight,
        purchaseDate,
        expiryDate,
        baseShelfLifeDays
      });
      showToast(`Updated "${name}" details!`, 'success');
    } else {
      // Insert new
      addGrocery({
        name,
        category,
        quantity,
        price,
        weight,
        purchaseDate,
        expiryDate,
        baseShelfLifeDays
      });
    }

    editModal.classList.remove('open');
  });

  // Render list initially
  renderInventory();

  // Re-draw when storage state modifies
  window.addEventListener('storageUpdated', renderInventory);
});
