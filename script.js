
import { supabase } from "./supabase.js";

// Default recipes
const defaultRecipes = [
    {
        id: 1,
        name: "Avocado Toast",
        category: "Breakfast",
        time: "15 min",
        difficulty: "Easy",
        image: "https://images.unsplash.com/photo-1525351484163-7529414344d8?w=700",
        description: "A fresh and healthy breakfast.",
        ingredients: ["Bread", "Avocado", "Lemon", "Salt", "Black pepper"],
        steps: ["Toast the bread.", "Mash avocado with lemon and seasoning.", "Spread over toast and serve."]
    },
    {
        id: 2,
        name: "Creamy Pasta",
        category: "Lunch",
        time: "25 min",
        difficulty: "Easy",
        image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700",
        description: "Creamy, comforting and delicious.",
        ingredients: ["Pasta", "Cream", "Garlic", "Cheese", "Herbs"],
        steps: ["Boil the pasta.", "Prepare a garlic cream sauce.", "Mix pasta with sauce and cheese."]
    },
    {
        id: 3,
        name: "Fresh Garden Salad",
        category: "Lunch",
        time: "10 min",
        difficulty: "Easy",
        image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700",
        description: "A colourful bowl of fresh goodness.",
        ingredients: ["Lettuce", "Tomatoes", "Cucumber", "Olive oil", "Lemon"],
        steps: ["Wash and chop vegetables.", "Combine everything in a bowl.", "Add dressing and serve."]
    },
    {
        id: 4,
        name: "Pancake Stack",
        category: "Breakfast",
        time: "20 min",
        difficulty: "Easy",
        image: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=700",
        description: "Fluffy pancakes for a happy morning.",
        ingredients: ["Flour", "Milk", "Egg", "Sugar", "Baking powder"],
        steps: ["Mix the ingredients into a batter.", "Cook small portions on a pan.", "Serve with your favourite topping."]
    },
    {
        id: 5,
        name: "Chocolate Dessert",
        category: "Dessert",
        time: "30 min",
        difficulty: "Medium",
        image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=700",
        description: "A sweet treat for chocolate lovers.",
        ingredients: ["Chocolate", "Flour", "Sugar", "Butter", "Milk"],
        steps: ["Prepare the chocolate mixture.", "Combine with dry ingredients.", "Bake until cooked through."]
    },
    {
        id: 6,
        name: "Veggie Rice Bowl",
        category: "Dinner",
        time: "30 min",
        difficulty: "Easy",
        image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700",
        description: "A wholesome and colourful dinner.",
        ingredients: ["Rice", "Carrots", "Beans", "Peas", "Spices"],
        steps: ["Cook the rice.", "Saute the vegetables.", "Mix with rice and season to taste."]
    }
];

// Existing locally saved recipes
const savedRecipes = JSON.parse(localStorage.getItem("recipeCatalog")) || [];

const customRecipes = savedRecipes.filter(saved =>
    !defaultRecipes.some(recipe => String(recipe.id) === String(saved.id))
);

let allRecipes = [...defaultRecipes, ...customRecipes];

let selectedCategory = "All";
let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

const grid = document.getElementById("recipeGrid");
const searchInput = document.getElementById("searchInput");
const emptyMessage = document.getElementById("emptyMessage");

// Convert database text fields into arrays
function convertToArray(value) {
    if (Array.isArray(value)) return value;

    if (typeof value === "string" && value.trim()) {
        return value.split(/\r?\n|,/).map(item => item.trim()).filter(Boolean);
    }

    return [];
}

// Convert Supabase recipe into homepage format
function formatDatabaseRecipe(row) {
    const prep = Number(row.prep_time) || 0;
    const cook = Number(row.cook_time) || 0;

    return {
        id: row.id,
        name: row.name || row.title || "Untitled Recipe",
        category: row.category || "Other",
        time: (prep + cook) > 0 ? `${prep + cook} min` : "Time not set",
        difficulty: row.difficulty || "Easy",
        image: row.image_url || row.image || "",
        description: row.description || "",
        ingredients: convertToArray(row.ingredients),
        steps: convertToArray(row.instructions || row.steps)
    };
}

