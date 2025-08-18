document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('searchInput');
  const resultsDiv = document.getElementById('results');

  // Debounce timer to limit API calls while typing.
  let debounceTimer;

  function fetchIcons(query) {
    const url = `/api/icons?q=${encodeURIComponent(query)}&limit=100`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        const { icons } = data;
        // Clear existing results
        resultsDiv.innerHTML = '';
        // If no results, show message
        if (!icons || icons.length === 0) {
          const msg = document.createElement('p');
          msg.textContent = 'No icons found.';
          resultsDiv.appendChild(msg);
          return;
        }
        // Create icon cards
        icons.forEach((icon) => {
          const card = document.createElement('div');
          card.className = 'icon-card';
          const img = document.createElement('img');
          img.src = icon.url;
          img.alt = icon.name;
          const span = document.createElement('span');
          span.textContent = icon.name;
          card.appendChild(img);
          card.appendChild(span);
          resultsDiv.appendChild(card);
        });
      })
      .catch((err) => {
        console.error('Failed to fetch icons:', err);
      });
  }

  // Initial load: show first 50 icons without search query.
  fetchIcons('');

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      fetchIcons(query);
    }, 300);
  });
});