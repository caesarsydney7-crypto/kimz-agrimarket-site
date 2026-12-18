/* KIMZ Agrimarket - live Supabase account registration and login */
(function () {
    "use strict";

    const client = window.kimzSupabase;
    const byId = id => document.getElementById(id);

    if (!client) {
        console.error("KIMZ: Supabase client unavailable.");
        return;
    }

    const loginTab = byId("loginTab");
    const registerTab = byId("registerTab");
    const registrationFields = byId("registrationFields");
    const confirmPasswordField = byId("confirmPasswordField");
    const formHeading = byId("formHeading");
    const formDescription = byId("formDescription");
    const submitButton = byId("submitButton");
    const accountForm = byId("accountForm");
    const accountMessage = byId("accountMessage");
    const fullName = byId("fullName");
    const email = byId("email");
    const phone = byId("phone");
    const password = byId("password");
    const confirmPassword = byId("confirmPassword");
    const farmerFields = byId("farmerFields");
    const transporterFields = byId("transporterFields");
    let currentMode = "login";

    function showMessage(message, isError) {
        accountMessage.textContent = message;
        accountMessage.classList.add("show");
        accountMessage.setAttribute("role", "status");
        accountMessage.style.color = isError ? "#a52828" : "#17613d";
    }

    function hideMessage() {
        accountMessage.textContent = "";
        accountMessage.classList.remove("show");
    }

    function setMode(mode) {
        currentMode = mode;
        hideMessage();
        const registering = mode === "register";
        registrationFields.classList.toggle("hidden", !registering);
        confirmPasswordField.classList.toggle("hidden", !registering);
        fullName.required = registering;
        confirmPassword.required = registering;
        formHeading.textContent = registering ? "Create your account." : "Welcome to KIMZ.";
        formDescription.textContent = registering
            ? "Join KIMZ and become part of a connected agricultural marketplace."
            : "Sign in to continue to your agricultural marketplace.";
        submitButton.textContent = registering ? "CREATE MY ACCOUNT →" : "SIGN IN TO KIMZ →";
        password.autocomplete = registering ? "new-password" : "current-password";
        loginTab.classList.toggle("active", !registering);
        registerTab.classList.toggle("active", registering);
    }

    function updateRoleFields() {
        const role = document.querySelector('input[name="role"]:checked')?.value || "customer";
        farmerFields.classList.toggle("hidden", role !== "farmer");
        transporterFields.classList.toggle("hidden", role !== "transporter");
        document.querySelectorAll(".role-option").forEach(option => {
            const radio = option.querySelector("input");
            option.classList.toggle("active", !!radio && radio.checked);
        });
    }

    function redirectForRole(role) {
        const requestedNext = new URLSearchParams(window.location.search).get("next");
        if (role === "customer" && requestedNext === "checkout.html") {
            window.location.href = "checkout.html";
            return;
        }
        const destinations = {
            admin: "admin.html",
            farmer: "farmer.html",
            transporter: "transporter.html",
            customer: "customer.html"
        };
        window.location.href = destinations[role] || "customer.html";
    }

    async function loadRoleAndRedirect(user) {
        const result = await client.from("profiles").select("role").eq("id", user.id).maybeSingle();
        if (result.error) {
            showMessage("You are signed in, but your KIMZ profile could not be loaded. " + result.error.message, true);
            return;
        }
        redirectForRole(result.data?.role || "customer");
    }

    loginTab.addEventListener("click", () => setMode("login"));
    registerTab.addEventListener("click", () => setMode("register"));
    document.querySelectorAll('input[name="role"]').forEach(radio => radio.addEventListener("change", updateRoleFields));

    accountForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        hideMessage();
        if (!accountForm.reportValidity()) return;

        submitButton.disabled = true;
        submitButton.textContent = currentMode === "register" ? "CREATING ACCOUNT..." : "SIGNING IN...";

        try {
            if (currentMode === "register") {
                if (password.value !== confirmPassword.value) {
                    showMessage("Your passwords do not match.", true);
                    return;
                }

                const role = document.querySelector('input[name="role"]:checked')?.value || "customer";
                const metadata = {
                    full_name: fullName.value.trim(),
                    phone: phone.value.trim(),
                    kimz_role: role
                };

                if (role === "farmer") {
                    metadata.farm_name = byId("farmName").value.trim();
                    metadata.farm_location = byId("farmLocation").value.trim();
                    if (!metadata.farm_name || !metadata.farm_location) {
                        showMessage("Please provide your farm name and location.", true);
                        return;
                    }
                }

                if (role === "transporter") {
                    metadata.vehicle_type = byId("vehicleType").value;
                    if (!metadata.vehicle_type) {
                        showMessage("Please select your transport type.", true);
                        return;
                    }
                }

                const { data, error } = await client.auth.signUp({
                    email: email.value.trim(),
                    password: password.value,
                    options: { data: metadata }
                });
                if (error) throw error;

                if (data.session && data.user) {
                    showMessage("Your KIMZ account has been created. Opening your dashboard...");
                    await loadRoleAndRedirect(data.user);
                } else {
                    showMessage("Registration received. Check your email to confirm your account, then sign in. Your farmer or transporter profile will be created automatically.");
                }
            } else {
                const { data, error } = await client.auth.signInWithPassword({
                    email: email.value.trim(),
                    password: password.value
                });
                if (error) throw error;
                await loadRoleAndRedirect(data.user);
            }
        } catch (error) {
            showMessage(error.message || "We could not complete your request. Please try again.", true);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = currentMode === "register" ? "CREATE MY ACCOUNT →" : "SIGN IN TO KIMZ →";
        }
    });

    async function init() {
        const requestedRole = new URLSearchParams(location.search).get("role");
        if (["customer", "farmer", "transporter"].includes(requestedRole)) {
            const radio = document.querySelector('input[name="role"][value="' + requestedRole + '"]');
            if (radio) radio.checked = true;
            setMode("register");
        }
        updateRoleFields();

        const { data } = await client.auth.getSession();
        if (data.session) {
            showMessage("You are currently signed in. Sign out here to switch to another KIMZ account.");
            const signOutButton = document.createElement("button");
            signOutButton.type = "button";
            signOutButton.id = "accountSignOutButton";
            signOutButton.textContent = "SIGN OUT OF CURRENT ACCOUNT";
            signOutButton.style.cssText = "width:100%;margin:0 0 22px;padding:15px 18px;border:1px solid #173d30;background:#fff;color:#173d30;font-weight:800;letter-spacing:.6px;cursor:pointer";
            accountMessage.insertAdjacentElement("afterend", signOutButton);
            accountForm.classList.add("hidden");
            document.querySelector(".account-tabs").classList.add("hidden");
            signOutButton.addEventListener("click", async () => {
                signOutButton.disabled = true;
                signOutButton.textContent = "SIGNING OUT...";
                const { error } = await client.auth.signOut();
                if (error) {
                    signOutButton.disabled = false;
                    signOutButton.textContent = "SIGN OUT OF CURRENT ACCOUNT";
                    showMessage("Sign out failed: " + error.message, true);
                    return;
                }
                signOutButton.remove();
                accountForm.classList.remove("hidden");
                document.querySelector(".account-tabs").classList.remove("hidden");
                const farmerRadio = document.querySelector('input[name="role"][value="farmer"]');
                if (farmerRadio) farmerRadio.checked = true;
                setMode("register");
                updateRoleFields();
                showMessage("You are signed out. Create your separate Farmer account below.");
            });
        }
    }

    init();
})();
