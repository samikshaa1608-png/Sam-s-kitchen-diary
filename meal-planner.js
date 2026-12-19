
import { supabase } from "./supabase.js";

const weeklyGrid = document.getElementById("weeklyGrid");
const weekTitle = document.getElementById("weekTitle");
const plannerMessage = document.getElementById("plannerMessage");

const previousWeekBtn = document.getElementById("previousWeek");
const nextWeekBtn = document.getElementById("nextWeek");

let allRecipes = [];
let currentWeekStart = getMonday(new Date());
let mealPlans = [];

const mealTypes = ["breakfast", "lunch", "dinner"];

// Get Monday of the current week
function getMonday(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);

    const day = d.getDay();
    d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));

    return d;
}

// Local date formatting (timezone-safe)
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function showMessage(message) {
    if (plannerMessage) {
        plannerMessage.textContent = message;
    }
}

function convertToArray(value) {
    if (Array.isArray(value)) return value;

    if (typeof value === "string" && value.trim()) {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed;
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
    const { data, error } = await supabase
        .from("recipes")
        .select("*")
        .eq("published", true)
        .order("title");

    if (error) {
        console.error(error);
        showMessage("Could not load recipes. Please refresh.");
        return;
    }

    allRecipes = data || [];

    if (allRecipes.length === 0) {
        showMessage("No published recipes available yet.");
        return;
    }

    await loadMealPlans();
}

// Load saved meal plans
async function loadMealPlans() {
    const { data: userData, error: userError } =
        await supabase.auth.getUser();

    if (userError || !userData.user) {
        showMessage("Please login to use your Meal Planner.");
        weeklyGrid.innerHTML = "";
        return;
    }

    const weekEnd = addDays(currentWeekStart, 6);

    const { data, error } = await supabase
        .from("meal_plans")
        .select("*")
        .eq("user_id", userData.user.id)
        .gte("planned_date", formatDate(currentWeekStart))
        .lte("planned_date", formatDate(weekEnd));

    if (error) {
        console.error(error);
        showMessage("Could not load meal plans.");
        return;
    }

    mealPlans = data || [];
    renderPlanner();
}

// Open recipe details
function viewRecipe(recipe) {
    const oldModal = document.getElementById("plannerRecipeModal");

    if (oldModal) oldModal.remove();

    const modal = document.createElement("div");
    modal.id = "plannerRecipeModal";
    modal.className = "planner-recipe-modal";

    const content = document.createElement("div");
    content.className = "planner-recipe-content";

    const closeButton = document.createElement("button");
    closeButton.className = "planner-close-btn";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Close recipe details");
    closeButton.addEventListener("click", () => modal.remove());

    const title = document.createElement("h2");
    title.textContent = recipe.title || "Recipe";

    content.append(closeButton);

    if (recipe.image_url) {
        const image = document.createElement("img");
        image.src = recipe.image_url;
        image.alt = recipe.title || "Recipe";
        image.className = "planner-detail-image";
        content.appendChild(image);
    }

    content.appendChild(title);

    const description = document.createElement("p");
    description.textContent = recipe.description || "A delicious recipe.";
    content.appendChild(description);

    const ingredientsHeading = document.createElement("h3");
    ingredientsHeading.textContent = "Ingredients";

    const ingredientsList = document.createElement("ul");

    convertToArray(recipe.ingredients).forEach(item => {
        const li = document.createElement("li");
        li.textContent = typeof item === "string"
            ? item
            : item.name || JSON.stringify(item);

        ingredientsList.appendChild(li);
    });

    content.append(ingredientsHeading, ingredientsList);

    const instructionsHeading = document.createElement("h3");
    instructionsHeading.textContent = "Instructions";

    const instructionsList = document.createElement("ol");

    convertToArray(recipe.instructions).forEach(item => {
        const li = document.createElement("li");
        li.textContent = typeof item === "string"
            ? item
            : item.instruction || item.step || JSON.stringify(item);

        instructionsList.appendChild(li);
    });

    content.append(instructionsHeading, instructionsList);

    modal.appendChild(content);

    modal.addEventListener("click", event => {
        if (event.target === modal) modal.remove();
    });

    document.body.appendChild(modal);
}

// Render weekly planner
function renderPlanner() {
    weeklyGrid.innerHTML = "";

    const weekEnd = addDays(currentWeekStart, 6);

    weekTitle.textContent =
        `${currentWeekStart.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short"
        })} - ${weekEnd.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        })}`;

    for (let i = 0; i < 7; i++) {
        const date = addDays(currentWeekStart, i);
        const dateString = formatDate(date);

        const dayCard = document.createElement("div");
        dayCard.className = "day-card";

        const heading = document.createElement("h3");
        heading.textContent =
            date.toLocaleDateString("en-IN", { weekday: "long" });

        const dateText = document.createElement("p");
        dateText.textContent =
            date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short"
            });

        dayCard.append(heading, dateText);

        mealTypes.forEach(type => {
            const slot = document.createElement("div");
            slot.className = "meal-slot";

            const label = document.createElement("strong");
            label.textContent =
                type.charAt(0).toUpperCase() + type.slice(1);

            const savedPlan = mealPlans.find(plan =>
                plan.planned_date === dateString &&
                plan.meal_type === type
            );

            const recipe = savedPlan
                ? allRecipes.find(item =>
                    String(item.id) === String(savedPlan.recipe_id)
                )
                : null;

            const recipeName = document.createElement("p");
            recipeName.textContent = recipe
                ? recipe.title
                : "No meal planned";

            slot.append(label, recipeName);

            // Recipe image and View Recipe button
            if (recipe) {
                if (recipe.image_url) {
                    const image = document.createElement("img");
                    image.src = recipe.image_url;
                    image.alt = recipe.title;
                    image.className = "planner-recipe-image";
                    image.loading = "lazy";
                    slot.appendChild(image);
                }

                const viewButton = document.createElement("button");
                viewButton.type = "button";
                viewButton.textContent = "View Recipe";
                viewButton.className = "view-recipe-btn";

                viewButton.addEventListener("click", () => {
                    viewRecipe(recipe);
                });

                slot.appendChild(viewButton);
            }

            // Recipe dropdown
            const select = document.createElement("select");
            select.innerHTML =
                '<option value="">Choose a recipe</option>';

            allRecipes.forEach(item => {
                const option = document.createElement("option");
                option.value = item.id;
                option.textContent = item.title;
                select.appendChild(option);
            });

            if (savedPlan) {
                select.value = savedPlan.recipe_id || "";
            }

            select.addEventListener("change", async () => {
                await saveMeal(dateString, type, select.value);
            });

            // Clear button
            const clearButton = document.createElement("button");
            clearButton.type = "button";
            clearButton.textContent = "Clear";

            clearButton.addEventListener("click", async () => {
                await deleteMeal(dateString, type);
            });

            slot.append(select, clearButton);
            dayCard.appendChild(slot);
        });

        weeklyGrid.appendChild(dayCard);
    }
}

