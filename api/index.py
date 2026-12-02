from pathlib import Path
from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent.parent

app = Flask(
    __name__,
    template_folder=str(BASE_DIR / "templates"),
    static_folder=str(BASE_DIR / "static"),
)

MENU_ITEMS = [
    {
        "id": 1,
        "name": "A Nossa Clássico",
        "category": "Lanches",
        "price": 28.90,
        "description": "Blend artesanal 160g, queijo prato, alface americana, tomate e maionese da casa no pão brioche.",
        "allergens": ["Glúten", "Laticínios", "Ovos"],
    },
    {
        "id": 2,
        "name": "Duplo Cheddar & Bacon",
        "category": "Lanches",
        "price": 36.50,
        "description": "Dois smash burgers 110g, cheddar cremoso, bacon crocante e cebola caramelizada.",
        "allergens": ["Glúten", "Laticínios"],
    },
    {
        "id": 3,
        "name": "Veggie Mediterrâneo",
        "category": "Lanches",
        "price": 31.00,
        "description": "Hambúrguer de grão-de-bico e ervas, rúcula, tomate confit e molho de ervas sem lactose.",
        "allergens": ["Glúten", "Gergelim"],
    },
    {
        "id": 4,
        "name": "Batata Rústica com Páprica",
        "category": "Acompanhamentos",
        "price": 16.90,
        "description": "Porção individual de batatas cortadas à mão, assadas e finalizadas com páprica defumada e alecrim.",
        "allergens": [],
    },
    {
        "id": 5,
        "name": "Refrigerante Lata 350ml",
        "category": "Bebidas",
        "price": 7.50,
        "description": "Opções geladas: cola, guaraná ou sem açúcar.",
        "allergens": [],
    },
]


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "a-nossa-restaurante-python"})


@app.get("/api/menu")
def get_menu():
    category = request.args.get("category", "").strip()
    if category and category.lower() != "todos":
        filtered = [item for item in MENU_ITEMS if item["category"].lower() == category.lower()]
        return jsonify({"items": filtered})
    return jsonify({"items": MENU_ITEMS})


@app.post("/api/orders")
def create_order():
    data = request.get_json(silent=True) or {}
    items = data.get("items") or []
    customer_name = (data.get("customer_name") or "").strip()

    if not items:
        return jsonify({"error": "O carrinho está vazio."}), 400

    total = sum(float(i.get("price", 0)) * int(i.get("quantity", 1)) for i in items)
    return jsonify(
        {
            "ok": True,
            "customer_name": customer_name or "Cliente",
            "total": round(total, 2),
        }
    ), 201


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