// Fetch recipes from Supabase
async function loadRecipes() {
    try {
        const { data, error } = await supabase
            .from("recipes")
            .select("*")
            .eq("published", true);

        if (error) throw error;

        const databaseRecipes = (data || []).map(formatDatabaseRecipe);

        // Keep default recipes, local recipes and database recipes
        const combinedRecipes = [
            ...databaseRecipes,
            ...defaultRecipes,
            ...customRecipes
        ];

        // Remove duplicate IDs
        const uniqueRecipes = [];
        const seenIds = new Set();

        combinedRecipes.forEach(recipe => {
            const id = String(recipe.id);

            if (!seenIds.has(id)) {
                seenIds.add(id);
                uniqueRecipes.push(recipe);
            }
        });

        allRecipes = uniqueRecipes;

// Keep the latest recipes available to Favorites and Profile
localStorage.setItem("recipeCatalog", JSON.stringify(allRecipes));

displayRecipes();

        // Open recipe from Favorites page if requested
        const openRecipeId = sessionStorage.getItem("openRecipeId");

        if (openRecipeId) {
            sessionStorage.removeItem("openRecipeId");

            const recipeExists = allRecipes.some(
                recipe => String(recipe.id) === String(openRecipeId)
            );

            if (recipeExists) {
                setTimeout(() => viewRecipe(openRecipeId), 300);
            }
        }

    } catch (error) {
        console.error("Recipe loading error:", error);
        allRecipes = [...defaultRecipes, ...customRecipes];
        displayRecipes();

        if (emptyMessage) {
            emptyMessage.textContent =
                "Could not load online recipes. Please refresh the page.";
        }
    }
}

// Display recipes
function displayRecipes() {
    if (!grid || !searchInput) return;

    const searchText = searchInput.value.toLowerCase().trim();

    const filteredRecipes = allRecipes.filter(recipe => {
        const matchesSearch =
            (recipe.name || "").toLowerCase().includes(searchText) ||
            (recipe.category || "").toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            recipe.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    grid.innerHTML = "";

    if (emptyMessage) {
        emptyMessage.style.display =
            filteredRecipes.length === 0 ? "block" : "none";
    }

    filteredRecipes.forEach(recipe => {
        const isFavorite = favorites.some(
            id => String(id) === String(recipe.id)
        );

        const card = document.createElement("article");
        card.className = "recipe-card";

        const imageContainer = document.createElement("div");
        imageContainer.className = "recipe-image";

        const image = document.createElement("img");
        image.src = recipe.image || "";
        image.alt = recipe.name || "Recipe";

        const favoriteButton = document.createElement("button");
        favoriteButton.className = `favorite-btn ${isFavorite ? "saved" : ""}`;
        favoriteButton.textContent = isFavorite ? "♥" : "♡";
        favoriteButton.setAttribute("aria-label", "Toggle favorite");

        favoriteButton.addEventListener("click", () => {
            toggleFavorite(recipe.id);
        });

        imageContainer.append(image, favoriteButton);

        const info = document.createElement("div");
        info.className = "recipe-info";

        const category = document.createElement("span");
        category.className = "recipe-category";
        category.textContent = recipe.category || "Other";

        const title = document.createElement("h3");
        title.textContent = recipe.name || "Untitled Recipe";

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
            viewRecipe(recipe.id);
        });

        info.append(category, title, description, meta, viewButton);
        card.append(imageContainer, info);
        grid.appendChild(card);
    });
}

// Favorites
function toggleFavorite(id) {
    const existingIndex = favorites.findIndex(
        item => String(item) === String(id)
    );

    if (existingIndex !== -1) {
        favorites.splice(existingIndex, 1);
    } else {
        favorites.push(id);
    }

    localStorage.setItem("favorites", JSON.stringify(favorites));
    displayRecipes();
}

// Safe list rendering
function displayList(element, items, type) {
    if (!element) return;

    element.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) {
        const li = document.createElement("li");
        li.textContent = type === "ingredients"
            ? "No ingredients added."
            : "No cooking steps added.";

        element.appendChild(li);
        return;
    }

    items.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        element.appendChild(li);
    });
}

// Recipe popup
function viewRecipe(id) {
    const recipe = allRecipes.find(
        item => String(item.id) === String(id)
    );

    if (!recipe) return;

    const modal = document.getElementById("recipeModal");
    if (!modal) return;

    const setText = (elementId, value) => {
        const element = document.getElementById(elementId);
        if (element) element.textContent = value;
    };

    const modalImage = document.getElementById("modalImage");

    if (modalImage) {
        modalImage.src = recipe.image || "";
        modalImage.alt = recipe.name || "Recipe";
    }

    setText("modalCategory", recipe.category || "");
    setText("modalTitle", recipe.name || "");
    setText("modalDescription", recipe.description || "");
    setText("modalTime", "◷ " + (recipe.time || "Time not set"));
    setText("modalDifficulty", recipe.difficulty || "Easy");

    displayList(
        document.getElementById("modalIngredients"),
        recipe.ingredients,
        "ingredients"
    );

    displayList(
        document.getElementById("modalSteps"),
        recipe.steps || recipe.instructions,
        "steps"
    );
    loadRatings(recipe.id);
    modal.classList.add("show");
    document.body.classList.add("modal-open");
}

