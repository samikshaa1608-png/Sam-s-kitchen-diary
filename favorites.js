
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
let allRecipes = JSON.parse(localStorage.getItem("recipeCatalog")) || [];

const favoritesGrid = document.getElementById("favoritesGrid");
const emptyFavorites = document.getElementById("emptyFavorites");
const favoriteCount = document.getElementById("favoriteCount");

// Refresh recipes from localStorage
function getLatestRecipes() {
    allRecipes = JSON.parse(localStorage.getItem("recipeCatalog")) || [];
}

function displayFavorites() {
    getLatestRecipes();

    const savedRecipes = allRecipes.filter(recipe =>
        favorites.some(id => String(id) === String(recipe.id))
    );

    favoritesGrid.replaceChildren();
    favoriteCount.textContent = savedRecipes.length;

    if (savedRecipes.length === 0) {
        emptyFavorites.style.display = "block";
        favoritesGrid.style.display = "none";
        return;
    }

    emptyFavorites.style.display = "none";
    favoritesGrid.style.display = "grid";

    savedRecipes.forEach(recipe => {
        const card = document.createElement("article");
        card.className = "recipe-card";

        const imageContainer = document.createElement("div");
        imageContainer.className = "recipe-image";

        const image = document.createElement("img");
        image.src = recipe.image || recipe.image_url || "";
        image.alt = recipe.name || recipe.title || "Recipe";

        const removeButton = document.createElement("button");
        removeButton.className = "favorite-btn saved";
        removeButton.textContent = "♥";
        removeButton.setAttribute("aria-label", "Remove from favorites");

        removeButton.addEventListener("click", () => {
            removeFavorite(recipe.id);
        });

        imageContainer.append(image, removeButton);

        const info = document.createElement("div");
        info.className = "recipe-info";

        const category = document.createElement("span");
        category.className = "recipe-category";
        category.textContent = recipe.category || "Other";

        const title = document.createElement("h3");
        title.textContent = recipe.name || recipe.title || "Untitled Recipe";

        const description = document.createElement("p");
        description.textContent = recipe.description || "";

        const meta = document.createElement("div");
        meta.className = "recipe-meta";

        const time = document.createElement("span");
        time.textContent = "◷ " + (recipe.time || "Time not set");

        const difficulty = document.createElement("span");
        difficulty.textContent = recipe.difficulty || "Easy";

        meta.append(time, difficulty);

        const viewButton = document.createElement("button");
        viewButton.className = "view-btn";
        viewButton.textContent = "View Recipe →";

        viewButton.addEventListener("click", () => {
            openFavoriteRecipe(recipe.id);
        });

        info.append(category, title, description, meta, viewButton);
        card.append(imageContainer, info);

        favoritesGrid.appendChild(card);
    });
}

function removeFavorite(id) {
    favorites = favorites.filter(
        item => String(item) !== String(id)
    );

    localStorage.setItem("favorites", JSON.stringify(favorites));
    displayFavorites();
}

function openFavoriteRecipe(id) {
    sessionStorage.setItem("openRecipeId", String(id));
    window.location.href = "index.html#recipes";
}

displayFavorites();
