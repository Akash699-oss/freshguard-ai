// FreshGuard AI - Recipes Generator Controller

document.addEventListener('DOMContentLoaded', () => {
  const checklistContainer = document.getElementById('ingredient-checklist');
  const btnSelectExpiring = document.getElementById('btn-select-expiring');
  const btnGenerateRecipes = document.getElementById('btn-generate-recipes');
  
  const recipeWelcomeBox = document.getElementById('recipe-welcome-box');
  const recipeLoader = document.getElementById('recipe-loader');
  const recipeResultContainer = document.getElementById('recipe-result-container');
  const recipesOutputPanel = document.getElementById('recipes-output-panel');

  // Hardcoded recipes database mapped by keywords in ingredient names
  const RECIPE_DATABASE = [
    {
      title: 'Quick Kadai Paneer Bhurji',
      difficulty: 'Easy',
      time: '15 mins',
      requiredKeywords: ['paneer'],
      pantryIngredients: ['Fresh Paneer (Cottage Cheese)', 'Organic Tomatoes'],
      otherIngredients: ['Chopped Onions', 'Green Chilies', 'Garam Masala', 'Coriander leaves'],
      steps: [
        'Crumble the paneer block gently into small grains using your hands.',
        'Heat 1 tbsp oil in a pan. Sauté chopped onions and green chilies until golden brown.',
        'Add chopped tomatoes and cook for 3 minutes until mushy with a pinch of turmeric and salt.',
        'Toss in the crumbled paneer, sprinkle garam masala, and stir continuously on medium heat for 2-3 minutes.',
        'Garnish with fresh coriander leaves and serve hot with rotis or bread toast.'
      ],
      co2Reduction: 0.85
    },
    {
      title: 'Spiced Tomato & Basil Bruschetta',
      difficulty: 'Easy',
      time: '10 mins',
      requiredKeywords: ['tomatoes', 'bread'],
      pantryIngredients: ['Organic Tomatoes', 'Whole Wheat Bread'],
      otherIngredients: ['Garlic Cloves', 'Olive Oil', 'Black Pepper', 'Basil Leaves'],
      steps: [
        'Dice the tomatoes finely and mix with chopped garlic, olive oil, salt, and torn basil leaves in a bowl. Let sit for 5 minutes.',
        'Toast slices of whole wheat bread in a toaster or on a pan until golden and crispy.',
        'Lightly rub a cut garlic clove across the toasted surface of the bread slices to infuse flavor.',
        'Spoon the marinated tomato mixture generously over the warm bread.',
        'Drizzle a drop of olive oil and serve immediately.'
      ],
      co2Reduction: 1.2
    },
    {
      title: 'Savory Garlic Spinach (Lehsunia Palak)',
      difficulty: 'Easy',
      time: '12 mins',
      requiredKeywords: ['spinach'],
      pantryIngredients: ['Spinach (Palak)', 'Organic Tomatoes'],
      otherIngredients: ['Finely Sliced Garlic (8 cloves)', 'Cumin Seeds', 'Red Chili Flakes', 'Mustard Oil'],
      steps: [
        'Thoroughly wash the spinach leaves to remove any grit, then chop them roughly.',
        'Heat mustard oil in a heavy-bottomed pan. Add cumin seeds and let them crackle.',
        'Toss in half of the sliced garlic and sauté until brown and aromatic.',
        'Add chopped tomatoes, salt, and red chili flakes. Cook until oil starts separating.',
        'Add chopped spinach. Cook uncovered on medium-high heat for 5 minutes until wilted and dry. Sauté with remaining garlic and serve.'
      ],
      co2Reduction: 0.8
    },
    {
      title: 'Creamy Oats & Banana Porridge',
      difficulty: 'Easy',
      time: '8 mins',
      requiredKeywords: ['bananas', 'milk'],
      pantryIngredients: ['Cavendish Bananas', 'Fresh Cow Milk'],
      otherIngredients: ['Rolled Oats (1 cup)', 'Honey (1 tbsp)', 'Cinnamon powder', 'Almonds (5 pcs)'],
      steps: [
        'Pour the milk into a saucepan and bring to a gentle boil on medium heat.',
        'Add rolled oats and a pinch of cinnamon. Simmer for 4-5 minutes, stirring occasionally until creamy.',
        'Mash one banana using a fork and slice the other banana into rings.',
        'Stir the mashed banana and honey into the hot oatmeal, then remove from heat.',
        'Top the porridge bowl with sliced banana rings and crushed almonds.'
      ],
      co2Reduction: 1.5
    },
    {
      title: 'Homestyle Bread Upma Crumble',
      difficulty: 'Easy',
      time: '15 mins',
      requiredKeywords: ['bread'],
      pantryIngredients: ['Whole Wheat Bread', 'Organic Tomatoes'],
      otherIngredients: ['Mustard Seeds', 'Curry Leaves', 'Turmeric Powder', 'Onions', 'Roasted Peanuts'],
      steps: [
        'Cut bread slices into small bite-sized cubes.',
        'Heat oil in a pan. Add mustard seeds, curry leaves, and peanuts. Sauté until peanuts turn crunchy.',
        'Add chopped onions and fry until translucent. Toss in diced tomatoes, turmeric, and salt.',
        'Sprinkle 2 tablespoons of water over the bread cubes to moisten them slightly.',
        'Add bread cubes to the pan. Toss gently for 3-4 minutes on low heat until bread absorbs the spices and turns crispy. Serve immediately.'
      ],
      co2Reduction: 0.9
    },
    {
      title: 'Healthy Vegetable Garden Stir Fry',
      difficulty: 'Easy',
      time: '15 mins',
      requiredKeywords: [], // fallback generic recipe
      pantryIngredients: [],
      otherIngredients: ['Soy Sauce', 'Sesame Oil', 'Crushed Ginger', 'Mixed Herbs', 'Mixed Spices'],
      steps: [
        'Chop all selected vegetables into uniform bite-sized pieces.',
        'Heat sesame oil in a large wok or pan on high heat. Add crushed ginger and sauté.',
        'Toss in the harder vegetables (like carrots or peppers) first, sautéing for 3 minutes.',
        'Add softer produce (like leafy greens or paneer) along with soy sauce, salt, and spices.',
        'Stir fry dynamically on high heat for another 3 minutes until cooked but still crunchy.'
      ],
      co2Reduction: 1.1
    }
  ];

  // Render pantry checklist
  function populateChecklist() {
    checklistContainer.innerHTML = '';
    const activeItems = getGroceries().filter(i => i.status === 'Active');

    if (activeItems.length === 0) {
      checklistContainer.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 2rem 1rem; font-size: 0.9rem; display: flex; flex-direction: column; gap: 1rem; align-items: center;">
          <span>🛒 Your pantry is currently empty.</span>
          <button class="btn btn-secondary btn-sm" id="btn-reset-demo" type="button" style="width: fit-content; background: rgba(16, 185, 129, 0.1); border: 1px solid var(--primary); color: var(--primary);">
            Reset Demo Pantry Items
          </button>
        </div>
      `;
      btnGenerateRecipes.disabled = true;
      
      // Bind event listener to reset button
      document.getElementById('btn-reset-demo').addEventListener('click', () => {
        localStorage.removeItem('freshguard_groceries');
        const items = getGroceries(); // triggers default load
        saveGroceries(items);
        showToast('Pantry reset to default demo items!', 'success');
        populateChecklist();
      });
      return;
    }

    activeItems.forEach(item => {
      const daysLeft = getDaysRemaining(item.expiryDate);
      const isUrgent = daysLeft <= 2 || item.freshness < 60;

      const itemRow = document.createElement('label');
      itemRow.className = 'ingredient-checklist-item';
      
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = item.id;
      checkbox.setAttribute('data-name', item.name || '');
      checkbox.setAttribute('data-category', item.category || 'Others');

      checkbox.addEventListener('change', updateGenerateButtonState);

      const labelDetails = document.createElement('div');
      labelDetails.style.display = 'flex';
      labelDetails.style.flexDirection = 'column';
      labelDetails.style.gap = '0.1rem';
      
      let badgeHTML = '';
      if (isUrgent) {
        badgeHTML = `<span style="color:var(--warning); font-size:0.75rem; font-weight:700;">⚠️ URGENT (${daysLeft}d left)</span>`;
      } else {
        badgeHTML = `<span style="color:var(--text-muted); font-size:0.75rem;">Shelf life: ${daysLeft} days</span>`;
      }

      labelDetails.innerHTML = `
        <span style="font-weight:600; font-size:0.9rem;">${item.name} (${item.quantity})</span>
        ${badgeHTML}
      `;

      itemRow.appendChild(checkbox);
      itemRow.appendChild(labelDetails);
      checklistContainer.appendChild(itemRow);
    });
    
    updateGenerateButtonState();
  }

  // Toggle button status based on inputs
  function updateGenerateButtonState() {
    const checkedCount = checklistContainer.querySelectorAll('input[type="checkbox"]:checked').length;
    btnGenerateRecipes.disabled = checkedCount === 0;
  }

  // Auto-Select expiring items
  btnSelectExpiring.addEventListener('click', () => {
    const checkboxes = checklistContainer.querySelectorAll('input[type="checkbox"]');
    const items = getGroceries();
    let selectedAny = false;

    checkboxes.forEach(cb => {
      const item = items.find(i => i.id === cb.value);
      if (item) {
        const daysLeft = getDaysRemaining(item.expiryDate);
        if (daysLeft <= 2 || item.freshness < 60) {
          cb.checked = true;
          selectedAny = true;
        }
      }
    });

    updateGenerateButtonState();
    if (selectedAny) {
      showToast('Checked all expiring ingredients!', 'info');
    } else {
      showToast('No items fit the urgent expiration criteria.', 'info');
    }
  });

  // Generate Recipes Event
  btnGenerateRecipes.addEventListener('click', () => {
    const checkedBoxes = checklistContainer.querySelectorAll('input[type="checkbox"]:checked');
    if (checkedBoxes.length === 0) return;

    const selectedIds = Array.from(checkedBoxes).map(cb => cb.value);
    const selectedNames = Array.from(checkedBoxes).map(cb => (cb.getAttribute('data-name') || '').toLowerCase());
    
    // Hide UI states, show loader, disable button to prevent duplicate clicks
    btnGenerateRecipes.disabled = true;
    recipeWelcomeBox.style.display = 'none';
    recipeResultContainer.style.display = 'none';
    recipeLoader.style.display = 'flex';
    recipesOutputPanel.style.justifyContent = 'flex-start';

    // Simulated LLM streaming intervals
    const loaderText = recipeLoader.querySelector('.streaming-text');
    const phases = [
      'Scanning selected items for chemical compounds...',
      'Matching flavor vectors with global recipe database...',
      'Optimizing ingredient ratios for zero waste index...',
      'Formulating culinary preparation steps...'
    ];
    
    let phaseIdx = 0;
    loaderText.textContent = phases[0];
    const interval = setInterval(() => {
      phaseIdx++;
      if (phaseIdx < phases.length) {
        loaderText.textContent = phases[phaseIdx];
      }
    }, 600);

    // After 2.5s, generate the recipe match
    setTimeout(() => {
      clearInterval(interval);
      recipeLoader.style.display = 'none';
      btnGenerateRecipes.disabled = false;
      
      // Determine match recipe from selectedNames
      let matchedRecipes = [];

      // Check database keywords
      RECIPE_DATABASE.forEach(recipe => {
        if (recipe.requiredKeywords.length === 0) return; // generic recipe handled below
        
        // Check if all keywords for recipe match user checked items
        const isMatch = recipe.requiredKeywords.every(keyword => 
          selectedNames.some(name => name.includes(keyword))
        );

        if (isMatch) {
          matchedRecipes.push(recipe);
        }
      });

      // Fallback if no matching recipe is found, push the generic stir fry
      if (matchedRecipes.length === 0) {
        // Build customized stir fry using the selected item names
        const userItems = Array.from(checkedBoxes).map(cb => cb.getAttribute('data-name') || '');
        const stirFry = { ...RECIPE_DATABASE[RECIPE_DATABASE.length - 1] }; // stir fry is last
        stirFry.pantryIngredients = userItems;
        
        // Clean names of parentheses for a beautiful title
        const cleanNames = userItems.map(name => {
          return name.replace(/\([^)]*\)/g, '').trim().split(' ').pop();
        }).filter(name => name.length > 0);

        stirFry.title = `Zesty Stir-Fried ${cleanNames.join(' & ')}`;
        matchedRecipes.push(stirFry);
      }

      // Render matching recipes
      renderRecipesOutput(matchedRecipes, selectedIds);
      
      recipeResultContainer.style.display = 'flex';
      showToast('AI Recipe suggestions generated!', 'success');
    }, 2500);
  });

  // Render recipes to results pane
  function renderRecipesOutput(recipes, selectedIds) {
    recipeResultContainer.innerHTML = '';

    recipes.forEach(recipe => {
      const card = document.createElement('div');
      card.className = 'glass-panel recipe-card';
      card.style.borderColor = 'rgba(99, 102, 241, 0.25)';

      // HTML template for recipe
      card.innerHTML = `
        <div class="recipe-header">
          <div>
            <h2 style="font-size: 1.4rem; color: var(--text-primary); font-family: var(--font-title);">${recipe.title}</h2>
            <div class="recipe-meta-badges">
              <span class="badge badge-info">⏱ ${recipe.time}</span>
              <span class="badge badge-secondary">🔥 ${recipe.difficulty}</span>
              <span class="badge badge-primary">🌱 Saves ${recipe.co2Reduction}kg CO₂</span>
            </div>
          </div>
        </div>

        <div>
          <h4 style="font-size:0.9rem; text-transform:uppercase; color:var(--text-secondary); margin-bottom:0.5rem;">Ingredients Used</h4>
          
          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            <!-- Pantry checked ones -->
            <div class="recipe-ingredients-used">
              ${recipe.pantryIngredients.map(ing => `
                <span class="used-ing-tag">✓ ${ing}</span>
              `).join('')}
            </div>
            
            <!-- Other pantry/spice staples -->
            <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:0.25rem;">
              <strong>Kitchen staples needed:</strong> ${recipe.otherIngredients.join(', ')}
            </div>
          </div>
        </div>

        <div class="recipe-instructions">
          <h4 style="font-size:0.9rem; text-transform:uppercase; color:var(--text-secondary); margin-bottom:0.25rem;">Preparation Steps</h4>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${recipe.steps.map((step, idx) => `
              <div class="step-item">
                <span class="step-num">${idx + 1}</span>
                <p style="font-size:0.9rem; color:var(--text-primary);">${step}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <button class="btn btn-primary btn-cook-recipe" style="margin-top:0.75rem; background:linear-gradient(135deg, var(--secondary) 0%, #4f46e5 100%);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          Sauté & Cook (Mark Selected Pantry Items Consumed)
        </button>
      `;

      // Bind Sauté & Cook event logic
      card.querySelector('.btn-cook-recipe').addEventListener('click', () => {
        // Mark all checked checkboxes in selectedIds as Consumed
        selectedIds.forEach(id => {
          changeGroceryStatus(id, 'Consumed');
        });
        
        // Show success celebration alert
        showToast(`Yum! Cooked "${recipe.title}". Avoided ${recipe.co2Reduction}kg CO₂ emission!`, 'success');
        
        // Refresh panel states
        populateChecklist();
        recipeResultContainer.style.display = 'none';
        recipeWelcomeBox.style.display = 'block';
        recipesOutputPanel.style.justifyContent = 'center';
      });

      recipeResultContainer.appendChild(card);
    });
  }

  // Draw checklists initially
  populateChecklist();

  // Re-draw when storage state changes
  window.addEventListener('storageUpdated', populateChecklist);
});
