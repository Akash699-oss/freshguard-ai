// FreshGuard AI - Dashboard Controller

document.addEventListener('DOMContentLoaded', () => {
  // Bind inputs
  const tempSlider = document.getElementById('temp-slider');
  const tempVal = document.getElementById('temp-val');
  const humiditySlider = document.getElementById('humidity-slider');
  const humidityVal = document.getElementById('humidity-val');
  const ambientAlert = document.getElementById('ambient-alert');

  // Load config
  const config = getConfig();
  tempSlider.value = config.ambientTemp;
  tempVal.textContent = `${config.ambientTemp}°C`;
  humiditySlider.value = config.ambientHumidity;
  humidityVal.textContent = `${config.ambientHumidity}%`;
  document.getElementById('alert-threshold-text').textContent = config.alertThreshold;

  // Listen to slider shifts
  tempSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    tempVal.textContent = `${val}°C`;
    updateConfigDebounced();
  });

  humiditySlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    humidityVal.textContent = `${val}%`;
    updateConfigDebounced();
  });

  // Debounce saving config to avoid excessive rendering cycles during drag
  let saveTimeout;
  function updateConfigDebounced() {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      saveConfig({
        ambientTemp: parseInt(tempSlider.value),
        ambientHumidity: parseInt(humiditySlider.value),
        alertThreshold: config.alertThreshold
      });
    }, 150);
  }

  let isFirstLoad = true;

  // Simple RequestAnimationFrame count-up utility
  function animateValue(id, start, end, duration, prefix = '', suffix = '') {
    const obj = document.getElementById(id);
    if (!obj) return;
    
    const range = end - start;
    let startTime = null;
    
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      let currentValue = start + progress * range;
      
      if (end % 1 !== 0) {
        currentValue = currentValue.toFixed(2);
      } else {
        currentValue = Math.floor(currentValue);
      }
      
      obj.textContent = `${prefix}${currentValue}${suffix}`;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  // Update UI stats, timeline and charts
  function renderDashboard() {
    const metrics = getMetrics();
    const currentConfig = getConfig();

    // Render basic metrics text with count-up animation on first load
    if (isFirstLoad) {
      animateValue('metric-saved', 0, metrics.moneySaved, 1200, '₹');
      animateValue('metric-co2', 0, metrics.carbonOffset, 1200, '', ' kg');
      animateValue('metric-active', 0, metrics.activeCount, 1200, '', ' items');
      isFirstLoad = false;
    } else {
      document.getElementById('metric-saved').textContent = `₹${metrics.moneySaved}`;
      document.getElementById('metric-co2').textContent = `${metrics.carbonOffset} kg`;
      document.getElementById('metric-active').textContent = `${metrics.activeCount} items`;
    }

    // Render Weather Alert Banner under header
    const temp = currentConfig.ambientTemp;
    const hum = currentConfig.ambientHumidity;
    const weatherBanner = document.getElementById('weather-alert-banner');
    if (weatherBanner) {
      if (temp > 30) {
        weatherBanner.style.display = 'flex';
        weatherBanner.style.borderColor = 'rgba(239, 68, 68, 0.35)';
        weatherBanner.style.background = 'rgba(239, 68, 68, 0.08)';
        weatherBanner.style.color = 'var(--danger)';
        weatherBanner.innerHTML = `<span>🌡️ <strong>${temp}°C today:</strong> Spoilage risk is significantly increased. Store dairy, meat, and leafy greens refrigerated immediately!</span>`;
      } else if (hum > 75) {
        weatherBanner.style.display = 'flex';
        weatherBanner.style.borderColor = 'rgba(245, 158, 11, 0.35)';
        weatherBanner.style.background = 'rgba(245, 158, 11, 0.08)';
        weatherBanner.style.color = 'var(--warning)';
        weatherBanner.innerHTML = `<span>🌧️ <strong>High Humidity Alert (${hum}%):</strong> Mould and dampness risk is high. Keep bread, dry grains, and bakery products sealed.</span>`;
      } else {
        weatherBanner.style.display = 'flex';
        weatherBanner.style.borderColor = 'rgba(16, 185, 129, 0.25)';
        weatherBanner.style.background = 'rgba(16, 185, 129, 0.05)';
        weatherBanner.style.color = 'var(--primary)';
        weatherBanner.innerHTML = `<span>✓ <strong>Optimal Conditions:</strong> Ambient kitchen environment is standard. Food decay running at base rates.</span>`;
      }
    }

    // Render Climate Alert Box based on values
    if (temp > 30) {
      ambientAlert.style.display = 'block';
      ambientAlert.className = 'ambient-alert-panel warning-mode';
      ambientAlert.style.background = 'var(--warning-glow)';
      ambientAlert.style.border = '1px solid rgba(245, 158, 11, 0.3)';
      ambientAlert.style.color = 'var(--warning)';
      ambientAlert.innerHTML = `⚠️ <strong>High Room Temp Alert (${temp}°C):</strong> Bacterial decomposition is accelerated by <strong>+${Math.round((temp-25)*8)}%</strong>. Store leafy greens in the crisper drawer immediately!`;
    } else if (hum > 75) {
      ambientAlert.style.display = 'block';
      ambientAlert.className = 'ambient-alert-panel warning-mode';
      ambientAlert.style.background = 'var(--info-glow)';
      ambientAlert.style.border = '1px solid rgba(6, 182, 212, 0.3)';
      ambientAlert.style.color = 'var(--info)';
      ambientAlert.innerHTML = `🌧️ <strong>High Humidity Alert (${hum}%):</strong> Bakery products and bread are highly prone to mould. Keep them in sealed boxes or freeze them.`;
    } else {
      ambientAlert.style.display = 'block';
      ambientAlert.style.background = 'rgba(255, 255, 255, 0.02)';
      ambientAlert.style.border = '1px solid var(--border-color)';
      ambientAlert.style.color = 'var(--text-secondary)';
      ambientAlert.innerHTML = `✓ <strong>Optimal Ambient Conditions:</strong> Food items decaying at normal rates.`;
    }

    // Render Sustainability Gauge
    const totalSpent = metrics.moneySaved + metrics.moneyWasted;
    const sustainabilityPct = totalSpent > 0 ? Math.round((metrics.moneySaved / totalSpent) * 100) : 100;
    
    document.getElementById('sustainability-pct').textContent = `${sustainabilityPct}%`;
    const gaugeFill = document.getElementById('sustainability-gauge');
    const perimeter = 440;
    const offset = perimeter - (perimeter * (sustainabilityPct / 100));
    gaugeFill.style.strokeDashoffset = offset;

    // Render Category Distribution Chart
    renderCategoryChart(metrics.categoryDist, metrics.activeCount);

    // Render Urgent Shelf Alert Timeline
    renderUrgentTimeline(currentConfig.alertThreshold);
  }

  function renderCategoryChart(categoryDist, activeCount) {
    const chartContainer = document.getElementById('category-chart');
    chartContainer.innerHTML = '';
    
    const categories = ['Dairy', 'Vegetables', 'Fruits', 'Bakery', 'Meat', 'Others'];
    
    // Find max value in category counts to normalize chart bar heights
    let maxCount = 1;
    categories.forEach(cat => {
      const count = categoryDist[cat] || 0;
      if (count > maxCount) maxCount = count;
    });

    categories.forEach(cat => {
      const count = categoryDist[cat] || 0;
      const heightPercent = activeCount > 0 ? (count / maxCount) * 80 + 10 : 10; // offset for styling

      const wrapper = document.createElement('div');
      wrapper.className = 'chart-bar-wrapper';

      const bar = document.createElement('div');
      bar.className = 'chart-bar';
      bar.style.height = `${heightPercent}%`;
      
      // Set distinct gradient coloring for each category
      let gradStart = '#6b7280', gradEnd = '#4b5563', glow = 'rgba(107, 114, 128, 0.3)';
      if (cat === 'Dairy') {
        gradStart = '#06b6d4'; gradEnd = '#0891b2'; glow = 'var(--info-glow)';
      } else if (cat === 'Vegetables') {
        gradStart = '#10b981'; gradEnd = '#047857'; glow = 'var(--primary-glow)';
      } else if (cat === 'Fruits') {
        gradStart = '#f59e0b'; gradEnd = '#d97706'; glow = 'var(--warning-glow)';
      } else if (cat === 'Bakery') {
        gradStart = '#ec4899'; gradEnd = '#be185d'; glow = 'rgba(236, 72, 153, 0.3)';
      } else if (cat === 'Meat') {
        gradStart = '#6366f1'; gradEnd = '#4f46e5'; glow = 'var(--secondary-glow)';
      }
      
      bar.style.background = `linear-gradient(180deg, ${gradStart} 0%, ${gradEnd} 100%)`;
      bar.style.boxShadow = `0 0 10px ${glow}`;
      bar.setAttribute('data-tooltip', `${cat}: ${count} item${count !== 1 ? 's' : ''}`);

      const valLabel = document.createElement('span');
      valLabel.className = 'chart-bar-value';
      valLabel.textContent = count;
      bar.appendChild(valLabel);

      const label = document.createElement('span');
      label.className = 'chart-bar-label';
      label.textContent = cat;

      wrapper.appendChild(bar);
      wrapper.appendChild(label);
      chartContainer.appendChild(wrapper);
    });
  }

  function renderUrgentTimeline(alertThreshold) {
    const listContainer = document.getElementById('timeline-list');
    listContainer.innerHTML = '';

    const items = getGroceries().filter(item => {
      if (item.status !== 'Active') return false;
      const daysLeft = getDaysRemaining(item.expiryDate);
      return daysLeft <= alertThreshold;
    });

    // Update timelines counter
    document.getElementById('timeline-count').textContent = `${items.length} items`;

    if (items.length === 0) {
      listContainer.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 2rem 0; font-size: 0.9rem;">
          🎉 Awesome! No items are currently expiring in the next ${alertThreshold} days.
        </div>
      `;
      return;
    }

    // Sort items by urgency (closest expiry first)
    items.sort((a, b) => getDaysRemaining(a.expiryDate) - getDaysRemaining(b.expiryDate));

    items.forEach(item => {
      const daysLeft = getDaysRemaining(item.expiryDate);
      const isOverdue = daysLeft < 0;
      
      const itemRow = document.createElement('div');
      itemRow.className = 'ingredient-checklist-item';
      itemRow.style.display = 'flex';
      itemRow.style.justifyContent = 'space-between';
      itemRow.style.alignItems = 'center';
      
      // Left details
      const detailSec = document.createElement('div');
      detailSec.style.display = 'flex';
      detailSec.style.alignItems = 'center';
      detailSec.style.gap = '0.75rem';

      let emoji = '📦';
      if (item.category === 'Dairy') emoji = '🥛';
      else if (item.category === 'Vegetables') emoji = '🥬';
      else if (item.category === 'Fruits') emoji = '🍎';
      else if (item.category === 'Bakery') emoji = '🍞';
      else if (item.category === 'Meat') emoji = '🥩';

      const emojiBox = document.createElement('div');
      emojiBox.style.fontSize = '1.3rem';
      emojiBox.textContent = emoji;

      const descBox = document.createElement('div');
      descBox.innerHTML = `
        <div style="font-weight:600; font-size:0.95rem;">${item.name} (${item.quantity})</div>
        <div style="font-size:0.8rem; color:${daysLeft <= 1 ? 'var(--danger)' : 'var(--warning)'};">
          ${isOverdue ? 'Expired!' : `Expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`} • Freshness: ${item.freshness}%
        </div>
      `;

      detailSec.appendChild(emojiBox);
      detailSec.appendChild(descBox);
      itemRow.appendChild(detailSec);

      // Right Quick Actions
      const actionsSec = document.createElement('div');
      actionsSec.style.display = 'flex';
      actionsSec.style.gap = '0.5rem';

      // Consumed Button
      const checkBtn = document.createElement('button');
      checkBtn.className = 'btn btn-outline btn-sm';
      checkBtn.style.padding = '0.3rem 0.6rem';
      checkBtn.style.borderColor = 'var(--primary)';
      checkBtn.style.color = 'var(--primary)';
      checkBtn.title = 'Mark as Consumed';
      checkBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
      `;
      checkBtn.addEventListener('click', () => {
        changeGroceryStatus(item.id, 'Consumed');
      });

      // Disposed Button
      const trashBtn = document.createElement('button');
      trashBtn.className = 'btn btn-outline btn-sm';
      trashBtn.style.padding = '0.3rem 0.6rem';
      trashBtn.style.borderColor = 'var(--danger)';
      trashBtn.style.color = 'var(--danger)';
      trashBtn.title = 'Mark as Discarded';
      trashBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      `;
      trashBtn.addEventListener('click', () => {
        changeGroceryStatus(item.id, 'Disposed');
      });

      actionsSec.appendChild(checkBtn);
      actionsSec.appendChild(trashBtn);
      itemRow.appendChild(actionsSec);

      listContainer.appendChild(itemRow);
    });
  }

  // Initial draw
  renderDashboard();

  // Listen to storage update and config updates
  window.addEventListener('storageUpdated', renderDashboard);
  window.addEventListener('configUpdated', renderDashboard);
});