// Save or replace meal
async function saveMeal(date, type, recipeId) {
    if (!recipeId) return;

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
        showMessage("Please login first.");
        return;
    }

    showMessage("Saving meal...");

    const { error } = await supabase
        .from("meal_plans")
        .upsert(
            {
                user_id: userData.user.id,
                recipe_id: recipeId,
                planned_date: date,
                meal_type: type
            },
            {
                onConflict: "user_id,planned_date,meal_type"
            }
        );

    if (error) {
        console.error(error);
        showMessage("Could not save meal: " + error.message);
        return;
    }

    showMessage("Meal saved successfully!");
    await loadMealPlans();
}

// Delete meal
async function deleteMeal(date, type) {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) return;

    const { error } = await supabase
        .from("meal_plans")
        .delete()
        .eq("user_id", userData.user.id)
        .eq("planned_date", date)
        .eq("meal_type", type);

    if (error) {
        console.error(error);
        showMessage("Could not clear meal.");
        return;
    }

    showMessage("Meal removed.");
    await loadMealPlans();
}

// Previous week
previousWeekBtn.addEventListener("click", async () => {
    currentWeekStart = addDays(currentWeekStart, -7);
    await loadMealPlans();
});

// Next week
nextWeekBtn.addEventListener("click", async () => {
    currentWeekStart = addDays(currentWeekStart, 7);
    await loadMealPlans();
});

// Start planner
loadRecipes();
