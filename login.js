
import { supabase } from "./supabase.js";

const form = document.getElementById("authForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const submitBtn = document.getElementById("submitBtn");
const message = document.getElementById("message");
const toggleMode = document.getElementById("toggleMode");
const switchText = document.getElementById("switchText");

let isSignup = false;

// Switch between Login and Signup
toggleMode.addEventListener("click", () => {
  isSignup = !isSignup;

  nameInput.hidden = !isSignup;
  nameInput.required = isSignup;

  submitBtn.textContent = isSignup ? "Create Account" : "Login";
  switchText.textContent = isSignup
    ? "Already registered?"
    : "New here?";

  toggleMode.textContent = isSignup ? "Login" : "Create Account";
  message.textContent = "";
});

// Login / Signup
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  submitBtn.disabled = true;
  message.textContent = "Please wait...";

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  try {
    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: nameInput.value.trim()
          }
        }
      });

      if (error) throw error;

      message.textContent = data.session
        ? "Account created successfully! You can now login."
        : "Account created! Please confirm your email, then login.";

      return;
    }

    // Login
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("User details not found.");
    }

    // Get user profile and role
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profileError) {
      throw new Error("Profile error: " + profileError.message);
    }

    if (!profile) {
      throw new Error(
        "Your profile was not found. Please contact the admin."
      );
    }

    message.textContent = "Login successful! Redirecting...";

    // Redirect according to role
    if (profile.role === "admin") {
      window.location.assign("./admin.html");
    } else {
      window.location.assign("./index.html");
    }

  } catch (error) {
    console.error("Login error:", error);
    message.textContent = error.message || "Something went wrong.";
  } finally {
    submitBtn.disabled = false;
  }
});
