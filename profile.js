
import { supabase } from "./supabase.js";

const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const memberSince = document.getElementById("memberSince");

const favoriteCount = document.getElementById("favoriteCount");
const mealCount = document.getElementById("mealCount");

const favoritesContainer =
    document.getElementById("favoritesContainer");

const plannedMealsContainer =
    document.getElementById("plannedMealsContainer");

const logoutBtn = document.getElementById("logoutBtn");

// Load user profile
async function loadProfile() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        window.location.href = "login.html";
        return;
    }

    const user = data.user;

    profileName.textContent =
        user.user_metadata?.display_name ||
        user.user_metadata?.name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "User";

    profileEmail.textContent = user.email || "";

    const joinedDate = new Date(user.created_at);

    memberSince.textContent =
        "Member since " +
        joinedDate.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric"
        });

    loadFavorites();
    await loadPlannedMeals(user.id);
}

// Load favorites
function loadFavorites() {
    const favorites =
        JSON.parse(localStorage.getItem("favorites")) || [];

    const allRecipes =
        JSON.parse(localStorage.getItem("recipeCatalog")) || [];

    const savedRecipes = allRecipes.filter(recipe =>
        favorites.some(id => String(id) === String(recipe.id))
    );

    favoriteCount.textContent = savedRecipes.length;
    favoritesContainer.replaceChildren();

    if (savedRecipes.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "No favourite recipes yet. Explore recipes and add your favourites!";

        favoritesContainer.appendChild(message);
        return;
    }

    savedRecipes.forEach(recipe => {
        const card = document.createElement("div");
        card.className = "favorite-card";

        const imageUrl = recipe.image || recipe.image_url;

        if (imageUrl) {
            const image = document.createElement("img");
            image.src = imageUrl;
            image.alt = recipe.name || recipe.title || "Recipe";
            card.appendChild(image);
        }

        const title = document.createElement("h3");
        title.textContent =
            recipe.name || recipe.title || "Recipe";

        card.appendChild(title);
        favoritesContainer.appendChild(card);
    });
}

// Load planned meals
async function loadPlannedMeals(userId) {
    const { data, error } = await supabase
        .from("meal_plans")
        .select("planned_date, meal_type, recipe_id")
        .eq("user_id", userId)
        .order("planned_date", { ascending: true });

    if (error) {
        console.error("Meal plans error:", error);
        plannedMealsContainer.textContent =
            "Could not load planned meals.";
        return;
    }

    const plans = data || [];

    mealCount.textContent = plans.length;
    plannedMealsContainer.replaceChildren();

    if (plans.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent =
            "You have not planned any meals yet.";

        plannedMealsContainer.appendChild(message);
        return;
    }

    const recipeIds = [
        ...new Set(plans.map(plan => plan.recipe_id).filter(Boolean))
    ];

    let recipes = [];

    if (recipeIds.length > 0) {
        const { data: recipeData, error: recipeError } =
            await supabase
                .from("recipes")
                .select("id, title, name")
                .in("id", recipeIds);

        if (recipeError) {
            console.error("Recipe lookup error:", recipeError);
        } else {
            recipes = recipeData || [];
        }
    }

    plans.forEach(plan => {
        const recipe = recipes.find(
            item => String(item.id) === String(plan.recipe_id)
        );

        const card = document.createElement("div");
        card.className = "planned-meal-card";

        const heading = document.createElement("h3");
        heading.textContent =
            recipe?.title || recipe?.name || "Recipe unavailable";

        const mealType = document.createElement("p");
        mealType.textContent =
            "Meal: " +
            (plan.meal_type || "other").charAt(0).toUpperCase() +
            (plan.meal_type || "other").slice(1);

        const date = document.createElement("p");

        const [year, month, day] = plan.planned_date
            .split("-")
            .map(Number);

        date.textContent =
            "Date: " +
            new Date(year, month - 1, day).toLocaleDateString("en-IN");

        card.append(heading, mealType, date);
        plannedMealsContainer.appendChild(card);
    });
}

// Logout
logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error(error);
        alert("Logout failed. Please try again.");
        logoutBtn.disabled = false;
        return;
    }

    window.location.href = "login.html";
});

// Start profile
loadProfile();