// Close popup
function closeRecipeModal() {
    const modal = document.getElementById("recipeModal");

    if (modal) {
        modal.classList.remove("show");
    }

    document.body.classList.remove("modal-open");
}

const closeButton = document.getElementById("closeModal");

if (closeButton) {
    closeButton.addEventListener("click", closeRecipeModal);
}

const modal = document.getElementById("recipeModal");

if (modal) {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeRecipeModal();
        }
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeRecipeModal();
    }
});

// Category filters
document.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelector(".category.active")
            ?.classList.remove("active");

        button.classList.add("active");
        selectedCategory = button.dataset.category || "All";

        displayRecipes();
    });
});

// Search
if (searchInput) {
    searchInput.addEventListener("input", displayRecipes);
}

const searchButton = document.getElementById("searchBtn");

if (searchButton) {
    searchButton.addEventListener("click", displayRecipes);
}

// Load recipes when page opens
loadRecipes();

// ===============================
// RATING & REVIEW SYSTEM
// ===============================

let currentRecipeId = null;
let selectedRating = 0;

const starButtons = document.querySelectorAll("#starRating button");
const ratingReview = document.getElementById("ratingReview");
const submitRating = document.getElementById("submitRating");
const ratingMessage = document.getElementById("ratingMessage");
const averageRating = document.getElementById("averageRating");

function resetStars() {
    selectedRating = 0;

    starButtons.forEach(star => {
        star.style.color = "#ccc";
    });
}

// Select stars
starButtons.forEach(star => {
    star.addEventListener("click", () => {
        selectedRating = Number(star.dataset.rating);

        starButtons.forEach(button => {
            button.style.color =
                Number(button.dataset.rating) <= selectedRating
                    ? "#f5a623"
                    : "#ccc";
        });
    });
});

// Load ratings for a recipe
async function loadRatings(recipeId) {
    currentRecipeId = recipeId;
    resetStars();

    ratingReview.value = "";
    ratingMessage.textContent = "";

    const reviewsContainer = document.getElementById("ratingReviews");

    // Only Supabase recipes have UUIDs
    const isUUID =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            .test(String(recipeId));

    if (!isUUID) {
        averageRating.textContent =
            "Ratings are available for community recipes.";
        if (reviewsContainer) reviewsContainer.innerHTML = "";
        return;
    }

    const { data, error } = await supabase
        .from("ratings")
        .select("rating, review")
        .eq("recipe_id", recipeId);

    if (error) {
        console.error("Rating loading error:", error);
        averageRating.textContent = "Could not load ratings.";
        return;
    }

    const ratings = data || [];

    if (ratings.length === 0) {
        averageRating.textContent = "No ratings yet";
    } else {
        const total = ratings.reduce(
            (sum, item) => sum + Number(item.rating), 0
        );

        const average = (total / ratings.length).toFixed(1);

        averageRating.textContent =
            `⭐ ${average}/5 (${ratings.length} ratings)`;
    }

    // Display written reviews
    if (reviewsContainer) {
        reviewsContainer.innerHTML = "";

        ratings.forEach(item => {
            if (!item.review) return;

            const reviewItem = document.createElement("p");
            reviewItem.textContent =
                `⭐ ${item.rating}/5 — ${item.review}`;

            reviewsContainer.appendChild(reviewItem);
        });
    }
}

// Submit rating
if (submitRating) {
    submitRating.addEventListener("click", async () => {
        ratingMessage.textContent = "";

        if (!currentRecipeId) {
            ratingMessage.textContent = "Please open a recipe first.";
            return;
        }

        if (!selectedRating) {
            ratingMessage.textContent = "Please select a star rating.";
            return;
        }

        const isUUID =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
                .test(String(currentRecipeId));

        if (!isUUID) {
            ratingMessage.textContent =
                "Please rate a recipe added through the Admin Dashboard.";
            return;
        }

        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError || !userData.user) {
            ratingMessage.textContent =
                "Please login before submitting a rating.";
            return;
        }

        const review = ratingReview.value.trim();

        submitRating.disabled = true;
        ratingMessage.textContent = "Submitting...";

        try {
            console.log("Selected rating:", selectedRating);
console.log("Rating type:", typeof selectedRating);
         const { error } = await supabase
    .from("ratings")
    .upsert(
        {
            recipe_id: currentRecipeId,
            user_id: userData.user.id,
            rating: selectedRating,
            review: review
        },
        {
            onConflict: "recipe_id,user_id"
        }
    );

            if (error) throw error;

            ratingMessage.textContent =
                "Thank you! Your rating has been submitted.";

            await loadRatings(currentRecipeId);

        } catch (error) {
            console.error("Rating submission error:", error);
            ratingMessage.textContent =
                error.message || "Could not submit rating.";
        } finally {
            submitRating.disabled = false;
        }
    });
}
