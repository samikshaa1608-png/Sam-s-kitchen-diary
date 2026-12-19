
const recipeForm = document.getElementById("recipeForm");

recipeForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("recipeName").value.trim();
    const description = document.getElementById("recipeDescription").value.trim();
    const image = document.getElementById("recipeImage").value.trim();
    const category = document.getElementById("recipeCategory").value;
    const difficulty = document.getElementById("recipeDifficulty").value;
    const prepTime = document.getElementById("prepTime").value.trim();
    const cookTime = document.getElementById("cookTime").value.trim();
    const servings = document.getElementById("servings").value.trim();

    const ingredients = document.getElementById("ingredients").value
        .split("\n").map(item => item.trim()).filter(Boolean);

    const steps = document.getElementById("instructions").value
        .split("\n").map(item => item.trim()).filter(Boolean);

    const message = document.getElementById("formMessage");

    if (!name || !description || !category || !difficulty ||
        !prepTime || !cookTime || !servings ||
        ingredients.length === 0 || steps.length === 0) {
        message.textContent = "Please complete all required fields.";
        return;
    }

    const recipeCatalog = JSON.parse(
        localStorage.getItem("recipeCatalog")
    ) || [];

    const newRecipe = {
        id: Date.now(),
        name,
        description,
        image: image || "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=700",
        category,
        difficulty,
        prepTime,
        cookTime,
        time: prepTime + " prep + " + cookTime + " cooking",
        servings,
        ingredients,
        equipment: [],
        steps,
        tips: [],
        nutrition: "Nutrition information not provided."
    };

    recipeCatalog.push(newRecipe);

    localStorage.setItem(
        "recipeCatalog",
        JSON.stringify(recipeCatalog)
    );

    message.textContent = "Your recipe has been published successfully! ♡";

    recipeForm.reset();
});
