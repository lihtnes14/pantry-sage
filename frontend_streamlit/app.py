import re
import json
import streamlit as st
try:
    from api_client import api
except ImportError:
    from frontend.api_client import api

st.set_page_config(
    page_title="Swiggy AI Chef Assistant",
    page_icon="🍳",
    layout="wide",
    initial_sidebar_state="expanded"
)

# ==========================================
# Session State Initialization
# ==========================================
if "token" not in st.session_state:
    st.session_state["token"] = None
if "user" not in st.session_state:
    st.session_state["user"] = None
if "swiggy_connected" not in st.session_state:
    st.session_state["swiggy_connected"] = False
if "current_session_id" not in st.session_state:
    st.session_state["current_session_id"] = None
if "step" not in st.session_state:
    st.session_state["step"] = "INPUT"  # INPUT, SHOPPING_LIST, PRODUCTS, CART_DONE
if "session_data" not in st.session_state:
    st.session_state["session_data"] = {}
if "addresses" not in st.session_state:
    st.session_state["addresses"] = []
if "selected_address_id" not in st.session_state:
    st.session_state["selected_address_id"] = None

# ==========================================
# Helpers
# ==========================================
def parse_mcp_addresses(raw_addresses):
    """Extract clean address label and ID pairs from MCP tool response."""
    results = []
    if not raw_addresses:
        return results

    raw_text = ""
    if isinstance(raw_addresses, list):
        for item in raw_addresses:
            if isinstance(item, dict) and "text" in item:
                raw_text += item["text"] + "\n"
            elif hasattr(item, "text"):
                raw_text += item.text + "\n"
    elif isinstance(raw_addresses, str):
        raw_text = raw_addresses

    # Regex to find: 1. [Tag] Name: Address (ID: <id>)
    matches = re.findall(r"(\d+\.\s*\[[^\]]+\][^:]+:[^\(]+)\(ID:\s*([^\)]+)\)", raw_text)
    for label, addr_id in matches:
        clean_label = label.strip().replace("\n", " ")
        results.append({"label": clean_label, "id": addr_id.strip()})

    if not results and raw_text:
        # Fallback to any ID: pattern
        id_matches = re.findall(r"ID:\s*([A-Za-z0-9_-]+)", raw_text)
        for idx, addr_id in enumerate(id_matches):
            results.append({"label": f"Address {idx+1} ({addr_id})", "id": addr_id})

    return results

def extract_bridge_url(obj):
    """Recursively search for bridgeUrl, bridge_url, paymentUrl, or redirectUrl in response."""
    if not obj:
        return None
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k.lower() in ("bridgeurl", "bridge_url", "paymenturl", "payment_url", "redirecturl", "redirect_url", "intenturl", "intent_url") and isinstance(v, str):
                return v
            res = extract_bridge_url(v)
            if res:
                return res
    elif isinstance(obj, list):
        for item in obj:
            res = extract_bridge_url(item)
            if res:
                return res
    elif isinstance(obj, str):
        if "{" in obj and "}" in obj:
            try:
                parsed = json.loads(obj)
                return extract_bridge_url(parsed)
            except Exception:
                pass
        match = re.search(r'["\']?(?:bridgeUrl|bridge_url|paymentUrl|redirectUrl)["\']?\s*[:=]\s*["\'](https?://[^"\']+)["\']', obj, re.IGNORECASE)
        if match:
            return match.group(1)
    return None

def refresh_swiggy_status():
    if not st.session_state["token"]:
        return
    try:
        status_res = api.get_swiggy_status(st.session_state["token"])
        st.session_state["swiggy_connected"] = status_res.get("is_connected", False)
        if st.session_state["swiggy_connected"]:
            try:
                raw_addrs = api.get_addresses(st.session_state["token"])
                parsed = parse_mcp_addresses(raw_addrs)
                st.session_state["addresses"] = parsed
                if parsed and not st.session_state["selected_address_id"]:
                    st.session_state["selected_address_id"] = parsed[0]["id"]
            except Exception:
                st.session_state["addresses"] = []
    except Exception:
        st.session_state["swiggy_connected"] = False

