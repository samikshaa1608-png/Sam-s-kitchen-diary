
import { supabase } from "./supabase.js";

const ingredientsInput =
    document.getElementById("ingredientsInput");

const suggestBtn =
    document.getElementById("suggestBtn");

const suggestionsContainer =
    document.getElementById("suggestionsContainer");

const suggestionMessage =
    document.getElementById("suggestionMessage");

let allRecipes = [];

// Convert ingredients into an array
function convertToArray(value) {
    if (Array.isArray(value)) {
        return value.map(item =>
            typeof item === "string"
                ? item
                : item.name || item.ingredient || ""
        ).filter(Boolean);
    }

    if (typeof value === "string" && value.trim()) {
        try {
            const parsed = JSON.parse(value);

            if (Array.isArray(parsed)) {
                return convertToArray(parsed);
            }
        } catch (error) {
            return value.split(/\r?\n|,/)
                .map(item => item.trim())
                .filter(Boolean);
        }
    }

    return [];
}

// Load published recipes
async function loadRecipes() {
    suggestionMessage.textContent = "Loading recipes...";

    const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .eq("published", true);

    if (error) {
        console.error(error);
        suggestionMessage.textContent =
            "Could not load recipes. Please refresh.";
        return;
    }

    allRecipes = data || [];

    suggestionMessage.textContent =
        `${allRecipes.length} recipes available for matching.`;
}

// Find matching recipes
function suggestRecipes() {
    const userIngredients = ingredientsInput.value
        .toLowerCase()
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);

    if (userIngredients.length === 0) {
        suggestionMessage.textContent =
            "Please enter at least one ingredient.";
        return;
    }

    suggestionsContainer.innerHTML = "";

    const matches = allRecipes.map(recipe => {
        const recipeIngredients =
            convertToArray(recipe.ingredients);

        const matchedIngredients = recipeIngredients.filter(item =>
            userIngredients.some(userItem =>
                item.toLowerCase().includes(userItem) ||
                userItem.includes(item.toLowerCase())
            )
        );

        return {
            recipe,
            matchedCount: matchedIngredients.length,
            totalIngredients: recipeIngredients.length
        };
    })
    .filter(item => item.matchedCount > 0)
    .sort((a, b) => b.matchedCount - a.matchedCount);

    if (matches.length === 0) {
        suggestionsContainer.innerHTML =
            '<p class="empty-message">No matching recipes found. Try adding more ingredients!</p>';

        suggestionMessage.textContent =
            "Try different ingredients.";
        return;
    }

    suggestionMessage.textContent =
        `${matches.length} matching recipes found!`;

    matches.forEach(item => {
        const recipe = item.recipe;

        const card = document.createElement("div");
        card.className = "suggestion-card";

        if (recipe.image_url) {
            const image = document.createElement("img");
            image.src = recipe.image_url;
            image.alt = recipe.title;
            image.loading = "lazy";
            card.appendChild(image);
        }

        const content = document.createElement("div");
        content.className = "suggestion-card-content";

        const title = document.createElement("h3");
        title.textContent = recipe.title;

        const description = document.createElement("p");
        description.textContent =
            recipe.description || "A delicious recipe to try.";

        const matchLabel = document.createElement("span");
        matchLabel.className = "match-label";
        matchLabel.textContent =
            `${item.matchedCount} matching ingredients`;

        content.append(title, description, matchLabel);
        card.appendChild(content);

        suggestionsContainer.appendChild(card);
    });
}

// Button event
suggestBtn.addEventListener("click", suggestRecipes);

// Load recipes when page opens
loadRecipes();
