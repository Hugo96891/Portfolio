import { useState, useEffect } from "react";

export default function Checkout({ onClose, price, items, limpar }) {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    street: "",
    postalCode: "",
    city: "",
  });

  function handleChange(field, value) {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  useEffect(() => {
    document.body.style.overflow = "hidden"; // bloqueia scroll do fundo
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();

    async function submitOrder() {
      const order = {
        items: items,
        customer: {
          email: formData.email,
          name: formData.fullName,
          street: formData.street,
          "postal-code": formData.postalCode,
          city: formData.city,
        },
      };

      try {
        const response = await fetch("http://localhost:3000/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ order }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to submit your order.");
        }

        console.log("Order created:", data);
        onClose();
      } catch (err) {
        console.error(err);
        alert(err.message);
      }
    }

    submitOrder();
    limpar();
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2 style={{ color: "#1d1a16" }}>Checkout</h2>
        <p style={{ color: "#1d1a16" }}>Total Amount: {price}€</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="control">
            <label style={{ color: "#1d1a16", fontWeight: "bold" }}>
              Full Name
            </label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => handleChange("fullName", e.target.value)}
            />
          </div>
          <div className="control">
            <label style={{ color: "#1d1a16", fontWeight: "bold" }}>
              Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </div>
          <div className="control">
            <label style={{ color: "#1d1a16", fontWeight: "bold" }}>
              Street
            </label>
            <input
              type="text"
              value={formData.street}
              onChange={(e) => handleChange("street", e.target.value)}
            />
          </div>
          <div className="control">
            <label style={{ color: "#1d1a16", fontWeight: "bold" }}>
              Postal Code
            </label>
            <input
              type="text"
              value={formData.postalCode}
              onChange={(e) => handleChange("postalCode", e.target.value)}
            />
          </div>
          <div className="control">
            <label style={{ color: "#1d1a16", fontWeight: "bold" }}>City</label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => handleChange("city", e.target.value)}
            />
          </div>
          <div className="modal-actions">
            <button type="button" className="text-button" onClick={onClose}>
              Close
            </button>
            <button type="submit" className="button">
              Submit Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