# ==========================================
# Authentication Views
# ==========================================
def render_auth_page():
    st.title("🍳 Swiggy AI Chef Assistant")
    st.markdown("Your multi-agent assistant to turn meal ideas into real Instamart grocery orders.")
    
    col1, col2 = st.columns([1, 1])
    
    with col1:
        tab_login, tab_register = st.tabs(["🔑 Log In", "📝 Register New Account"])
        
        with tab_login:
            st.subheader("Welcome Back")
            login_email = st.text_input("Email", key="login_email")
            login_password = st.text_input("Password", type="password", key="login_password")
            if st.button("Log In", type="primary", use_container_width=True):
                if not login_email or not login_password:
                    st.error("Please enter email and password.")
                else:
                    try:
                        res = api.login(login_email, login_password)
                        st.session_state["token"] = res["access_token"]
                        st.session_state["user"] = {
                            "id": res["user_id"],
                            "email": res["email"],
                            "full_name": res.get("full_name")
                        }
                        refresh_swiggy_status()
                        st.success("Logged in successfully!")
                        st.rerun()
                    except Exception as e:
                        st.error(f"Login failed: {str(e)}")
                        
        with tab_register:
            st.subheader("Create an Account")
            reg_name = st.text_input("Full Name", key="reg_name")
            reg_email = st.text_input("Email", key="reg_email")
            reg_password = st.text_input("Password (min 6 chars)", type="password", key="reg_password")
            if st.button("Register & Sign In", use_container_width=True):
                if not reg_email or not reg_password:
                    st.error("Please provide email and password.")
                else:
                    try:
                        res = api.register(reg_email, reg_password, reg_name)
                        st.session_state["token"] = res["access_token"]
                        st.session_state["user"] = {
                            "id": res["user_id"],
                            "email": res["email"],
                            "full_name": res.get("full_name")
                        }
                        refresh_swiggy_status()
                        st.success("Registered and logged in!")
                        st.rerun()
                    except Exception as e:
                        st.error(f"Registration failed: {str(e)}")
                        
    with col2:
        st.info("""
        ### What this app does:
        - **Intelligent Recipe Planning**: Infers required ingredients for any dish and serving count.
        - **Pantry Subtraction**: Automatically calculates only the extra items you need.
        - **Checkpoint #1 Review**: Adjust, remove, or add ingredients with natural language feedback.
        - **Live Instamart Matching**: Discovers matching pack sizes and brands with real prices via Swiggy MCP.
        - **Checkpoint #2 Review**: Review the selected items before anything is placed.
        - **Direct-to-Cart**: Pushes approved items into your personal Swiggy Instamart cart!
        """)

