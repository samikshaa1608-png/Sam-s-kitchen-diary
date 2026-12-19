
import { supabase } from "./supabase.js";

const recipeForm = document.getElementById("recipeForm");
const recipeList = document.getElementById("recipeList");
const statusMessage = document.getElementById("status");
const saveBtn = document.getElementById("saveBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const logoutBtn = document.getElementById("logoutBtn");

let editingId = null;

// Check admin access
async function checkAdmin() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    window.location.replace("login.html");
    return false;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || profile?.role !== "admin") {
    await supabase.auth.signOut();
    window.location.replace("login.html");
    return false;
  }

  return true;
}

// Load recipes
async function loadRecipes() {
  recipeList.textContent = "Loading recipes...";

  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    recipeList.textContent = "Error: " + error.message;
    return;
  }

  recipeList.replaceChildren();

  if (!data || data.length === 0) {
    recipeList.textContent = "No recipes added yet.";
    return;
  }

  data.forEach(recipe => {
    const item = document.createElement("div");
    item.className = "recipe-item";

    const details = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = recipe.title;

    const category = document.createElement("p");
    category.textContent = recipe.category || "Uncategorized";

    details.append(title, category);

    const actions = document.createElement("div");

    // View Recipe button
    const viewButton = document.createElement("button");
    viewButton.textContent = "View Recipe";
    viewButton.type = "button";

    viewButton.addEventListener("click", () => {
      const ingredients = Array.isArray(recipe.ingredients)
        ? recipe.ingredients
        : [];

      const instructions = Array.isArray(recipe.instructions)
        ? recipe.instructions
        : [];

      alert(
        "Recipe: " + recipe.title +
        "\n\nDescription:\n" + (recipe.description || "Not available") +
        "\n\nIngredients:\n" + ingredients.map((x, i) =>
          (i + 1) + ". " + x
        ).join("\n") +
        "\n\nCooking Method:\n" + instructions.map((x, i) =>
          (i + 1) + ". " + x
        ).join("\n")
      );
    });

    // Edit button
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.type = "button";

    editButton.addEventListener("click", () => {
      editRecipe(recipe);
    });

    // Delete button
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";

    deleteButton.addEventListener("click", () => {
      deleteRecipe(recipe.id);
    });

    actions.append(viewButton, editButton, deleteButton);
    item.append(details, actions);
    recipeList.append(item);
  });
}

// Add or update recipe
recipeForm.addEventListener("submit", async event => {
  event.preventDefault();

  saveBtn.disabled = true;
  statusMessage.textContent = "Saving recipe...";

  const ingredients = document.getElementById("ingredients")
    .value.split("\n")
    .map(x => x.trim())
    .filter(Boolean);

  const instructions = document.getElementById("instructions")
    .value.split("\n")
    .map(x => x.trim())
    .filter(Boolean);

  const recipe = {
    title: document.getElementById("title").value.trim(),
    description: document.getElementById("description").value.trim(),
    image_url: document.getElementById("imageUrl").value.trim() || null,
    category: document.getElementById("category").value,
    difficulty: document.getElementById("difficulty").value,
    prep_time: Number(document.getElementById("prepTime").value),
    cook_time: Number(document.getElementById("cookTime").value),
    servings: Number(document.getElementById("servings").value),
    ingredients,
    instructions,
    published: true
  };

  try {
    let result;

    if (editingId) {
      result = await supabase
        .from("recipes")
        .update(recipe)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from("recipes")
        .insert(recipe);
    }

    if (result.error) {
      throw result.error;
    }

    statusMessage.textContent = editingId
      ? "Recipe updated successfully!"
      : "Recipe added successfully!";

    resetForm();
    await loadRecipes();

  } catch (error) {
    statusMessage.textContent = "Error: " + error.message;
  } finally {
    saveBtn.disabled = false;
  }
});

// Edit recipe
function editRecipe(recipe) {
  editingId = recipe.id;

  document.getElementById("title").value = recipe.title || "";
  document.getElementById("description").value = recipe.description || "";
  document.getElementById("imageUrl").value = recipe.image_url || "";
  document.getElementById("category").value = recipe.category || "";
  document.getElementById("difficulty").value = recipe.difficulty || "Easy";
  document.getElementById("prepTime").value = recipe.prep_time ?? 0;
  document.getElementById("cookTime").value = recipe.cook_time ?? 0;
  document.getElementById("servings").value = recipe.servings ?? 1;

  document.getElementById("ingredients").value =
    Array.isArray(recipe.ingredients)
      ? recipe.ingredients.join("\n")
      : "";

  document.getElementById("instructions").value =
    Array.isArray(recipe.instructions)
      ? recipe.instructions.join("\n")
      : "";

  document.getElementById("formTitle").textContent = "Edit Recipe";
  saveBtn.textContent = "Update Recipe";
  cancelEditBtn.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// Delete recipe
async function deleteRecipe(id) {
  if (!confirm("Are you sure you want to delete this recipe?")) {
    return;
  }

  const { error } = await supabase
    .from("recipes")
    .delete()
    .eq("id", id);

  if (error) {
    statusMessage.textContent = "Error: " + error.message;
    return;
  }

  statusMessage.textContent = "Recipe deleted successfully!";

  await loadRecipes();
}

// Reset form
function resetForm() {
  recipeForm.reset();
  editingId = null;

  document.getElementById("formTitle").textContent = "Add New Recipe";
  saveBtn.textContent = "Save Recipe";
  cancelEditBtn.hidden = true;
}

// Cancel edit
cancelEditBtn.addEventListener("click", resetForm);

// Logout
logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.replace("login.html");
});

// Start dashboard
if (await checkAdmin()) {
  await loadRecipes();
}