# ==========================================
# Main Dashboard (Authenticated)
# ==========================================
def render_dashboard():
    # Sidebar
    with st.sidebar:
        user_name = st.session_state["user"].get("full_name") or st.session_state["user"]["email"]
        st.markdown(f"### 👤 {user_name}")
        st.caption(f"User ID: `{st.session_state['user']['id'][:8]}...`")

        st.divider()

        # Swiggy Connection
        st.markdown("#### 🛍️ Swiggy Account")
        if st.session_state["swiggy_connected"]:
            st.success("🟢 Connected to Swiggy", icon="✅")
            if st.button("Disconnect Swiggy", type="secondary"):
                api.disconnect_swiggy(st.session_state["token"])
                st.session_state["swiggy_connected"] = False
                st.session_state["addresses"] = []
                st.rerun()
        else:
            st.warning("🔴 Swiggy Not Connected", icon="⚠️")
            st.caption("To connect, log in via Swiggy OAuth then sync:")

            st.link_button("🌐 Step 1: Log in to Swiggy", "http://localhost:3001/login", use_container_width=True)

            if st.button("⚡ Step 2: Sync Swiggy Account", type="primary", use_container_width=True):
                try:
                    with st.spinner("Connecting to local Swiggy auth service..."):
                        api.sync_swiggy_local(st.session_state["token"])
                        refresh_swiggy_status()
                        st.success("Swiggy account linked successfully!")
                        st.rerun()
                except Exception as e:
                    st.error(f"{str(e)}")

            with st.expander("Or paste Swiggy Bearer Token manually"):
                manual_token = st.text_input("Access Token", type="password")
                if st.button("Save Token"):
                    if manual_token:
                        api.save_swiggy_token(st.session_state["token"], manual_token)
                        refresh_swiggy_status()
                        st.success("Token saved!")
                        st.rerun()

        st.divider()

        # Delivery Address
        st.markdown("#### 📍 Delivery Location")
        if st.session_state["swiggy_connected"] and st.session_state["addresses"]:
            addr_options = {a["label"]: a["id"] for a in st.session_state["addresses"]}
            addr_labels = list(addr_options.keys())
            cur_id = st.session_state.get("selected_address_id")
            cur_idx = 0
            if cur_id:
                for idx, lbl in enumerate(addr_labels):
                    if addr_options[lbl] == cur_id:
                        cur_idx = idx
                        break
            chosen_label = st.selectbox(
                "Select Saved Address",
                addr_labels,
                index=cur_idx,
                key="sidebar_address_select"
            )
            st.session_state["selected_address_id"] = addr_options[chosen_label]
            st.caption(f"ID: `{st.session_state['selected_address_id']}`")
        else:
            custom_addr = st.text_input("Or Address ID", value=st.session_state.get("selected_address_id") or "", key="sidebar_custom_addr")
            if custom_addr:
                st.session_state["selected_address_id"] = custom_addr

        st.divider()

        # Past Sessions
        st.markdown("#### 📜 Recipe History")
        try:
            sessions = api.list_sessions(st.session_state["token"])
            if sessions:
                for s in sessions[:5]:
                    short_q = (s["query"][:28] + "...") if len(s["query"]) > 28 else s["query"]
                    if st.button(f"{short_q}\n({s['status']})", key=f"sess_{s['session_id']}"):
                        try:
                            details = api.get_session_details(st.session_state["token"], s["session_id"])
                            st.session_state["current_session_id"] = s["session_id"]
                            st.session_state["session_data"] = details.get("values", {})
                            status_val = details.get("status")
                            if status_val == "SHOPPING_LIST_REVIEW":
                                st.session_state["step"] = "SHOPPING_LIST"
                            elif status_val == "INSTAMART_PRODUCT_REVIEW":
                                st.session_state["step"] = "PRODUCTS"
                            elif status_val == "ORDER_PLACEMENT_APPROVAL":
                                st.session_state["step"] = "CART_REVIEW"
                            elif status_val == "COMPLETED":
                                st.session_state["step"] = "ORDER_DONE"
                            st.rerun()
                        except Exception as e:
                            st.error(f"Failed to load session: {str(e)}")
            else:
                st.caption("No past sessions yet.")
        except Exception:
            pass

        st.divider()
        if st.button("Log Out", use_container_width=True):
            st.session_state.clear()
            st.rerun()

    # Main Area
    st.title("🍳 Swiggy AI Chef Assistant")

    # Step Progress Indicator (5 Steps)
    steps = ["1. Meal & Pantry", "2. Review Ingredients", "3. Instamart Products", "4. Cart & Payment", "5. Order Placed"]
    step_idx = 0
    if st.session_state["step"] == "SHOPPING_LIST":
        step_idx = 1
    elif st.session_state["step"] == "PRODUCTS":
        step_idx = 2
    elif st.session_state["step"] == "CART_REVIEW":
        step_idx = 3
    elif st.session_state["step"] == "ORDER_DONE":
        step_idx = 4

    cols = st.columns(5)
    for i, (col, name) in enumerate(zip(cols, steps)):
        with col:
            if i == step_idx:
                st.info(f"**👉 {name}**")
            elif i < step_idx:
                st.success(f"✓ {name}")
            else:
                st.text(f"  {name}")

    st.markdown("---")

    # ---------------- Step 1: Input ----------------
    if st.session_state["step"] == "INPUT":
        sample_prompt = "I want to make Chicken Biryani for 5 members. I have 200 grams of basmati rice. I have 400 grams chicken"
        if "recipe_text" not in st.session_state:
            st.session_state["recipe_text"] = ""

        col_title, col_sample = st.columns([3, 1])
        with col_title:
            st.subheader("What would you like to cook today?")
        with col_sample:
            if st.button("💡 Fill Example Recipe", help="Click to load a sample recipe prompt"):
                st.session_state["recipe_text"] = sample_prompt
                st.rerun()

        query = st.text_area(
            "Describe the dish, number of servings, and ingredients you already have:",
            value=st.session_state["recipe_text"],
            placeholder="e.g. I want to make Chicken Biryani for 5 members. I have 200 grams of basmati rice and 400 grams chicken...",
            height=120
        )
        # Keep session state updated with typed text
        st.session_state["recipe_text"] = query

        if not st.session_state["swiggy_connected"]:
            st.warning("⚠️ Please connect your Swiggy account in the sidebar first to search products and update your cart.")

        is_disabled = (not st.session_state["swiggy_connected"]) or (not query.strip())

        if st.button("🚀 Analyze Recipe & Generate Shopping List", type="primary", disabled=is_disabled):
            clean_q = query.strip()
            if not clean_q:
                st.warning("⚠️ Please describe what you would like to cook before proceeding.")
                st.stop()

            with st.spinner("AI Agents reasoning recipe and subtracting pantry items..."):
                try:
                    res = api.start_session(
                        st.session_state["token"],
                        query=clean_q,
                        address_id=st.session_state["selected_address_id"]
                    )
                    st.session_state["current_session_id"] = res["session_id"]
                    st.session_state["session_data"] = res.get("data", {})
                    st.session_state["step"] = "SHOPPING_LIST"
                    st.success("Shopping list generated! Please review below.")
                    st.rerun()
                except Exception as e:
                    st.error(f"Agent failed to start: {str(e)}")

    # ---------------- Step 2: Shopping List Review (HITL #1) ----------------
    elif st.session_state["step"] == "SHOPPING_LIST":
        st.subheader("🛒 Checkpoint 1: Review Shopping List")
        st.write("Our AI analyzed your request and subtracted what you already have. Review the items needed:")

        shopping_list = st.session_state["session_data"].get("shopping_list", [])

        if shopping_list:
            table_data = [
                {
                    "#": idx + 1,
                    "Ingredient": item.get("name"),
                    "Quantity Required": item.get("quantity"),
                    "Unit": item.get("unit")
                }
                for idx, item in enumerate(shopping_list)
            ]
            st.dataframe(table_data, width="stretch", hide_index=True)
        else:
            st.info("No items in shopping list.")

        # Expanders for reasoning & extraction context
        col_r1, col_r2 = st.columns(2)
        with col_r1:
            with st.expander("🧠 Recipe Reasoning Output"):
                st.write(st.session_state["session_data"].get("reason_result", "N/A"))
        with col_r2:
            with st.expander("📦 Extracted Pantry Inventory"):
                st.write(st.session_state["session_data"].get("extract_result", "N/A"))

        st.markdown("#### Need to make adjustments?")
        clarification = st.session_state["session_data"].get("clarification_question")
        if clarification:
            st.warning(f"💬 **AI Needs Clarification**: {clarification}", icon="⚠️")

        feedback = st.text_input(
            "Natural Language Feedback (optional):",
            placeholder="e.g. 'Add 500ml Aavin milk, remove tomatoes, set basmati rice to 500g'"
        )

        col_b1, col_b2, col_b3 = st.columns([1, 1, 2])
        with col_b1:
            if st.button("🔄 Apply Changes", disabled=not feedback):
                with st.spinner("Updating shopping list..."):
                    try:
                        res = api.resume_ingredients(
                            st.session_state["token"],
                            st.session_state["current_session_id"],
                            approved=False,
                            feedback=feedback
                        )
                        st.session_state["session_data"] = res.get("data", {})
                        st.success("Shopping list updated!")
                        st.rerun()
                    except Exception as e:
                        st.error(f"Update failed: {str(e)}")

        with col_b2:
            if st.button("✅ Approve & Search Instamart", type="primary"):
                with st.spinner("Searching real-time Instamart products (this may take 20-30 seconds)..."):
                    try:
                        res = api.resume_ingredients(
                            st.session_state["token"],
                            st.session_state["current_session_id"],
                            approved=True
                        )
                        st.session_state["session_data"] = res.get("data", {})
                        st.session_state["step"] = "PRODUCTS"
                        st.rerun()
                    except Exception as e:
                        st.error(f"Search failed: {str(e)}")

        with col_b3:
            if st.button("Cancel & Start Over"):
                st.session_state["step"] = "INPUT"
                st.session_state["current_session_id"] = None
                st.session_state["session_data"] = {}
                st.session_state["recipe_text"] = ""
                st.rerun()

    # ---------------- Step 3: Instamart Products Review (HITL #2) ----------------
    elif st.session_state["step"] == "PRODUCTS":
        st.subheader("🛍️ Checkpoint 2: Review Instamart Products")
        st.write("We matched each ingredient to available in-stock products on Swiggy Instamart:")

        products = st.session_state["session_data"].get("instamart_products", [])
        total_cost = 0.0

        if products:
            display_rows = []
            for idx, p in enumerate(products):
                selected = p.get("selected_product")
                if selected:
                    price_val = float(selected.get("price") or 0)
                    total_cost += price_val
                    display_rows.append({
                        "#": idx + 1,
                        "Ingredient": p.get("ingredient"),
                        "Required": p.get("required_quantity"),
                        "Matched Product": selected.get("product_name"),
                        "Brand": selected.get("brand") or "Generic",
                        "Pack Size": selected.get("quantity"),
                        "Price": f"₹{price_val:.2f}",
                        "Status": "✅ In Stock"
                    })
                else:
                    display_rows.append({
                        "#": idx + 1,
                        "Ingredient": p.get("ingredient"),
                        "Required": p.get("required_quantity"),
                        "Matched Product": "None",
                        "Brand": "-",
                        "Pack Size": "-",
                        "Price": "-",
                        "Status": "❌ Out of Stock / Not Found"
                    })

            st.dataframe(display_rows, width="stretch", hide_index=True)

            in_stock_count = len([p for p in products if p.get("selected_product")])
            col_m1, col_m2 = st.columns([1, 1])
            with col_m1:
                st.metric("💰 Estimated Total Cost", f"₹{total_cost:.2f}")
            with col_m2:
                st.metric("📦 In-Stock Items to Add", f"{in_stock_count} / {len(products)}")

        col_c1, col_c2 = st.columns([1, 2])
        with col_c1:
            if st.button("🛒 Approve & Add to Cart", type="primary"):
                with st.spinner("Adding items to your Swiggy Instamart cart & preparing payment options..."):
                    try:
                        res = api.resume_products(
                            st.session_state["token"],
                            st.session_state["current_session_id"],
                            approved=True
                        )
                        st.session_state["session_data"] = res.get("data", {})
                        st.session_state["step"] = "CART_REVIEW"
                        st.rerun()
                    except Exception as e:
                        st.error(f"Cart update failed: {str(e)}")

        with col_c2:
            if st.button("Cancel & Start Over"):
                st.session_state["step"] = "INPUT"
                st.session_state["current_session_id"] = None
                st.session_state["session_data"] = {}
                st.session_state["recipe_text"] = ""
                st.rerun()

    # ---------------- Step 4: Cart Review & Payment Approval (HITL #3) ----------------
    elif st.session_state["step"] == "CART_REVIEW":
        st.subheader("🧾 Checkpoint 3: Verified Cart & Payment Approval")
        st.write("Your items have been placed in your live Instamart cart. Review the verified bill and authorize order placement:")

        cart_status = st.session_state["session_data"].get("cart_status")
        cart_result = st.session_state["session_data"].get("cart_result")
        payment_options = st.session_state["session_data"].get("payment_options")
        total_est = st.session_state["session_data"].get("total_estimated_cost", 0.0)

        col_left, col_right = st.columns([3, 2])

        with col_left:
            st.markdown("#### 🛒 Live Instamart Cart & Bill Summary")
            if cart_result:
                with st.expander("🧾 Verified Swiggy Cart Breakdown", expanded=True):
                    st.json(cart_result)
            else:
                st.info(f"**Cart Status**: {cart_status or 'Items successfully synced to Instamart.'}")

            if total_est:
                st.markdown(f"**Estimated Items Subtotal**: ₹{total_est:.2f}")

        with col_right:
            st.markdown("#### 💳 Choose Payment Method")
            pay_choice = st.radio(
                "Payment Method:",
                ["UPI (Scan & Pay QR / App)", "Cash on Delivery (COD)"],
                index=0
            )

            if pay_choice == "UPI (Scan & Pay QR / App)":
                chosen_method = "UPI"
                generate_qr = True
                st.info("ℹ️ Desktop UPI QR code / payment request will be generated upon confirmation.")
            else:
                chosen_method = "Cash"
                generate_qr = False
                st.info("ℹ️ Pay cash upon delivery at your doorstep.")

            st.markdown("#### 📍 Delivery Address")
            if st.session_state.get("addresses"):
                addr_dict = {a["label"]: a["id"] for a in st.session_state["addresses"]}
                labels = list(addr_dict.keys())
                cur_id = st.session_state.get("selected_address_id")
                idx_sel = 0
                if cur_id:
                    for i, l in enumerate(labels):
                        if addr_dict[l] == cur_id:
                            idx_sel = i
                            break
                chosen_addr_label = st.selectbox(
                    "Confirm Delivery Address:",
                    labels,
                    index=idx_sel,
                    key="step4_address_selector"
                )
                final_address_id = addr_dict[chosen_addr_label]
                st.session_state["selected_address_id"] = final_address_id
                st.caption(f"ID: `{final_address_id}`")
            else:
                final_address_id = st.text_input(
                    "Address ID:",
                    value=st.session_state.get("selected_address_id") or "",
                    key="step4_address_custom"
                )
                if final_address_id:
                    st.session_state["selected_address_id"] = final_address_id

            st.markdown("---")

            col_btn1, col_btn2 = st.columns(2)
            with col_btn1:
                if st.button("🚀 Confirm & Place Order", type="primary", use_container_width=True):
                    with st.spinner("Placing your Swiggy Instamart order..."):
                        try:
                            res = api.resume_order(
                                st.session_state["token"],
                                st.session_state["current_session_id"],
                                approved=True,
                                payment_method=chosen_method,
                                generate_upi_qr=generate_qr,
                                address_id=st.session_state.get("selected_address_id")
                            )
                            st.session_state["session_data"] = res.get("data", {})
                            st.session_state["step"] = "ORDER_DONE"
                            st.balloons()
                            st.rerun()
                        except Exception as e:
                            st.error(f"Order placement failed: {str(e)}")

            with col_btn2:
                if st.button("Cancel Order", use_container_width=True):
                    try:
                        api.resume_order(
                            st.session_state["token"],
                            st.session_state["current_session_id"],
                            approved=False
                        )
                    except Exception:
                        pass
                    st.session_state["step"] = "INPUT"
                    st.session_state["recipe_text"] = ""
                    st.rerun()

    # ---------------- Step 5: Order Placed & Payment Details ----------------
    elif st.session_state["step"] == "ORDER_DONE":
        st.success("🎉 Swiggy Instamart Order Initiated Successfully!", icon="🎉")

        session_data = st.session_state.get("session_data", {})
        order_status = session_data.get("order_status")
        order_result = session_data.get("order_result")
        payment_method = session_data.get("payment_method", "UPI")

        # Find bridge URL across all available response sources
        bridge_url = (
            session_data.get("bridge_url")
            or extract_bridge_url(order_result)
            or extract_bridge_url(session_data.get("payment_options"))
        )

        if bridge_url:
            st.markdown(f"""
            <div style="background: linear-gradient(135deg, #1e3a8a 0%, #0d9488 100%); padding: 24px 28px; border-radius: 12px; margin: 20px 0; text-align: center; box-shadow: 0 4px 15px rgba(0,0,0,0.15);">
                <h2 style="color: white; margin: 0 0 10px 0; font-size: 1.5rem;">📱 Complete Payment via Google Pay / UPI</h2>
                <p style="color: #e2e8f0; margin-bottom: 20px; font-size: 1rem;">
                    Click the button below to open Google Pay and complete payment for your Swiggy Instamart order:
                </p>
                <a href="{bridge_url}" target="_blank" rel="noopener noreferrer" style="background-color: #ffffff; color: #0f172a; font-weight: 700; padding: 14px 32px; border-radius: 8px; text-decoration: none; display: inline-block; font-size: 1.15rem; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                    🚀 Open Google Pay / Complete Payment
                </a>
            </div>
            """, unsafe_allow_html=True)

            st.link_button(
                "👉 Open Payment Link (Google Pay / UPI)",
                bridge_url,
                type="primary",
                use_container_width=True
            )

            with st.expander("🔗 View or copy direct Payment Bridge URL"):
                st.code(bridge_url, language="text")
        else:
            if payment_method == "Cash":
                st.info("💵 Payment Method: **Cash on Delivery (COD)**. You can pay with cash or UPI directly to the delivery partner when they arrive.")
            else:
                st.info("ℹ️ Order placed. Complete payment in your Swiggy App if a redirect link was not provided.")

        if order_status:
            st.caption(f"Status: {order_status}")

        if order_result:
            st.markdown("#### 📦 Order & Confirmation Data")
            with st.expander("🧾 Full Order Response", expanded=False):
                st.json(order_result)

        st.markdown("---")
        if st.button("✨ Plan Another Meal", type="primary"):
            st.session_state["step"] = "INPUT"
            st.session_state["current_session_id"] = None
            st.session_state["session_data"] = {}
            st.session_state["recipe_text"] = ""
            st.rerun()

# ==========================================
# Application Entry Point
# ==========================================
if not st.session_state["token"]:
    render_auth_page()
else:
    render_dashboard()
